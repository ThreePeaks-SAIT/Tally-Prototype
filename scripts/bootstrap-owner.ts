import { createHash, createHmac, randomInt } from 'node:crypto'

import { createClient } from '@supabase/supabase-js'
import { hash } from 'bcryptjs'
import { config } from 'dotenv'

config({ path: '.env.local', quiet: true })
config({ quiet: true })

const OWNER_NAME = process.env.TALLY_OWNER_NAME?.trim() || 'Kim'
const PIN_LENGTH = 4
const PIN_HASH_ROUNDS = 12
const ACTIVATION_CODE_LENGTH = 8
const ACTIVATION_CODE_TTL_MINUTES = 10
const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'

function requiredEnvironmentVariable(name: string) {
  const value = process.env[name]
  if (!value) throw new Error(`Missing required environment variable: ${name}`)
  return value
}

function createPinLookupHash(pin: string, pepper: string) {
  return createHmac('sha256', pepper).update(pin, 'utf8').digest('hex')
}

function hashOpaqueToken(token: string) {
  return createHash('sha256').update(token, 'utf8').digest('hex')
}

function createActivationCode() {
  return Array.from(
    { length: ACTIVATION_CODE_LENGTH },
    () => CODE_ALPHABET[randomInt(CODE_ALPHABET.length)],
  ).join('')
}

function createPin() {
  return randomInt(0, 10 ** PIN_LENGTH).toString().padStart(PIN_LENGTH, '0')
}

async function main() {
  const pepper = requiredEnvironmentVariable('AUTH_PIN_PEPPER')
  if (pepper.length < 32) throw new Error('AUTH_PIN_PEPPER must contain at least 32 characters.')

  const supabase = createClient(
    requiredEnvironmentVariable('NEXT_PUBLIC_SUPABASE_URL'),
    requiredEnvironmentVariable('SUPABASE_SECRET_KEY'),
    { auth: { autoRefreshToken: false, persistSession: false } },
  )

  const { data: existingOwner, error: ownerLookupError } = await supabase
    .from('staff_members')
    .select('id')
    .eq('name', OWNER_NAME)
    .eq('role', 'owner')
    .maybeSingle()

  if (ownerLookupError) throw ownerLookupError

  let pin = ''
  let pinLookupHash = ''

  for (let attempt = 0; attempt < 20; attempt += 1) {
    pin = createPin()
    pinLookupHash = createPinLookupHash(pin, pepper)

    const { data: collision, error: collisionError } = await supabase
      .from('staff_members')
      .select('id')
      .eq('pin_lookup_hash', pinLookupHash)
      .maybeSingle()

    if (collisionError) throw collisionError
    if (!collision || collision.id === existingOwner?.id) break
    pin = ''
  }

  if (!pin) throw new Error('Could not generate a unique owner PIN.')

  const pinHash = await hash(pin, PIN_HASH_ROUNDS)
  const ownerRecord = {
    active: true,
    failed_attempts: 0,
    locked_until: null,
    name: OWNER_NAME,
    pin_hash: pinHash,
    pin_lookup_hash: pinLookupHash,
    role: 'owner' as const,
  }

  const ownerResult = existingOwner
    ? await supabase.from('staff_members').update(ownerRecord).eq('id', existingOwner.id).select('id').single()
    : await supabase.from('staff_members').insert(ownerRecord).select('id').single()

  if (ownerResult.error) throw ownerResult.error

  const activationCode = createActivationCode()
  const expiresAt = new Date(Date.now() + ACTIVATION_CODE_TTL_MINUTES * 60 * 1_000).toISOString()
  const { error: activationError } = await supabase.from('device_activation_codes').insert({
    code_hash: hashOpaqueToken(activationCode),
    created_by: ownerResult.data.id,
    expires_at: expiresAt,
  })

  if (activationError) throw activationError

  console.log(`Owner ${existingOwner ? 'updated' : 'created'} successfully.`)
  console.log(`Name: ${OWNER_NAME}`)
  console.log(`Initial PIN: ${pin}`)
  console.log(`Device activation code: ${activationCode}`)
  console.log(`Activation code expires: ${expiresAt}`)
  console.log('Store the PIN securely. These credentials will not be shown again.')
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error)
  process.exitCode = 1
})
