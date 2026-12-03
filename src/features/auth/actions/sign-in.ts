'use server'

import { cookies } from 'next/headers'

import { createServerSupabaseClient } from '@/lib/supabase/server'

import { getAuthorizedDevice } from '../data/get-authorized-device'
import { createAuthCookieOptions } from '../lib/auth-cookies'
import { AUTH_COOKIE_NAMES, AUTH_SECURITY } from '../lib/auth-config'
import { createPinLookupHash } from '../lib/pin-lookup'
import { verifyPin } from '../lib/pin'
import { createOpaqueToken, hashOpaqueToken } from '../lib/tokens'
import { pinSchema } from '../schemas'
import type { AuthActionResult } from '../types'

const INVALID_CODE_MESSAGE = 'The code is incorrect. Try again.'
const RATE_LIMIT_MESSAGE = 'Too many attempts. Try again in a few minutes.'

export async function signInWithPin(input: unknown): Promise<AuthActionResult> {
  const parsed = pinSchema.safeParse(input)

  if (!parsed.success) {
    return { success: false, error: parsed.error.issues[0]?.message ?? INVALID_CODE_MESSAGE }
  }

  const device = await getAuthorizedDevice()
  if (!device) return { success: false, error: 'This device is not authorized.' }

  const supabase = createServerSupabaseClient()
  const attemptWindowStart = new Date(Date.now() - AUTH_SECURITY.pinLockoutSeconds * 1_000).toISOString()
  const { count: recentFailures, error: rateLimitError } = await supabase
    .from('auth_events')
    .select('id', { count: 'exact', head: true })
    .eq('device_id', device.id)
    .eq('event_type', 'pin_sign_in_failed')
    .gte('created_at', attemptWindowStart)

  if (rateLimitError || (recentFailures ?? 0) >= AUTH_SECURITY.devicePinMaxAttempts) {
    return { success: false, error: RATE_LIMIT_MESSAGE }
  }

  const { data: staff, error: staffError } = await supabase
    .from('staff_members')
    .select('id, pin_hash, active, locked_until')
    .eq('pin_lookup_hash', createPinLookupHash(parsed.data))
    .maybeSingle()

  if (staffError) return { success: false, error: 'Sign in is temporarily unavailable.' }

  if (!staff) {
    await supabase.from('auth_events').insert({
      device_id: device.id,
      event_type: 'pin_sign_in_failed',
      metadata: { reason: 'unknown_code' },
    })
    return { success: false, error: INVALID_CODE_MESSAGE }
  }

  const isLocked = staff.locked_until && new Date(staff.locked_until).getTime() > Date.now()
  if (!staff.active || isLocked) return { success: false, error: RATE_LIMIT_MESSAGE }

  const pinMatches = await verifyPin(parsed.data, staff.pin_hash)
  if (!pinMatches) {
    await supabase.rpc('record_failed_pin_attempt', {
      p_device_id: device.id,
      p_lockout_seconds: AUTH_SECURITY.pinLockoutSeconds,
      p_max_attempts: AUTH_SECURITY.pinMaxAttempts,
      p_staff_id: staff.id,
    })
    return { success: false, error: INVALID_CODE_MESSAGE }
  }

  const sessionToken = createOpaqueToken(AUTH_SECURITY.sessionTokenBytes)
  const expiresAt = new Date(Date.now() + AUTH_SECURITY.sessionTtlSeconds * 1_000).toISOString()
  const { data: sessionId, error: sessionError } = await supabase.rpc('create_staff_session', {
    p_device_id: device.id,
    p_expires_at: expiresAt,
    p_staff_id: staff.id,
    p_token_hash: hashOpaqueToken(sessionToken),
  })

  if (sessionError || !sessionId) {
    return { success: false, error: 'Sign in is temporarily unavailable.' }
  }

  const cookieStore = await cookies()
  cookieStore.set(
    AUTH_COOKIE_NAMES.session,
    sessionToken,
    createAuthCookieOptions(AUTH_SECURITY.sessionTtlSeconds),
  )

  return { success: true }
}
