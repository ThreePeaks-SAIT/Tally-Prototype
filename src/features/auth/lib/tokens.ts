import 'server-only'

import { createHash, randomBytes, timingSafeEqual } from 'node:crypto'

export function createOpaqueToken(byteLength: number) {
  return randomBytes(byteLength).toString('base64url')
}

export function hashOpaqueToken(token: string) {
  return createHash('sha256').update(token, 'utf8').digest('hex')
}

export function tokenHashesMatch(leftHash: string, rightHash: string) {
  const left = Buffer.from(leftHash, 'hex')
  const right = Buffer.from(rightHash, 'hex')

  return left.length === right.length && timingSafeEqual(left, right)
}
