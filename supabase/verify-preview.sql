-- Run AFTER the migration in the same project's SQL Editor.
-- Synthetic test registrations and sessions are rolled back at the end.
begin;
do $$
declare t text; e text := 'qa-' || gen_random_uuid()::text || '@example.invalid';
  b text := replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', ''); v uuid; allowed boolean;
begin
  if has_function_privilege('anon', 'public.cleanup_preview_data()', 'EXECUTE')
    or has_function_privilege('authenticated', 'public.cleanup_preview_data()', 'EXECUTE')
    or has_function_privilege('service_role', 'public.cleanup_preview_data()', 'EXECUTE') then
    raise exception 'Maintenance function exposed';
  end if;
  foreach t in array array['preview_visitors','preview_sessions','preview_rate_limits'] loop
    if not (select relrowsecurity from pg_class where oid = ('public.' || t)::regclass) then
      raise exception 'RLS disabled: %', t;
    end if;
    if has_table_privilege('anon', 'public.' || t, 'SELECT,INSERT,UPDATE,DELETE')
      or has_table_privilege('authenticated', 'public.' || t, 'SELECT,INSERT,UPDATE,DELETE') then
      raise exception 'Public table access: %', t;
    end if;
  end loop;
  if has_function_privilege('anon', 'public.register_preview_visitor(text,text,text,text,text)', 'EXECUTE')
    or has_function_privilege('authenticated', 'public.register_preview_visitor(text,text,text,text,text)', 'EXECUTE') then
    raise exception 'Public registration RPC access';
  end if;
  for i in 1..11 loop
    allowed := public.register_preview_visitor(e, 'student', 'preview-2026-11-29',
      replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', ''), b);
    if allowed <> (i <= 10) then raise exception 'Rate limit failed at attempt %', i; end if;
  end loop;
  if (select count(*) from public.preview_visitors where email = e) <> 1 then
    raise exception 'Email uniqueness failed';
  end if;
  select id into v from public.preview_visitors where email = e;
  if (select count(*) from public.preview_sessions where visitor_id = v) <> 10 then
    raise exception 'Session creation failed';
  end if;
  -- Exhausted buckets must recover without any cleanup job running.
  update public.preview_rate_limits set expires_at = now() - interval '1 second' where bucket_hash = b;
  if not public.register_preview_visitor(e, 'explorer', 'preview-2026-11-29',
    replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', ''), b) then
    raise exception 'Expired rate bucket failed to reset';
  end if;
  if (select attempts from public.preview_rate_limits where bucket_hash = b) <> 1 then
    raise exception 'Rate counter did not reset';
  end if;
  -- Check definer functions cannot resolve attacker-controlled schema objects.
  if exists (select 1 from pg_proc p join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public' and p.proname in ('register_preview_visitor','cleanup_preview_data')
    and (not p.prosecdef or not coalesce(p.proconfig @> array['search_path=""'], false))) then
    raise exception 'Unsafe function security configuration';
  end if;
  begin
    insert into public.preview_visitors (email,role,consent_version) values ('UPPER-' || e,'student','test');
    raise exception using errcode = 'P0002', message = 'Email normalization constraint missing';
  exception when check_violation then null;
  end;
  begin
    insert into public.preview_visitors (email,role,consent_version) values ('bad-role-' || e,'unsupported','test');
    raise exception using errcode = 'P0002', message = 'Role constraint missing';
  exception when check_violation then null;
  end;
  delete from public.preview_visitors where id = v;
  if exists (select 1 from public.preview_sessions where visitor_id = v) then
    raise exception 'Session deletion cascade failed';
  end if;
  raise notice 'PASS: RLS, privileges, rate reset, uniqueness, roles, email normalization, function configuration, sessions and deletion cascade. Scheduler execution and retention cleanup NOT tested.';
end;
$$;
rollback;
