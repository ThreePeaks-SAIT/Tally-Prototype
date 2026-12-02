create or replace function public.update_inventory_par_levels(par_updates jsonb)
returns integer
language plpgsql
set search_path = ''
as $$
declare
  expected_count integer;
  updated_count integer;
begin
  if jsonb_typeof(par_updates) <> 'array' then
    raise exception 'PAR updates must be a JSON array.';
  end if;

  expected_count := jsonb_array_length(par_updates);

  with updates as (
    select entry.item_id, entry.par_level
    from jsonb_to_recordset(par_updates) as entry(item_id uuid, par_level numeric)
  )
  update public.items as item
  set par_level = updates.par_level
  from updates
  where item.id = updates.item_id
    and item.is_inventory_item = true;

  get diagnostics updated_count = row_count;

  if updated_count <> expected_count then
    raise exception 'One or more inventory items could not be updated.';
  end if;

  return updated_count;
end;
$$;

revoke all on function public.update_inventory_par_levels(jsonb) from public, anon, authenticated;
grant execute on function public.update_inventory_par_levels(jsonb) to service_role;

comment on function public.update_inventory_par_levels(jsonb) is
  'Atomically updates owner-configured PAR levels for inventory items.';
