import { redirect } from 'next/navigation'

import { DeviceActivationPage } from '@/features/auth'
import { getAuthorizedDevice } from '@/features/auth/server'

export default async function DeviceActivationRoute() {
  const device = await getAuthorizedDevice()
  if (device) redirect('/login')

  return <DeviceActivationPage />
}
