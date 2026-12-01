import 'server-only'

import { cookies } from 'next/headers'

import { createServerSupabaseClient } from '@/lib/supabase/server'

import { AUTH_COOKIE_NAMES } from '../lib/auth-config'
import { hashOpaqueToken } from '../lib/tokens'
import type { AuthorizedDevice } from '../types'

export async function getAuthorizedDevice(): Promise<AuthorizedDevice | null> {
  const cookieStore = await cookies()
  const token = cookieStore.get(AUTH_COOKIE_NAMES.device)?.value

  if (!token) return null

  const supabase = createServerSupabaseClient()
  const { data, error } = await supabase
    .from('authorized_devices')
    .select('id, display_name, authorized_at, last_seen_at')
    .eq('token_hash', hashOpaqueToken(token))
    .eq('status', 'active')
    .maybeSingle()

  if (error || !data) return null

  return {
    id: data.id,
    displayName: data.display_name,
    authorizedAt: data.authorized_at,
    lastSeenAt: data.last_seen_at,
  }
}
