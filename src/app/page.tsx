import { redirect } from 'next/navigation'

import { getAuthorizedDevice, getCurrentUser } from '@/features/auth/server'

export default async function HomePage() {
  const device = await getAuthorizedDevice()
  if (!device) redirect('/activate')

  const user = await getCurrentUser()
  redirect(user ? '/dashboard' : '/login')
}
