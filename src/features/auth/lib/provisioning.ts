import 'server-only'

import { randomInt } from 'node:crypto'

import type { SupabaseClient } from '@supabase/supabase-js'

import { AUTH_SECURITY } from './auth-config'
import { createPinLookupHash } from './pin-lookup'

const ACTIVATION_CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
const MAX_GENERATION_ATTEMPTS = 20

export function createActivationCode() {
  return Array.from(
    { length: AUTH_SECURITY.activationCodeLength },
    () => ACTIVATION_CODE_ALPHABET[randomInt(ACTIVATION_CODE_ALPHABET.length)],
  ).join('')
}

export async function createUniquePin(supabase: SupabaseClient) {
  for (let attempt = 0; attempt < MAX_GENERATION_ATTEMPTS; attempt += 1) {
    const pin = randomInt(0, 10 ** AUTH_SECURITY.pinLength)
      .toString()
      .padStart(AUTH_SECURITY.pinLength, '0')
    const pinLookupHash = createPinLookupHash(pin)
    const { data, error } = await supabase
      .from('staff_members')
      .select('id')
      .eq('pin_lookup_hash', pinLookupHash)
      .maybeSingle()

    if (error) throw error
    if (!data) return { pin, pinLookupHash }
  }

  throw new Error('Could not generate a unique PIN.')
}
