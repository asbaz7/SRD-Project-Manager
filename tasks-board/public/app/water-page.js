// Water daily page: shows the islands' daily water reports stored on the board's database
// (fetched from the Fleet Manager every day at 11:00 Maldives time). Board members only.
(async () => {
  const box = document.getElementById('water-panel');
  const cfg = window.SCRD_CONFIG || {};
  const gate = (title, text, link) => { box.innerHTML = ''; const d = document.createElement('div'); d.className = 'wp-gate';
    const h = document.createElement('h1'); h.textContent = title; const p = document.createElement('p'); p.textContent = text; d.append(h, p);
    if (link) { const a = document.createElement('a'); a.href = link[1]; a.textContent = link[0]; d.appendChild(a); } box.appendChild(d); };
  if (!window.supabase || !cfg.supabaseUrl) return gate('Water reports', 'The page could not start. Reload to try again.');
  const sb = window.supabase.createClient(cfg.supabaseUrl, cfg.supabaseKey, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: false } });
  const { data: s } = await sb.auth.getSession();
  if (!s.session) return gate('Sign in first', 'Water reports are for the SCRD board\'s members. Sign in on the board, then come back to this page.', ['Go to the board', '/']);
  const { data: member } = await sb.rpc('is_scrd_board_member');
  if (member !== true) return gate('No access', (s.session.user.email || 'This account') + ' is not on the SCRD board\'s list. Ask the board\'s owner to add it.', ['Back to the board', '/']);
  document.getElementById('wp-nav').hidden = false;
  document.getElementById('wp-who').textContent = s.session.user.email || '';

  const shift = (d, k) => { const t = new Date(d + 'T00:00:00Z'); t.setUTCDate(t.getUTCDate() + k); return t.toISOString().slice(0, 10); };
  // load the chosen day and the 13 days before it (for the trend charts)
  const load = async (day) => {
    let to = day;
    if (!to) {
      const { data, error } = await sb.from('water_daily_days').select('date').order('date', { ascending: false }).limit(1);
      if (error) return gate('Could not load', error.message);
      if (!data.length) return gate('No water reports yet', 'Reports are fetched from the Fleet Manager every day at 11:00. Check back after that.', ['Back to the board', '/']);
      to = data[0].date;
    }
    const from = shift(to, -13);
    const [dq, rq] = await Promise.all([
      sb.from('water_daily_days').select('date, not_reported').gte('date', from).lte('date', to).order('date'),
      sb.from('water_daily_reports').select('date, island, raw').gte('date', from).lte('date', to).order('date').limit(2000),
    ]);
    if (dq.error || rq.error) return gate('Could not load', (dq.error || rq.error).message);
    const days = dq.data.map((d) => ({ date: d.date, not_reported: d.not_reported || [], islands: rq.data.filter((r) => r.date === d.date).map((r) => Object.assign({ plants: [], flags: [] }, r.raw, { island: r.island, date: r.date })) }));
    if (!days.length || days[days.length - 1].date !== to) days.push({ date: to, islands: [], not_reported: [] });   // a day with nothing stored
    WaterPanel.render(box, { source: 'scrd-board', units: { volume: 'm3', capacity: 'TPD', energy: 'kWh' }, days }, { onDay: (d) => load(d) });
  };
  await load(null);
  // pick up the 11:00 fetch while the page is open on a TV
  setInterval(() => { if (!box.querySelector('.wp-dwrap') && !(box._wp && box._wp.tv)) load(null); }, 1800000);
})();
