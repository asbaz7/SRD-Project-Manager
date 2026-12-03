// Reads the board's shared database live and hands each list to the board.
(async () => {
  const note = document.getElementById('db-note');
  const say = (t) => { if (!note) return; note.textContent = t || ''; note.hidden = !t; };
  const db = await claude.use('db');
  if (!db) {
    ['tasks', 'outages', 'team', 'islands', 'gensets'].forEach((k) => SCRD.fail(k, 'No data connection'));
    say('');
    return;
  }
  window.SCRD_DB = db;
  const pending = new Set(['tasks', 'outages', 'team', 'islands']);
  const timer = setTimeout(() => { if (pending.size) say('Can’t reach the board’s data yet. It will appear once the connection returns.'); }, 10000);
  const settle = (k, snap) => {
    if (!snap.metadata.fromCache) pending.delete(k);
    if (!pending.size) { clearTimeout(timer); say(''); }
  };
  const fail = (k) => (e) => { SCRD.fail(k, e && e.message); pending.delete(k); say('Some of the board’s data could not be loaded. Reopen the board to try again.'); };

  db.collection('tasks').onSnapshot((s) => {
    SCRD.set('tasks', s.docs.map((d) => Object.assign({}, d.data(), { id: d.id })));
    settle('tasks', s);
  }, fail('tasks'));

  db.collection('outages').onSnapshot((s) => {
    SCRD.set('outages', s.docs.map((d) => Object.assign({ service: 'Electricity' }, d.data(), { id: d.id })));
    settle('outages', s);
  }, fail('outages'));

  // attendance: one document per day, the board shows the latest day
  db.collection('attendance').orderBy('date', 'desc').limit(1).onSnapshot((s) => {
    const d = s.docs[0];
    const day = d ? d.data() : null;
    SCRD.set('team', day && Array.isArray(day.rows) ? day.rows.map((r) => Object.assign({ date: day.date }, r)) : []);
    settle('team', s);
  }, fail('team'));

  // gensets: read-only, live from the SRD Utility Manager's records (refreshed every 5 minutes)
  const sb = window.SCRD_AUTH && window.SCRD_AUTH.sb;
  const loadGensets = async () => {
    if (!sb) return SCRD.fail('gensets', 'No data connection');
    const { data, error } = await sb.rpc('scrd_board_gensets');
    if (error) { if (SCRD.get('gensets') == null) SCRD.fail('gensets', error.message); return; }
    SCRD.set('gensets', data || []);
  };
  window.SCRD_reloadGensets = loadGensets;

  // water: the islands' daily reports, stored once a day from the Fleet Manager's feed (last 31 days)
  const loadWater = async () => {
    if (!sb) return SCRD.fail('water', 'No data connection');
    const dq = await sb.from('water_daily_days').select('date, not_reported').order('date', { ascending: false }).limit(31);
    if (dq.error) { if (SCRD.get('water') == null) SCRD.fail('water', dq.error.message); return; }
    const dates = (dq.data || []).map((d) => d.date).sort();
    if (!dates.length) return SCRD.set('water', { days: [] });
    const rq = await sb.from('water_daily_reports').select('date, island, raw').gte('date', dates[0]).order('date').limit(5000);
    if (rq.error) { if (SCRD.get('water') == null) SCRD.fail('water', rq.error.message); return; }
    const by = new Map(dates.map((d) => [d, []]));
    for (const r of rq.data || []) if (by.has(r.date)) by.get(r.date).push(Object.assign({ plants: [], flags: [] }, r.raw, { island: r.island, date: r.date }));
    const nr = new Map((dq.data || []).map((d) => [d.date, d.not_reported || []]));
    SCRD.set('water', { days: dates.map((d) => ({ date: d, islands: by.get(d), not_reported: nr.get(d) || [] })) });
  };
  window.SCRD_reloadWater = loadWater;
  loadWater();
  setInterval(loadWater, 1800000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) loadWater(); });
  loadGensets();
  setInterval(loadGensets, 300000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) loadGensets(); });

  db.doc('ref/islands').onSnapshot((d) => {
    const v = d.exists ? d.data() : null;
    SCRD.set('islands', v && Array.isArray(v.rows) ? v.rows : []);
    settle('islands', d);
  }, fail('islands'));
})();
