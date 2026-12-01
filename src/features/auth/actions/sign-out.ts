'use server'

import { cookies } from 'next/headers'

import { createServerSupabaseClient } from '@/lib/supabase/server'

import { AUTH_COOKIE_NAMES } from '../lib/auth-config'
import { hashOpaqueToken } from '../lib/tokens'

export async function signOut() {
  const cookieStore = await cookies()
  const sessionToken = cookieStore.get(AUTH_COOKIE_NAMES.session)?.value

  if (sessionToken) {
    const supabase = createServerSupabaseClient()
    await supabase.rpc('revoke_staff_session', {
      p_token_hash: hashOpaqueToken(sessionToken),
    })
  }

  cookieStore.delete(AUTH_COOKIE_NAMES.session)
}
