import 'server-only'

import { cookies } from 'next/headers'

import { createServerSupabaseClient } from '@/lib/supabase/server'

import { getAuthorizedDevice } from './get-authorized-device'
import { AUTH_COOKIE_NAMES } from '../lib/auth-config'
import { hashOpaqueToken } from '../lib/tokens'
import type { AuthenticatedUser } from '../types'

export async function getCurrentUser(): Promise<AuthenticatedUser | null> {
  const [device, cookieStore] = await Promise.all([getAuthorizedDevice(), cookies()])
  const sessionToken = cookieStore.get(AUTH_COOKIE_NAMES.session)?.value

  if (!device || !sessionToken) return null

  const supabase = createServerSupabaseClient()
  const { data: session, error: sessionError } = await supabase
    .from('staff_sessions')
    .select('staff_id')
    .eq('token_hash', hashOpaqueToken(sessionToken))
    .eq('device_id', device.id)
    .is('revoked_at', null)
    .gt('expires_at', new Date().toISOString())
    .maybeSingle()

  if (sessionError || !session) return null

  const { data: staff, error: staffError } = await supabase
    .from('staff_members')
    .select('id, name, role')
    .eq('id', session.staff_id)
    .eq('active', true)
    .maybeSingle()

  if (staffError || !staff || (staff.role !== 'owner' && staff.role !== 'staff')) return null

  return {
    id: staff.id,
    name: staff.name,
    role: staff.role,
  }
}
