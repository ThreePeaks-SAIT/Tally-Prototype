import { InventoryParSettingsPage } from '@/features/inventory'
import { getInventoryParSettingsData } from '@/features/inventory/server'

export default async function InventorySettingsRoute() {
  const data = await getInventoryParSettingsData()

  return <InventoryParSettingsPage data={data} />
}
