create or replace function public.activate_device(
  p_code_hash text,
  p_display_name text,
  p_token_hash text
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  activation_code public.device_activation_codes%rowtype;
  device_id uuid;
begin
  select *
  into activation_code
  from public.device_activation_codes
  where code_hash = p_code_hash
    and consumed_at is null
    and expires_at > now()
  for update;

  if not found then
    return null;
  end if;

  insert into public.authorized_devices (
    display_name,
    token_hash,
    authorized_by
  )
  values (
    btrim(p_display_name),
    p_token_hash,
    activation_code.created_by
  )
  returning id into device_id;

  update public.device_activation_codes
  set consumed_at = now()
  where id = activation_code.id;

  insert into public.auth_events (
    event_type,
    actor_staff_id,
    device_id
  )
  values (
    'device_authorized',
    activation_code.created_by,
    device_id
  );

  return device_id;
end;
$$;

revoke all on function public.activate_device(text, text, text) from public, anon, authenticated;
grant execute on function public.activate_device(text, text, text) to service_role;
