import 'server-only'

import { createServerSupabaseClient } from '@/lib/supabase/server'

import type { InventoryParItem, InventoryParSettingsData } from '../types'

export async function getInventoryParSettingsData(): Promise<InventoryParSettingsData> {
  const supabase = createServerSupabaseClient()
  const { data, error } = await supabase
    .from('inventory_overview')
    .select('item_id, description, pack_size, unit_size, vendor_name, storage_location_name, par_level, current_quantity, last_counted_at')
    .order('description')

  if (error) throw error

  const items: InventoryParItem[] = data.map((item) => ({
    currentQuantity: item.current_quantity === null ? null : Number(item.current_quantity),
    description: item.description,
    id: item.item_id,
    lastCountedAt: item.last_counted_at,
    packSize: item.pack_size,
    parLevel: item.par_level === null ? null : Number(item.par_level),
    storageLocationName: item.storage_location_name,
    unitSize: item.unit_size,
    vendorName: item.vendor_name,
  }))

  const storageLocations = [...new Set(
    items
      .map((item) => item.storageLocationName)
      .filter((location): location is string => location !== null),
  )].sort((first, second) => first.localeCompare(second))

  return { items, storageLocations }
}
