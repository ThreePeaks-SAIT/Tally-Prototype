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
