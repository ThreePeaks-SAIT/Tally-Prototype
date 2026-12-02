'use server'

import { revalidatePath } from 'next/cache'
import { z } from 'zod'

import { createServerSupabaseClient } from '@/lib/supabase/server'

import { getAuthorizedDevice } from '../data/get-authorized-device'
import { requireRole } from '../guards'
import { AUTH_SECURITY } from '../lib/auth-config'
import { hashPin } from '../lib/pin'
import { createActivationCode, createUniquePin } from '../lib/provisioning'
import { hashOpaqueToken } from '../lib/tokens'
import type { AccessActionResult, GeneratedCredentialResult } from '../types'

const identifierSchema = z.string().uuid('The selected record is invalid.')
const staffNameSchema = z
  .string()
  .trim()
  .min(2, 'Enter at least 2 characters.')
  .max(80, 'Enter no more than 80 characters.')

function errorMessage(error: unknown) {
  return error instanceof Error ? error.message : 'The action could not be completed.'
}

export async function createStaffMember(input: unknown): Promise<GeneratedCredentialResult> {
  const parsedName = staffNameSchema.safeParse(input)
  if (!parsedName.success) return { success: false, error: parsedName.error.issues[0]?.message ?? 'Enter a name.' }

  try {
    const owner = await requireRole('owner')
    const supabase = createServerSupabaseClient()
    const { pin, pinLookupHash } = await createUniquePin(supabase)
    const pinHash = await hashPin(pin)
    const { data: staff, error } = await supabase
      .from('staff_members')
      .insert({
        active: true,
        name: parsedName.data,
        pin_hash: pinHash,
        pin_lookup_hash: pinLookupHash,
        role: 'staff',
      })
      .select('id')
      .single()

    if (error) throw error

    await supabase.from('auth_events').insert({
      actor_staff_id: owner.id,
      event_type: 'staff_created',
      metadata: { name: parsedName.data },
      target_staff_id: staff.id,
    })

    revalidatePath('/settings/access')
    return { success: true, credential: pin }
  } catch (error) {
    return { success: false, error: errorMessage(error) }
  }
}

export async function resetStaffPin(input: unknown): Promise<GeneratedCredentialResult> {
  const parsedId = identifierSchema.safeParse(input)
  if (!parsedId.success) return { success: false, error: parsedId.error.issues[0]?.message ?? 'Select a staff member.' }

  try {
    const owner = await requireRole('owner')
    const supabase = createServerSupabaseClient()
    const { pin, pinLookupHash } = await createUniquePin(supabase)
    const pinHash = await hashPin(pin)
    const { data: staff, error } = await supabase
      .from('staff_members')
      .update({
        failed_attempts: 0,
        locked_until: null,
        pin_hash: pinHash,
        pin_lookup_hash: pinLookupHash,
      })
      .eq('id', parsedId.data)
      .select('id')
      .single()

    if (error) throw error

    await supabase.from('auth_events').insert({
      actor_staff_id: owner.id,
      event_type: 'staff_pin_reset',
      target_staff_id: staff.id,
    })

    return { success: true, credential: pin }
  } catch (error) {
    return { success: false, error: errorMessage(error) }
  }
}

export async function setStaffActive(input: unknown): Promise<AccessActionResult> {
  const parsed = z.object({ active: z.boolean(), staffId: identifierSchema }).safeParse(input)
  if (!parsed.success) return { success: false, error: parsed.error.issues[0]?.message ?? 'Check the selected staff member.' }

  try {
    const owner = await requireRole('owner')
    if (owner.id === parsed.data.staffId && !parsed.data.active) {
      return { success: false, error: 'You cannot deactivate your own account.' }
    }

    const supabase = createServerSupabaseClient()
    const { data: staff, error } = await supabase
      .from('staff_members')
      .update({ active: parsed.data.active })
      .eq('id', parsed.data.staffId)
      .select('id')
      .single()

    if (error) throw error

    if (!parsed.data.active) {
      const { error: sessionError } = await supabase
        .from('staff_sessions')
        .update({ revoked_at: new Date().toISOString() })
        .eq('staff_id', staff.id)
        .is('revoked_at', null)
      if (sessionError) throw sessionError
    }

    await supabase.from('auth_events').insert({
      actor_staff_id: owner.id,
      event_type: parsed.data.active ? 'staff_activated' : 'staff_deactivated',
      target_staff_id: staff.id,
    })

    revalidatePath('/settings/access')
    return { success: true }
  } catch (error) {
    return { success: false, error: errorMessage(error) }
  }
}

export async function generateDeviceActivationCode(): Promise<GeneratedCredentialResult> {
  try {
    const owner = await requireRole('owner')
    const supabase = createServerSupabaseClient()
    const activationCode = createActivationCode()
    const expiresAt = new Date(Date.now() + AUTH_SECURITY.activationCodeTtlSeconds * 1_000).toISOString()
    const { error } = await supabase.from('device_activation_codes').insert({
      code_hash: hashOpaqueToken(activationCode),
      created_by: owner.id,
      expires_at: expiresAt,
    })

    if (error) throw error

    await supabase.from('auth_events').insert({
      actor_staff_id: owner.id,
      event_type: 'device_activation_code_created',
      metadata: { expires_at: expiresAt },
    })

    return { success: true, credential: activationCode, expiresAt }
  } catch (error) {
    return { success: false, error: errorMessage(error) }
  }
}

export async function revokeDevice(input: unknown): Promise<AccessActionResult> {
  const parsedId = identifierSchema.safeParse(input)
  if (!parsedId.success) return { success: false, error: parsedId.error.issues[0]?.message ?? 'Select a device.' }

  try {
    const [owner, currentDevice] = await Promise.all([requireRole('owner'), getAuthorizedDevice()])
    if (currentDevice?.id === parsedId.data) {
      return { success: false, error: 'You cannot revoke the device you are currently using.' }
    }

    const supabase = createServerSupabaseClient()
    const revokedAt = new Date().toISOString()
    const { data: device, error } = await supabase
      .from('authorized_devices')
      .update({ revoked_at: revokedAt, status: 'revoked' })
      .eq('id', parsedId.data)
      .eq('status', 'active')
      .select('id')
      .single()

    if (error) throw error

    await supabase.from('auth_events').insert({
      actor_staff_id: owner.id,
      device_id: device.id,
      event_type: 'device_revoked',
    })

    revalidatePath('/settings/access')
    return { success: true }
  } catch (error) {
    return { success: false, error: errorMessage(error) }
  }
}
