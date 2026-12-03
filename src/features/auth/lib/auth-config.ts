export const AUTH_SECURITY = {
  activationCodeLength: 8,
  activationCodeTtlSeconds: 10 * 60,
  deviceCookieTtlSeconds: 180 * 24 * 60 * 60,
  devicePinMaxAttempts: 10,
  deviceTokenBytes: 32,
  pinHashRounds: 12,
  pinLength: 4,
  pinLockoutSeconds: 15 * 60,
  pinMaxAttempts: 5,
  sessionTokenBytes: 32,
  sessionTtlSeconds: 12 * 60 * 60,
} as const

export const AUTH_COOKIE_NAMES = {
  device: process.env.NODE_ENV === 'production' ? '__Host-tally-device' : 'tally-device',
  session: process.env.NODE_ENV === 'production' ? '__Host-tally-session' : 'tally-session',
} as const
