import { createClient } from '@supabase/supabase-js'
import { config } from 'dotenv'

config({ path: '.env.local', quiet: true })
config({ quiet: true })

const FINAL_ITEM_DESCRIPTION = 'TOMATO ROMA UTILITY FRESH'

function requiredEnvironmentVariable(name: string) {
  const value = process.env[name]
  if (!value) throw new Error(`Missing required environment variable: ${name}`)
  return value
}

function demoQuantity(parLevel: number | null, index: number) {
  if (parLevel === null) return 1
  if (index % 3 === 0) return Math.max(parLevel - 1, 0)
  return index % 3 === 1 ? parLevel : parLevel + 1
}

async function main() {
  const apply = process.argv.includes('--apply')
  const supabase = createClient(
    requiredEnvironmentVariable('NEXT_PUBLIC_SUPABASE_URL'),
    requiredEnvironmentVariable('SUPABASE_SECRET_KEY'),
    { auth: { autoRefreshToken: false, persistSession: false } },
  )

  const [{ data: items, error: itemsError }, { data: owner, error: ownerError }] = await Promise.all([
    supabase
      .from('inventory_overview')
      .select('item_id, description, par_level, storage_location_name')
      .not('storage_location_id', 'is', null)
      .order('storage_location_name')
      .order('description'),
    supabase
      .from('staff_members')
      .select('id')
      .eq('name', 'Kim')
      .eq('role', 'owner')
      .eq('active', true)
      .single(),
  ])

  if (itemsError) throw itemsError
  if (ownerError) throw ownerError

  const finalItem = items.find((item) => item.description === FINAL_ITEM_DESCRIPTION)
  if (!finalItem) throw new Error(`Final demo item not found: ${FINAL_ITEM_DESCRIPTION}`)

  const prefilledItems = items.filter((item) => item.item_id !== finalItem.item_id)
  const entries = prefilledItems.map((item, index) => ({
    counted_by: owner.id,
    item_id: item.item_id,
    quantity: demoQuantity(item.par_level === null ? null : Number(item.par_level), index),
  }))
  const quantitiesBelowPar = entries.filter((entry, index) => {
    const parLevel = prefilledItems[index].par_level
    return parLevel !== null && entry.quantity < Number(parLevel)
  }).length

  console.log(apply ? 'Preparing count demo:' : 'Count demo preview:')
  console.log(`  Assigned items: ${items.length}`)
  console.log(`  Items prefilled: ${entries.length}`)
  console.log(`  Prefilled below PAR: ${quantitiesBelowPar}`)
  console.log(`  Final item: ${finalItem.description} (${finalItem.storage_location_name})`)
  console.log(`  Final item PAR: ${finalItem.par_level ?? 'not set'}`)

  if (!apply) {
    console.log('Dry run complete. No database changes were made.')
    console.log('Run with --apply to create the demo count session.')
    return
  }

  const { error: closeSessionsError } = await supabase
    .from('inventory_count_sessions')
    .update({ status: 'completed' })
    .eq('status', 'in_progress')

  if (closeSessionsError) throw closeSessionsError

  const { data: session, error: sessionError } = await supabase
    .from('inventory_count_sessions')
    .insert({ status: 'in_progress' })
    .select('id')
    .single()

  if (sessionError) throw sessionError

  const { error: entriesError } = await supabase
    .from('inventory_count_entries')
    .insert(entries.map((entry) => ({ ...entry, session_id: session.id })))

  if (entriesError) throw entriesError

  console.log('Demo count session created successfully.')
  console.log(`Open WIC and count "Roma tomato" to finish the workflow.`)
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error)
  process.exitCode = 1
})
