create or replace function public.reset_staff_pin(
  p_staff_id uuid,
  p_pin_hash text,
  p_pin_lookup_hash text
)
returns integer
language plpgsql
set search_path = ''
as $$
declare
  staff_updated integer;
  sessions_revoked integer;
begin
  update public.staff_members
  set
    failed_attempts = 0,
    locked_until = null,
    pin_hash = p_pin_hash,
    pin_lookup_hash = p_pin_lookup_hash,
    updated_at = now()
  where id = p_staff_id;

  get diagnostics staff_updated = row_count;
  if staff_updated <> 1 then
    raise exception 'Staff member could not be found.';
  end if;

  update public.staff_sessions
  set revoked_at = now()
  where staff_id = p_staff_id
    and revoked_at is null;

  get diagnostics sessions_revoked = row_count;
  return sessions_revoked;
end;
$$;

revoke all on function public.reset_staff_pin(uuid, text, text) from public, anon, authenticated;
grant execute on function public.reset_staff_pin(uuid, text, text) to service_role;

comment on function public.reset_staff_pin(uuid, text, text) is
  'Atomically replaces a staff PIN, clears lockout state, and revokes active sessions.';
