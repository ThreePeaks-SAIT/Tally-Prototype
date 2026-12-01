import 'server-only'

import { redirect } from 'next/navigation'

import { getCurrentUser } from './data/get-current-user'
import type { UserRole } from './types'

export async function requireUser() {
  const user = await getCurrentUser()

  if (!user) redirect('/login')
  return user
}

export async function requireRole(role: UserRole) {
  const user = await requireUser()

  if (user.role !== role) redirect('/dashboard')
  return user
}
