begin;

-- Access is restricted to the server's service-role connection.
create table public.preview_visitors (
  id uuid primary key default gen_random_uuid(),
  email text not null unique,
  role text not null check (role in ('student', 'professional', 'explorer')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  consent_version text not null,
  constraint normalized_email check (
    email = lower(btrim(email))
    and length(email) <= 254
    and email ~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$'
  )
);

create table public.preview_sessions (
  token_hash text primary key check (token_hash ~ '^[0-9a-f]{64}$'),
  visitor_id uuid not null references public.preview_visitors(id) on delete cascade,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null
);
create index preview_sessions_expiry on public.preview_sessions(expires_at);
create index preview_sessions_visitor on public.preview_sessions(visitor_id);
create index preview_visitors_retention on public.preview_visitors(created_at);

-- Stores keyed hashes, never raw IP addresses. Expired buckets need pruning.
create table public.preview_rate_limits (
  bucket_hash text primary key check (bucket_hash ~ '^[0-9a-f]{64}$'),
  attempts integer not null default 1 check (attempts > 0),
  expires_at timestamptz not null
);
create index preview_rate_limits_expiry on public.preview_rate_limits(expires_at);

alter table public.preview_visitors enable row level security;
alter table public.preview_sessions enable row level security;
alter table public.preview_rate_limits enable row level security;

-- Intentionally no public policies. All reads and mutations go through the API.
revoke all on public.preview_visitors from public, anon, authenticated;
revoke all on public.preview_sessions from public, anon, authenticated;
revoke all on public.preview_rate_limits from public, anon, authenticated;
grant all on public.preview_visitors to service_role;
grant all on public.preview_sessions to service_role;
grant all on public.preview_rate_limits to service_role;

-- Serialize attempts per keyed address; registration and session creation are atomic.
create function public.register_preview_visitor(
  p_email text, p_role text, p_consent text, p_token_hash text, p_bucket_hash text
) returns boolean language plpgsql security definer set search_path = '' as $$
declare current_attempts integer; visitor uuid;
begin
  if p_consent <> 'preview-2026-11-29' or p_email <> lower(btrim(p_email))
    or p_role not in ('student', 'professional', 'explorer') then
    raise exception 'Invalid registration';
  end if;
  insert into public.preview_rate_limits (bucket_hash, attempts, expires_at)
    values (p_bucket_hash, 1, now() + interval '15 minutes')
  on conflict (bucket_hash) do update set
    attempts = case when preview_rate_limits.expires_at < now() then 1 else preview_rate_limits.attempts + 1 end,
    expires_at = case when preview_rate_limits.expires_at < now() then now() + interval '15 minutes' else preview_rate_limits.expires_at end
  returning attempts into current_attempts;
  if current_attempts > 10 then return false; end if;
  insert into public.preview_visitors (email, role, consent_version)
    values (p_email, p_role, p_consent)
  on conflict (email) do update set role = excluded.role,
    consent_version = excluded.consent_version, updated_at = now()
  returning id into visitor;
  insert into public.preview_sessions (token_hash, visitor_id, expires_at)
    values (p_token_hash, visitor, now() + interval '30 days');
  return true;
end;
$$;
revoke all on function public.register_preview_visitor(text,text,text,text,text) from public, anon, authenticated;
grant execute on function public.register_preview_visitor(text,text,text,text,text) to service_role;

-- Maintenance is deliberately separate from registration. Creating this function
-- does NOT schedule it. Retention is measured from initial registration, not updates.
create function public.cleanup_preview_data()
returns void language plpgsql security definer set search_path = '' as $$
begin
  perform pg_catalog.pg_advisory_xact_lock(208614, 1);
  delete from public.preview_visitors where created_at <= now() - interval '12 months';
  -- Visitor deletion also deletes its sessions through the existing foreign key.
  delete from public.preview_sessions where expires_at <= now();
  delete from public.preview_rate_limits where expires_at <= now();
end;
$$;
-- Only the database owner/scheduler may invoke maintenance, not the web backend.
revoke all on function public.cleanup_preview_data() from public, anon, authenticated, service_role;

commit;
