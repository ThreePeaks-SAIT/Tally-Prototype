import 'server-only'

import { compare, hash } from 'bcryptjs'

import { AUTH_SECURITY } from './auth-config'

export function hashPin(pin: string) {
  return hash(pin, AUTH_SECURITY.pinHashRounds)
}

export function verifyPin(pin: string, pinHash: string) {
  return compare(pin, pinHash)
}
