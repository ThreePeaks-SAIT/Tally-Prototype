import { z } from 'zod'

import { AUTH_SECURITY } from './lib/auth-config'

export const pinSchema = z
  .string()
  .trim()
  .regex(new RegExp(`^\\d{${AUTH_SECURITY.pinLength}}$`), `Enter a ${AUTH_SECURITY.pinLength}-digit code.`)

export const deviceActivationSchema = z.object({
  activationCode: z
    .string()
    .trim()
    .toUpperCase()
    .regex(
      new RegExp(`^[A-Z0-9]{${AUTH_SECURITY.activationCodeLength}}$`),
      `Enter the ${AUTH_SECURITY.activationCodeLength}-character activation code.`,
    ),
  displayName: z.string().trim().min(2, 'Enter a device name.').max(80, 'Device name is too long.'),
})

export type DeviceActivationInput = z.infer<typeof deviceActivationSchema>
