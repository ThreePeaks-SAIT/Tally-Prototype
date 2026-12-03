create type public.app_role as enum ('owner', 'staff');

create type public.device_status as enum ('active', 'revoked');

create table public.staff_members (
  id uuid primary key default gen_random_uuid(),
  name text not null check (btrim(name) <> ''),
  role public.app_role not null default 'staff',
  pin_lookup_hash text not null unique check (btrim(pin_lookup_hash) <> ''),
  pin_hash text not null check (btrim(pin_hash) <> ''),
  active boolean not null default true,
  failed_attempts integer not null default 0 check (failed_attempts >= 0),
  locked_until timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.authorized_devices (
  id uuid primary key default gen_random_uuid(),
  display_name text not null check (btrim(display_name) <> ''),
  token_hash text not null unique check (btrim(token_hash) <> ''),
  status public.device_status not null default 'active',
  authorized_by uuid references public.staff_members(id) on delete set null,
  authorized_at timestamptz not null default now(),
  last_seen_at timestamptz,
  revoked_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (
    (status = 'active' and revoked_at is null)
    or (status = 'revoked' and revoked_at is not null)
  )
);

create table public.device_activation_codes (
  id uuid primary key default gen_random_uuid(),
  code_hash text not null unique check (btrim(code_hash) <> ''),
  created_by uuid references public.staff_members(id) on delete set null,
  expires_at timestamptz not null,
  consumed_at timestamptz,
  created_at timestamptz not null default now(),
  check (expires_at > created_at),
  check (consumed_at is null or consumed_at >= created_at)
);

create table public.staff_sessions (
  id uuid primary key default gen_random_uuid(),
  staff_id uuid not null references public.staff_members(id) on delete cascade,
  device_id uuid not null references public.authorized_devices(id) on delete cascade,
  token_hash text not null unique check (btrim(token_hash) <> ''),
  expires_at timestamptz not null,
  last_seen_at timestamptz not null default now(),
  revoked_at timestamptz,
  created_at timestamptz not null default now(),
  check (expires_at > created_at),
  check (revoked_at is null or revoked_at >= created_at)
);

create table public.auth_events (
  id uuid primary key default gen_random_uuid(),
  event_type text not null check (btrim(event_type) <> ''),
  actor_staff_id uuid references public.staff_members(id) on delete set null,
  target_staff_id uuid references public.staff_members(id) on delete set null,
  device_id uuid references public.authorized_devices(id) on delete set null,
  metadata jsonb not null default '{}'::jsonb check (jsonb_typeof(metadata) = 'object'),
  created_at timestamptz not null default now()
);

create index staff_members_active_idx
  on public.staff_members (active);

create index authorized_devices_status_idx
  on public.authorized_devices (status);

create index device_activation_codes_valid_idx
  on public.device_activation_codes (expires_at)
  where consumed_at is null;

create index staff_sessions_staff_idx
  on public.staff_sessions (staff_id, expires_at)
  where revoked_at is null;

create index staff_sessions_device_idx
  on public.staff_sessions (device_id, expires_at)
  where revoked_at is null;

create index auth_events_created_at_idx
  on public.auth_events (created_at desc);

create trigger staff_members_set_updated_at
before update on public.staff_members
for each row execute function public.set_updated_at();

create trigger authorized_devices_set_updated_at
before update on public.authorized_devices
for each row execute function public.set_updated_at();

alter table public.staff_members enable row level security;
alter table public.authorized_devices enable row level security;
alter table public.device_activation_codes enable row level security;
alter table public.staff_sessions enable row level security;
alter table public.auth_events enable row level security;

revoke all on table public.staff_members from anon, authenticated;
revoke all on table public.authorized_devices from anon, authenticated;
revoke all on table public.device_activation_codes from anon, authenticated;
revoke all on table public.staff_sessions from anon, authenticated;
revoke all on table public.auth_events from anon, authenticated;

grant select, insert, update, delete on table public.staff_members to service_role;
grant select, insert, update, delete on table public.authorized_devices to service_role;
grant select, insert, update, delete on table public.device_activation_codes to service_role;
grant select, insert, update, delete on table public.staff_sessions to service_role;
grant select, insert on table public.auth_events to service_role;
grant usage on type public.app_role to service_role;
grant usage on type public.device_status to service_role;

comment on table public.staff_members is
  'Application users who authenticate with a personal four-digit PIN on an authorized device.';

comment on column public.staff_members.pin_lookup_hash is
  'HMAC used to locate a PIN record without storing or querying the PIN itself.';

comment on table public.authorized_devices is
  'Browsers explicitly authorized by an owner to access the Tally sign-in flow.';

comment on table public.staff_sessions is
  'Revocable application sessions bound to both a staff member and an authorized device.';
