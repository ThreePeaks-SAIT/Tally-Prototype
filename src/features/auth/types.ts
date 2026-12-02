export type UserRole = 'owner' | 'staff'

export type AuthenticatedUser = {
  id: string
  name: string
  role: UserRole
}

export type AuthorizedDevice = {
  id: string
  displayName: string
  authorizedAt: string
  lastSeenAt: string | null
}

export type AuthActionResult =
  | { success: true }
  | { success: false; error: string }

export type AccessActionResult = AuthActionResult

export type GeneratedCredentialResult =
  | { success: true; credential: string; expiresAt?: string }
  | { success: false; error: string }

export type StaffMemberSummary = {
  id: string
  name: string
  role: UserRole
  active: boolean
  lockedUntil: string | null
  createdAt: string
}

export type AuthorizedDeviceSummary = {
  id: string
  displayName: string
  status: 'active' | 'revoked'
  authorizedAt: string
  lastSeenAt: string | null
  revokedAt: string | null
  isCurrent: boolean
}

export type AccessSettingsData = {
  staff: StaffMemberSummary[]
  devices: AuthorizedDeviceSummary[]
}
