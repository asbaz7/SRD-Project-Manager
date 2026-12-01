-- Board editors can update a genset's status and fault. Writes go to the SRD Utility Manager's own
-- assets row and status history, so the app's triggers (audit log, auto work order when set down) run as usual.
create or replace function public.scrd_board_set_genset(p_id uuid, p_status text, p_note text, p_fault text, p_fault_note text)
returns void
language plpgsql security definer set search_path = public, pg_temp
as $$
declare
  actor uuid;
  v_email text;
  st text := lower(trim(coalesce(p_status, '')));
  fl text := lower(trim(coalesce(p_fault, 'none')));
begin
  if not public.is_scrd_board_editor() then raise exception 'not allowed' using errcode = '42501'; end if;
  if st not in ('running', 'standby', 'down', 'maintenance', 'disconnected', 'unknown') then raise exception 'bad status %', st; end if;
  if fl not in ('none', 'minor', 'major') then raise exception 'bad fault level %', fl; end if;
  if not exists (select 1 from assets where id = p_id and kind = 'genset' and active) then raise exception 'genset not found'; end if;

  select u.email into v_email from auth.users u where u.id = auth.uid();
  select id into actor from users where lower(users.email) = lower(v_email) and active limit 1;
  perform set_config('app.user_id', coalesce(actor::text, ''), true);

  update assets set
    status = st::asset_status,
    status_note = nullif(trim(coalesce(p_note, '')), ''),
    status_at = now(),
    status_by = actor,
    fault_level = fl,
    fault_note = case when fl = 'none' then null else nullif(trim(coalesce(p_fault_note, p_note, '')), '') end,
    fault_at = case when fl is distinct from fault_level or coalesce(p_fault_note, '') is distinct from coalesce(fault_note, '') then now() else fault_at end,
    fault_by = case when fl is distinct from fault_level or coalesce(p_fault_note, '') is distinct from coalesce(fault_note, '') then actor else fault_by end
  where id = p_id;

  insert into asset_status_log (asset_id, status, note, reported_by)
  values (p_id, st::asset_status, coalesce(nullif(trim(coalesce(p_note, '')), '') || ' ', '') || '(from SCRD board' || coalesce(', ' || v_email, '') || ')', actor);
end $$;
revoke all on function public.scrd_board_set_genset(uuid, text, text, text, text) from public, anon;
grant execute on function public.scrd_board_set_genset(uuid, text, text, text, text) to authenticated;
