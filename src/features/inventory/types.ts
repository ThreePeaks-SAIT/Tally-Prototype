export type InventoryParItem = {
  id: string
  description: string
  packSize: number
  unitSize: string
  vendorName: string
  storageLocationName: string | null
  parLevel: number | null
  currentQuantity: number | null
  lastCountedAt: string | null
}

export type InventoryParSettingsData = {
  items: InventoryParItem[]
  storageLocations: string[]
}

export type SaveParLevelsResult =
  | { success: true; updatedCount: number; savedParLevels: Array<{ itemId: string; parLevel: number | null }> }
  | { success: false; error: string }
