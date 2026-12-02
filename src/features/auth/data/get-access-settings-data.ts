import 'server-only'

import { createServerSupabaseClient } from '@/lib/supabase/server'

import { getAuthorizedDevice } from './get-authorized-device'
import type { AccessSettingsData, AuthorizedDeviceSummary, StaffMemberSummary } from '../types'

export async function getAccessSettingsData(): Promise<AccessSettingsData> {
  const supabase = createServerSupabaseClient()
  const [currentDevice, staffResult, devicesResult] = await Promise.all([
    getAuthorizedDevice(),
    supabase
      .from('staff_members')
      .select('id, name, role, active, locked_until, created_at')
      .order('role')
      .order('name'),
    supabase
      .from('authorized_devices')
      .select('id, display_name, status, authorized_at, last_seen_at, revoked_at')
      .order('authorized_at', { ascending: false }),
  ])

  if (staffResult.error) throw staffResult.error
  if (devicesResult.error) throw devicesResult.error

  const staff: StaffMemberSummary[] = staffResult.data.map((member) => ({
    active: member.active,
    createdAt: member.created_at,
    id: member.id,
    lockedUntil: member.locked_until,
    name: member.name,
    role: member.role,
  }))
  const devices: AuthorizedDeviceSummary[] = devicesResult.data.map((device) => ({
    authorizedAt: device.authorized_at,
    displayName: device.display_name,
    id: device.id,
    isCurrent: device.id === currentDevice?.id,
    lastSeenAt: device.last_seen_at,
    revokedAt: device.revoked_at,
    status: device.status,
  }))

  return { devices, staff }
}
