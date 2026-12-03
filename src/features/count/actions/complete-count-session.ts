'use server'

import { revalidatePath } from 'next/cache'

import { getCurrentUser } from '@/features/auth/server'
import { createServerSupabaseClient } from '@/lib/supabase/server'

export type CompleteCountSessionResult =
  | { error: string; success?: never }
  | { draftQuantities: Record<string, number>; success: true }

export async function completeCountSession(): Promise<CompleteCountSessionResult> {
  const user = await getCurrentUser()
  if (!user) return { error: 'Your session has expired. Sign in and try again.' }

  const supabase = createServerSupabaseClient()
  const { data: session, error: sessionError } = await supabase
    .from('inventory_count_sessions')
    .select('id')
    .eq('status', 'in_progress')
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle()

  if (sessionError || !session) return { error: 'The active count session could not be found.' }

  const { data: assignedItems, error: itemsError } = await supabase
    .from('items')
    .select('id')
    .eq('is_inventory_item', true)
    .not('storage_location_id', 'is', null)

  if (itemsError) return { error: 'The inventory items could not be verified.' }
  if (assignedItems.length === 0) return { error: 'No inventory items are assigned to a storage location.' }

  const { data: entries, error: entriesError } = await supabase
    .from('inventory_count_entries')
    .select('item_id')
    .eq('session_id', session.id)
    .in('item_id', assignedItems.map((item) => item.id))

  if (entriesError) return { error: 'The count entries could not be verified.' }

  const countedItemIds = new Set(entries.map((entry) => entry.item_id))
  if (assignedItems.some((item) => !countedItemIds.has(item.id))) {
    return { error: 'Some assigned inventory items still need to be counted.' }
  }

  const { data: orderItems, error: orderItemsError } = await supabase
    .from('inventory_overview')
    .select('item_id, to_order')
    .gt('to_order', 0)

  if (orderItemsError) return { error: 'The order draft could not be prepared.' }

  const draftQuantities = Object.fromEntries(
    orderItems.map((item) => [item.item_id, Number(item.to_order)]),
  )

  const { error: updateError } = await supabase
    .from('inventory_count_sessions')
    .update({ status: 'completed' })
    .eq('id', session.id)
    .eq('status', 'in_progress')

  if (updateError) return { error: 'The count session could not be completed.' }

  revalidatePath('/count')
  revalidatePath('/inventory')
  revalidatePath('/orders')

  return { draftQuantities, success: true }
}
