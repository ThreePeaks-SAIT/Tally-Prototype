create or replace function public.record_failed_pin_attempt(
  p_staff_id uuid,
  p_device_id uuid,
  p_max_attempts integer,
  p_lockout_seconds integer
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.staff_members
  set
    failed_attempts = failed_attempts + 1,
    locked_until = case
      when failed_attempts + 1 >= p_max_attempts
        then now() + make_interval(secs => p_lockout_seconds)
      else locked_until
    end
  where id = p_staff_id;

  insert into public.auth_events (
    event_type,
    target_staff_id,
    device_id,
    metadata
  )
  values (
    'pin_sign_in_failed',
    p_staff_id,
    p_device_id,
    jsonb_build_object('reason', 'incorrect_code')
  );
end;
$$;

create or replace function public.create_staff_session(
  p_staff_id uuid,
  p_device_id uuid,
  p_token_hash text,
  p_expires_at timestamptz
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  session_id uuid;
begin
  if not exists (
    select 1
    from public.staff_members
    where id = p_staff_id
      and active = true
      and (locked_until is null or locked_until <= now())
  ) or not exists (
    select 1
    from public.authorized_devices
    where id = p_device_id
      and status = 'active'
  ) then
    return null;
  end if;

  update public.staff_sessions
  set revoked_at = now()
  where device_id = p_device_id
    and revoked_at is null;

  insert into public.staff_sessions (
    staff_id,
    device_id,
    token_hash,
    expires_at
  )
  values (
    p_staff_id,
    p_device_id,
    p_token_hash,
    p_expires_at
  )
  returning id into session_id;

  update public.staff_members
  set failed_attempts = 0, locked_until = null
  where id = p_staff_id;

  update public.authorized_devices
  set last_seen_at = now()
  where id = p_device_id;

  insert into public.auth_events (
    event_type,
    actor_staff_id,
    device_id
  )
  values (
    'pin_sign_in_succeeded',
    p_staff_id,
    p_device_id
  );

  return session_id;
end;
$$;

create or replace function public.revoke_staff_session(p_token_hash text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  session_record public.staff_sessions%rowtype;
begin
  update public.staff_sessions
  set revoked_at = now()
  where token_hash = p_token_hash
    and revoked_at is null
  returning * into session_record;

  if found then
    insert into public.auth_events (
      event_type,
      actor_staff_id,
      device_id
    )
    values (
      'sign_out',
      session_record.staff_id,
      session_record.device_id
    );
  end if;
end;
$$;

revoke all on function public.record_failed_pin_attempt(uuid, uuid, integer, integer) from public, anon, authenticated;
revoke all on function public.create_staff_session(uuid, uuid, text, timestamptz) from public, anon, authenticated;
revoke all on function public.revoke_staff_session(text) from public, anon, authenticated;

grant execute on function public.record_failed_pin_attempt(uuid, uuid, integer, integer) to service_role;
grant execute on function public.create_staff_session(uuid, uuid, text, timestamptz) to service_role;
grant execute on function public.revoke_staff_session(text) to service_role;
