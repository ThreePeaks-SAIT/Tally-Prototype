import { AccessSettingsPage } from '@/features/auth'
import { getAccessSettingsData } from '@/features/auth/server'

export default async function AccessSettingsRoute() {
  const data = await getAccessSettingsData()

  return <AccessSettingsPage data={data} />
}
