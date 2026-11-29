-- Read-only genset list for the SCRD board, taken live from the SRD Utility Manager's records.
-- Only board members can call it; app tables stay closed to the board otherwise.
create or replace function public.scrd_board_gensets()
returns table (
  id uuid, island text, tag text, make_model text, rated_kw numeric, operating_kw numeric,
  status text, status_note text, fault_level text, fault_note text, fault_at timestamptz,
  total_hours numeric, hours_since_overhaul numeric, last_overhaul_on date, needs_overhaul boolean,
  max_load_kw numeric, report_month date, updated_at timestamptz
)
language sql stable security definer set search_path = public, pg_temp
as $$
  with alias(app_name, board_name) as (values
    ('ADh. Dhihdhoo','ADh. Dhidhdhoo'), ('ADh. Hangnameedhoo','ADh. Hangnaameedhoo'), ('Dh. Rinbidhoo','Dh. Rinbudhoo'),
    ('F. Bilehdhoo','F. Bileddhoo'), ('F. Dhranboodhoo','F. Dharanboodhoo'), ('Th. Gaadhifushi','Th. Gaadhiffushi')),
  g as (
    select a.*, at.code || '. ' || i.name as app_island
    from assets a join facilities f on f.id = a.facility_id join islands i on i.id = f.island_id join atolls at on at.id = i.atoll_id
    where a.kind = 'genset' and a.active and f.active is not false
  ),
  ec as (select distinct on (asset_id) * from engine_conditions order by asset_id, report_month desc)
  select g.id, coalesce(al.board_name, g.app_island), g.tag, g.make_model,
    case when g.capacity_unit ilike 'kva' then round(g.rated_capacity * 0.8) else g.rated_capacity end,
    case when g.capacity_unit ilike 'kva' then round(g.operating_capacity * 0.8) else g.operating_capacity end,
    g.status::text, g.status_note, coalesce(g.fault_level, 'none'), g.fault_note, g.fault_at,
    coalesce(ec.total_hours, g.running_hours), ec.hours_since_overhaul, ec.last_overhaul_on, coalesce(ec.needs_overhaul, false),
    ec.max_load_kw, ec.report_month, g.updated_at
  from g left join alias al on al.app_name = g.app_island left join ec on ec.asset_id = g.id
  where public.is_scrd_board_member()
  order by 2, nullif(regexp_replace(g.tag, '\D', '', 'g'), '')::int nulls last, g.tag;
$$;
revoke all on function public.scrd_board_gensets() from public, anon;
grant execute on function public.scrd_board_gensets() to authenticated;
