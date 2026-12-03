import 'server-only'

import { createHmac } from 'node:crypto'

export function createPinLookupHash(pin: string) {
  const pepper = process.env.AUTH_PIN_PEPPER

  if (!pepper || pepper.length < 32) {
    throw new Error('AUTH_PIN_PEPPER must contain at least 32 characters.')
  }

  return createHmac('sha256', pepper).update(pin, 'utf8').digest('hex')
}
