alter table public.inventory_count_entries
add column counted_by uuid references public.staff_members(id) on delete set null;

create index inventory_count_entries_counted_by_idx
  on public.inventory_count_entries (counted_by);

comment on column public.inventory_count_entries.counted_by is
  'Staff member whose authenticated session saved the inventory count.';
