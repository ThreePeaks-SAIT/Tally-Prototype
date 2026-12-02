'use server'

import { revalidatePath } from 'next/cache'
import { z } from 'zod'

import { requireRole } from '@/features/auth/server'
import { createServerSupabaseClient } from '@/lib/supabase/server'

import type { SaveParLevelsResult } from '../types'

const parUpdateSchema = z.object({
  itemId: z.string().uuid(),
  parLevel: z.number().min(0).max(999_999).nullable(),
})

const parUpdatesSchema = z.array(parUpdateSchema).min(1).max(250)

export async function saveParLevels(input: unknown): Promise<SaveParLevelsResult> {
  const parsed = parUpdatesSchema.safeParse(input)
  if (!parsed.success) {
    return { success: false, error: parsed.error.issues[0]?.message ?? 'Check the PAR values and try again.' }
  }

  try {
    await requireRole('owner')
    const supabase = createServerSupabaseClient()
    const itemIds = parsed.data.map((update) => update.itemId)
    const { data: existingItems, error: lookupError } = await supabase
      .from('items')
      .select('id')
      .eq('is_inventory_item', true)
      .in('id', itemIds)

    if (lookupError) throw lookupError
    if (existingItems.length !== new Set(itemIds).size) {
      return { success: false, error: 'One or more inventory items could not be found.' }
    }

    const { data: updatedCount, error: updateError } = await supabase.rpc('update_inventory_par_levels', {
      par_updates: parsed.data.map((update) => ({
        item_id: update.itemId,
        par_level: update.parLevel,
      })),
    })

    if (updateError) throw updateError

    const { data: savedItems, error: verificationError } = await supabase
      .from('items')
      .select('id, par_level')
      .in('id', itemIds)

    if (verificationError) throw verificationError
    if (savedItems.length !== new Set(itemIds).size) {
      throw new Error('The saved PAR levels could not be verified.')
    }

    revalidatePath('/settings/inventory')
    revalidatePath('/inventory')
    revalidatePath('/count')
    revalidatePath('/count/[location]', 'page')
    return {
      success: true,
      savedParLevels: savedItems.map((item) => ({
        itemId: item.id,
        parLevel: item.par_level === null ? null : Number(item.par_level),
      })),
      updatedCount: Number(updatedCount),
    }
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : 'The PAR levels could not be saved.',
    }
  }
}
