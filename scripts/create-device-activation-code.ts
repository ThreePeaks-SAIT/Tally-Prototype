import { createHash, randomInt } from 'node:crypto'

import { createClient } from '@supabase/supabase-js'
import { config } from 'dotenv'

config({ path: '.env.local', quiet: true })
config({ quiet: true })

const OWNER_NAME = process.env.TALLY_OWNER_NAME?.trim() || 'Kim'
const CODE_LENGTH = 8
const CODE_TTL_MINUTES = 10
const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'

function requiredEnvironmentVariable(name: string) {
  const value = process.env[name]
  if (!value) throw new Error(`Missing required environment variable: ${name}`)
  return value
}

function createActivationCode() {
  return Array.from(
    { length: CODE_LENGTH },
    () => CODE_ALPHABET[randomInt(CODE_ALPHABET.length)],
  ).join('')
}

function hashCode(code: string) {
  return createHash('sha256').update(code, 'utf8').digest('hex')
}

async function main() {
  const supabase = createClient(
    requiredEnvironmentVariable('NEXT_PUBLIC_SUPABASE_URL'),
    requiredEnvironmentVariable('SUPABASE_SECRET_KEY'),
    { auth: { autoRefreshToken: false, persistSession: false } },
  )
  const { data: owner, error: ownerError } = await supabase
    .from('staff_members')
    .select('id')
    .eq('name', OWNER_NAME)
    .eq('role', 'owner')
    .eq('active', true)
    .single()

  if (ownerError) throw ownerError

  const activationCode = createActivationCode()
  const expiresAt = new Date(Date.now() + CODE_TTL_MINUTES * 60 * 1_000).toISOString()
  const { error: activationError } = await supabase.from('device_activation_codes').insert({
    code_hash: hashCode(activationCode),
    created_by: owner.id,
    expires_at: expiresAt,
  })

  if (activationError) throw activationError

  console.log(`Device activation code: ${activationCode}`)
  console.log(`Expires: ${expiresAt}`)
  console.log(`Owner PIN for ${OWNER_NAME} was not changed.`)
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error)
  process.exitCode = 1
})
