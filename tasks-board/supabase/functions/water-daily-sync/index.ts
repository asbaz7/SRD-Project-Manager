// Fetches the Fleet Manager's daily water feed on the server and stores it in Supabase.
// Runs daily at 11:00 Maldives time (pg_cron) and can be called by hand for a backfill:
//   POST /functions/v1/water-daily-sync   header x-sync-secret: <vault water_sync_secret>   body {"from":"YYYY-MM-DD","to":"YYYY-MM-DD"}
// Secrets: WATER_SHARE_TOKEN (the feed's bearer key, an Edge Function secret). The run secret is in Vault as 'water_sync_secret'.
import { createClient } from "npm:@supabase/supabase-js@2.57.0";

const FEED = "https://regional-estock.fly.dev/api/share/water/daily";
const MV_OFFSET_MS = 5 * 3600 * 1000;
const isDate = (s: unknown) => typeof s === "string" && /^\d{4}-\d{2}-\d{2}$/.test(s);
const shift = (d: string, k: number) => { const t = new Date(d + "T00:00:00Z"); t.setUTCDate(t.getUTCDate() + k); return t.toISOString().slice(0, 10); };
const num = (v: unknown) => (v === null || v === undefined || v === "" || isNaN(Number(v)) ? null : Number(v));
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });

Deno.serve(async (req) => {
  const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
  // the run secret lives in the database's vault (pg_cron sends it); only the service role can read it
  const { data: secret } = await db.rpc("water_sync_secret");
  if (!secret || req.headers.get("x-sync-secret") !== secret) return json({ error: "not allowed" }, 401);
  const token = Deno.env.get("WATER_SHARE_TOKEN");
  const log = (row: Record<string, unknown>) => db.from("water_daily_sync_log").insert(row);

  let body: Record<string, unknown> = {};
  try { body = await req.json(); } catch { /* no body: daily run */ }
  // default: the last 3 days up to yesterday (Maldives), so late reports and corrections are picked up
  const yesterday = shift(new Date(Date.now() + MV_OFFSET_MS).toISOString().slice(0, 10), -1);
  let to = isDate(body.to) ? String(body.to) : yesterday;
  let from = isDate(body.from) ? String(body.from) : shift(to, -2);
  if (from > to) [from, to] = [to, from];
  if ((Date.parse(to) - Date.parse(from)) / 86400000 > 30) from = shift(to, -30);   // the feed gives up to 31 days

  if (!token) { await log({ range_from: from, range_to: to, ok: false, message: "WATER_SHARE_TOKEN is not set" }); return json({ error: "feed key not set" }, 500); }

  let feed: any;
  try {
    const r = await fetch(`${FEED}?from=${from}&to=${to}`, { headers: { authorization: `Bearer ${token}`, accept: "application/json" } });
    if (!r.ok) throw new Error(`feed answered ${r.status} ${(await r.text()).slice(0, 200)}`);
    feed = await r.json();
  } catch (e) {
    await log({ range_from: from, range_to: to, ok: false, message: String((e as Error).message || e).slice(0, 500) });
    return json({ error: String((e as Error).message || e) }, 502);
  }

  const days: any[] = Array.isArray(feed?.days) ? feed.days : feed?.date ? [feed] : [];
  const reports: any[] = [], dayRows: any[] = [];
  for (const d of days) {
    if (!isDate(d?.date)) continue;
    const islands = Array.isArray(d.islands) ? d.islands : [];
    for (const i of islands) {
      if (!i || typeof i.island !== "string") continue;
      reports.push({
        date: d.date, island: i.island,
        production_m3: num(i.production_m3), rainwater_m3: num(i.rainwater_m3), distribution_m3: num(i.distribution_m3),
        storage_m3: num(i.storage_m3), storage_capacity_m3: num(i.storage_capacity_m3), electricity_kwh: num(i.electricity_kwh),
        plants: Array.isArray(i.plants) ? i.plants : [], flags: Array.isArray(i.flags) ? i.flags : [],
        raw: i, fetched_at: new Date().toISOString(),
      });
    }
    dayRows.push({ date: d.date, not_reported: Array.isArray(d.not_reported) ? d.not_reported.map(String) : [], island_count: islands.length, fetched_at: new Date().toISOString() });
  }

  try {
    for (let k = 0; k < reports.length; k += 500) {
      const { error } = await db.from("water_daily_reports").upsert(reports.slice(k, k + 500), { onConflict: "date,island" });
      if (error) throw error;
    }
    if (dayRows.length) { const { error } = await db.from("water_daily_days").upsert(dayRows, { onConflict: "date" }); if (error) throw error; }
  } catch (e) {
    await log({ range_from: from, range_to: to, days: dayRows.length, islands: reports.length, ok: false, message: "store failed: " + String((e as any).message || e).slice(0, 400) });
    return json({ error: "store failed" }, 500);
  }
  await log({ range_from: from, range_to: to, days: dayRows.length, islands: reports.length, ok: true, message: null });
  return json({ ok: true, from, to, days: dayRows.length, islands: reports.length });
});
