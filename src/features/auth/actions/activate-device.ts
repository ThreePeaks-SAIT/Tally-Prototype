'use server'

import { cookies } from 'next/headers'

import { createServerSupabaseClient } from '@/lib/supabase/server'

import { createAuthCookieOptions } from '../lib/auth-cookies'
import { AUTH_COOKIE_NAMES, AUTH_SECURITY } from '../lib/auth-config'
import { createOpaqueToken, hashOpaqueToken } from '../lib/tokens'
import { deviceActivationSchema } from '../schemas'
import type { AuthActionResult } from '../types'

export async function activateDevice(input: unknown): Promise<AuthActionResult> {
  const parsed = deviceActivationSchema.safeParse(input)

  if (!parsed.success) {
    return { success: false, error: parsed.error.issues[0]?.message ?? 'Check the activation details.' }
  }

  const deviceToken = createOpaqueToken(AUTH_SECURITY.deviceTokenBytes)
  const supabase = createServerSupabaseClient()
  const { data: deviceId, error } = await supabase.rpc('activate_device', {
    p_code_hash: hashOpaqueToken(parsed.data.activationCode),
    p_display_name: parsed.data.displayName,
    p_token_hash: hashOpaqueToken(deviceToken),
  })

  if (error || !deviceId) {
    return { success: false, error: 'The activation code is invalid or has expired.' }
  }

  const cookieStore = await cookies()
  cookieStore.set(
    AUTH_COOKIE_NAMES.device,
    deviceToken,
    createAuthCookieOptions(AUTH_SECURITY.deviceCookieTtlSeconds),
  )

  return { success: true }
}
