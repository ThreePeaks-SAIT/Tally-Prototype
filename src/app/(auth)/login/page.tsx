import { redirect } from 'next/navigation'

import { LoginPage } from '@/features/auth'
import { getAuthorizedDevice, getCurrentUser } from '@/features/auth/server'

export default async function LoginRoute() {
  const device = await getAuthorizedDevice()
  if (!device) redirect('/activate')

  const user = await getCurrentUser()
  if (user) redirect('/dashboard')

  return <LoginPage />
}
