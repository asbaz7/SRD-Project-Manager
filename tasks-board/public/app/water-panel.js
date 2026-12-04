// Water daily panel, from the Fleet Manager team's template (SRD water daily panel - template.html, 4 Dec 2026).
// WaterPanel.render(el, feed, options): attention list, island cards, map, detail panel and TV mode.
/* ---------- WaterPanel: render(el, feed, options) ---------- */
const WaterPanel = (() => {
  const ATOLLS = { AA: 'Alif Alif', ADh: 'Alif Dhaal', V: 'Vaavu', M: 'Meemu', F: 'Faafu', Dh: 'Dhaalu', Th: 'Thaa' };
  const ORDER = Object.keys(ATOLLS);
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const n0 = v => v == null ? '–' : Math.round(v).toLocaleString('en-GB');
  const pct = (a, b) => (a == null || !b) ? 0 : Math.max(0, Math.min(100, 100 * a / b));
  const atollOf = isl => String(isl).split('.')[0];
  const shortName = isl => String(isl).replace(/^[A-Za-z]+\.\s*/, '');
  const fmtDay = d => new Date(d + 'T00:00:00').toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  const shift = (d, k) => { const t = new Date(d + 'T00:00:00Z'); t.setUTCDate(t.getUTCDate() + k); return t.toISOString().slice(0, 10); };
  const FLAG = { use_high: 'Possible leak', storage_low: 'Low storage', storage_falling: 'Storage falling', plant_down: 'Plant down', not_sent: 'Not sent' };
  const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const WAVE = (cls, d) => `<svg class="${cls}" viewBox="0 0 2400 70" preserveAspectRatio="none" aria-hidden="true"><path d="${d}"/></svg>`;

  // gradients and the tank's clip shape, shared by every tank on the page
  const DEFS = `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>
    <linearGradient id="wp-g-water" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5fb7f5"/><stop offset=".35" stop-color="#2a86dd"/><stop offset="1" stop-color="#0c4f9e"/></linearGradient>
    <linearGradient id="wp-g-water-low" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f59a8f"/><stop offset=".35" stop-color="#e05252"/><stop offset="1" stop-color="#9c1f1f"/></linearGradient>
    <linearGradient id="wp-g-surf" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#b9e0fc"/><stop offset="1" stop-color="#5aaaf0"/></linearGradient>
    <linearGradient id="wp-g-surf-low" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f9caca"/><stop offset="1" stop-color="#e88484"/></linearGradient>
    <linearGradient id="wp-g-steel" x1="0" x2="1"><stop offset="0" stop-color="#6c7889"/><stop offset=".2" stop-color="#c5cdd9"/><stop offset=".4" stop-color="#f3f6fa"/><stop offset=".65" stop-color="#bfc8d4"/><stop offset="1" stop-color="#626e80"/></linearGradient>
    <linearGradient id="wp-g-glass" x1="0" x2="1"><stop offset="0" stop-color="#8d9db2" stop-opacity=".62"/><stop offset=".3" stop-color="#dfe7f0" stop-opacity=".4"/><stop offset=".5" stop-color="#f4f7fb" stop-opacity=".32"/><stop offset=".75" stop-color="#c9d3df" stop-opacity=".42"/><stop offset="1" stop-color="#7f8fa5" stop-opacity=".66"/></linearGradient>
    <linearGradient id="wp-g-depth" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".28"/></linearGradient>
    <linearGradient id="wp-g-body" x1="0" x2="1"><stop offset="0" stop-color="#c7d2df" stop-opacity=".55"/><stop offset=".5" stop-color="#eef3f8" stop-opacity=".35"/><stop offset="1" stop-color="#b3c0cf" stop-opacity=".6"/></linearGradient>
    <linearGradient id="wp-g-inner" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8e9bad" stop-opacity=".55"/><stop offset="1" stop-color="#d9e1ea" stop-opacity=".35"/></linearGradient>
    <linearGradient id="wp-g-glass2" x1="0" x2="1"><stop offset="0" stop-color="#0b1e3a" stop-opacity=".22"/><stop offset=".12" stop-color="#fff" stop-opacity=".08"/><stop offset=".5" stop-color="#fff" stop-opacity="0"/><stop offset=".85" stop-color="#0b1e3a" stop-opacity=".08"/><stop offset="1" stop-color="#0b1e3a" stop-opacity=".3"/></linearGradient>
    <linearGradient id="wp-g-cyl" x1="0" x2="1"><stop offset="0" stop-color="#0d4587"/><stop offset=".22" stop-color="#1f74cc"/><stop offset=".42" stop-color="#4da3ee"/><stop offset=".68" stop-color="#1f74cc"/><stop offset="1" stop-color="#0a3a75"/></linearGradient>
    <linearGradient id="wp-g-cyl-low" x1="0" x2="1"><stop offset="0" stop-color="#7a1717"/><stop offset=".22" stop-color="#c53d3d"/><stop offset=".42" stop-color="#ec7f7f"/><stop offset=".68" stop-color="#c53d3d"/><stop offset="1" stop-color="#671212"/></linearGradient>
    <linearGradient id="wp-g-roof" x1="0" x2="1"><stop offset="0" stop-color="#7f8b9c"/><stop offset=".3" stop-color="#d7dee7"/><stop offset=".48" stop-color="#f6f8fb"/><stop offset=".75" stop-color="#b9c3cf"/><stop offset="1" stop-color="#6d798a"/></linearGradient>
    <clipPath id="wp-cclip"><circle cx="72" cy="72" r="60"/></clipPath>
    <clipPath id="wp-clip"><path d="M22 40V160A48 9 0 0 0 118 160V40Z"/></clipPath>
  </defs></svg>`;
  const hoop = y => `<path d="M22 ${y}A48 9 0 0 0 118 ${y}" fill="none" stroke="#56627a" stroke-width="2.6"/><path d="M22 ${y - 1.4}A48 9 0 0 0 118 ${y - 1.4}" fill="none" stroke="#fff" stroke-opacity=".55" stroke-width=".8"/>`;
  // a bolted steel storage tank on a concrete base: domed roof with vent, steel hoops with bolts, ladder, inlet and
  // outlet pipes; the wall is drawn clear so the water shows at its real level
  function tank(full, low, active) {
    const w = low ? '-low' : '', mark = low ? '#d83a3a' : '#1f74e0';
    const band = (y, h) => `<path d="M21 ${y}A49 9.2 0 0 0 119 ${y}V${y + h}A49 9.2 0 0 1 21 ${y + h}Z" fill="url(#wp-g-steel)" stroke="#4d596b" stroke-width=".6"/>` +
      [30, 42, 56, 70, 84, 98, 110].map(x => { const t = (x - 70) / 49, yy = y + h / 2 + 9.2 * Math.sqrt(Math.max(0, 1 - t * t)); return `<circle cx="${x}" cy="${yy.toFixed(1)}" r=".9" fill="#3e4958"/>`; }).join('');
    return `<svg class="wp-tanksvg" viewBox="-20 0 164 186" role="img" aria-label="Storage tank ${full.toFixed(0)}% full">
      <ellipse cx="70" cy="176" rx="64" ry="7" fill="#0b1e3a" opacity=".14"/>
      <path d="M10 163A60 10 0 0 0 130 163V171A60 10 0 0 1 10 171Z" fill="#9aa3ae"/><ellipse cx="70" cy="163" rx="60" ry="10" fill="#c4cbd4"/>
      <path d="M22 40V160A48 9 0 0 0 118 160V40Z" fill="url(#wp-g-body)"/>
      <g clip-path="url(#wp-clip)"><g class="wp-wg" data-h="${full.toFixed(0)}">
        <rect x="22" y="40" width="96" height="140" fill="url(#wp-g-cyl${w})"/>
        <rect x="22" y="40" width="96" height="140" fill="url(#wp-g-depth)"/>
        ${active ? '<circle class="wp-bub" cx="50" cy="40" r="1.6" fill="#fff"/><circle class="wp-bub b2" cx="74" cy="40" r="1.2" fill="#fff"/><circle class="wp-bub b3" cx="90" cy="40" r="1.9" fill="#fff"/>' : ''}
        <ellipse class="wp-surf" cx="70" cy="40" rx="48" ry="9" fill="url(#wp-g-surf${w})" stroke="#fff" stroke-opacity=".7" stroke-width=".8"/>
      </g></g>
      <path d="M22 40V160A48 9 0 0 0 118 160V40Z" fill="url(#wp-g-glass2)"/>
      <g stroke="#5b677a" stroke-opacity=".35" stroke-width=".7"><path d="M46 47V165M70 49V169M94 47V165"/></g>
      <rect x="28" y="50" width="8" height="104" rx="4" fill="#fff" opacity=".3"/><rect x="39.500" y="54" width="2.4" height="96" rx="1.2" fill="#fff" opacity=".18"/>
      ${band(78, 4)}${band(118, 4)}${band(156, 6)}
      <!-- inlet from the roof side -->
      <path d="M-6 30H14a6 6 0 0 1 6 6V44" fill="none" stroke="#56627a" stroke-width="6.5" stroke-linecap="round"/><path d="M-6 30H14a6 6 0 0 1 6 6V44" fill="none" stroke="url(#wp-g-steel)" stroke-width="4.6" stroke-linecap="round"/>
      <rect x="-9" y="24.500" width="4" height="11" rx="1" fill="#7c8899"/>
      <!-- roof -->
      <path d="M18 40Q70 12 122 40A52 10 0 0 1 18 40Z" fill="url(#wp-g-roof)" stroke="#4d596b" stroke-width=".9"/>
      <g stroke="#4d596b" stroke-opacity=".45" stroke-width=".7" fill="none"><path d="M70 24L34 46M70 24L52 49.500M70 24V50M70 24L88 49.500M70 24L106 46"/></g>
      <path d="M18 40A52 10 0 0 0 122 40" fill="none" stroke="#fff" stroke-opacity=".7" stroke-width="1"/>
      <path d="M18 40A52 10 0 0 0 122 40V43.500A52 10 0 0 1 18 43.500Z" fill="url(#wp-g-steel)" stroke="#4d596b" stroke-width=".6"/>
      <rect x="64" y="15" width="12" height="10" fill="url(#wp-g-steel)" stroke="#4d596b" stroke-width=".8"/><ellipse cx="70" cy="15" rx="9.500" ry="3" fill="#d5dce5" stroke="#4d596b" stroke-width=".8"/>
      <!-- ladder -->
      <g fill="none" stroke-linecap="round"><path d="M98 33V170M108 35.500V168" stroke="#3f4a5a" stroke-width="1.7"/>
        <path d="M98 46h10M98 56h10M98 66h10M98 76h10M98 86h10M98 96h10M98 106h10M98 116h10M98 126h10M98 136h10M98 146h10M98 156h10" stroke="#3f4a5a" stroke-width="1.1"/>
        <path d="M98 33q0 -7 5 -7t5 7" stroke="#3f4a5a" stroke-width="1.4"/></g>
      <!-- outlet with valve -->
      <rect x="118" y="146" width="20" height="7" fill="url(#wp-g-steel)" stroke="#4d596b" stroke-width=".7"/>
      <path d="M124 144.500l8 10v-10l-8 10z" fill="#c23a3a" stroke="#7d1f1f" stroke-width=".6"/><path d="M128 144.500V139M124 139h8" stroke="#56627a" stroke-width="1.4" stroke-linecap="round"/>
      <rect x="137" y="142.500" width="3.500" height="14" rx="1" fill="#7c8899"/>
      <!-- level scale -->
      <g stroke="var(--muted)" stroke-width="1"><path d="M8 40V160"/><path d="M3 40h5M5 70h3M3 100h5M5 130h3M3 160h5"/></g>
      <text x="0" y="43" text-anchor="end">100</text><text x="0" y="103" text-anchor="end">50</text><text x="0" y="163" text-anchor="end">0%</text>
      <path class="wp-ptr" data-h="${full.toFixed(0)}" d="M9 40l8-5v10z" fill="${mark}"/>
    </svg>`;
  }

  // ----- map: the same 54 islands and positions as the SCRD Operations Board's map (tasks.islandsmanager.org) -----
  const GEO = [["AA. Bodufolhudhoo",4.18574,72.77399],["AA. Feridhoo",4.05098,72.72523],["AA. Himandhoo",3.92053,72.74444],["AA. Maalhos",3.986,72.71932],["AA. Mathiveri",4.19125,72.74592],["AA. Rasdhoo",4.26147,72.99077],["AA. Thoddoo",4.43823,72.95934],["AA. Ukulhas",4.21513,72.86447],["ADh. Dhangethi",3.60807,72.95565],["ADh. Dhidhdhoo",3.48376,72.87776],["ADh. Dhigurah",3.52982,72.92612],["ADh. Fenfushi",3.48958,72.78434],["ADh. Hangnaameedhoo",3.84919,72.95418],["ADh. Kunburudhoo",3.77571,72.92502],["ADh. Mahibadhoo",3.75678,72.96894],["ADh. Mandhoo",3.69802,72.70898],["ADh. Omadhoo",3.79202,72.96303],["Dh. Bandidhoo",2.93669,72.99108],["Dh. Hulhudheli",2.85787,72.84638],["Dh. Kudahuvadhoo",2.6707,72.89142],["Dh. Maaenboodhoo",2.696,72.96248],["Dh. Meedhoo",2.99838,73.00695],["Dh. Rinbudhoo",2.92551,72.89596],["F. Bileddhoo",3.11783,72.98518],["F. Dharanboodhoo",3.06278,72.92612],["F. Feeali",3.26991,73.00289],["F. Magoodhoo",3.07903,72.96451],["F. Nilandhoo",3.05561,72.89142],["M. Dhiggaru",3.11048,73.56558],["M. Kolhufushi",2.7792,73.42465],["M. Maduvvari",3.098,73.583],["M. Mulah",2.94722,73.58472],["M. Muli",2.92054,73.58076],["M. Naalaafushi",2.89498,73.57745],["M. Raiymandhoo",3.087,73.643],["M. Veyvah",2.95687,73.5999],["Th. Buruni",2.55894,73.10767],["Th. Dhiyamigili",2.33885,73.33624],["Th. Gaadhiffushi",2.25222,73.2124],["Th. Guraidhoo",2.325,73.318],["Th. Hirilandhoo",2.2701,72.93203],["Th. Kandoodhoo",2.32068,72.91726],["Th. Kinbidhoo",2.16796,73.06635],["Th. Madifushi",2.35565,73.35392],["Th. Omadhoo",2.16747,73.02356],["Th. Thimarafushi",2.20899,73.14897],["Th. Vandhoo",2.29205,72.94163],["Th. Veymandoo",2.18773,73.09513],["Th. Vilufushi",2.50456,73.30823],["V. Felidhoo",3.47146,73.54773],["V. Fulidhoo",3.68049,73.41618],["V. Keyodhoo",3.46205,73.54947],["V. Rakeedhoo",3.31514,73.46995],["V. Thinadhoo",3.48778,73.53806]];
  const keyOf = s => shortName(s).toLowerCase().replace(/[^a-z]/g, '').replace(/hdh/g, 'dh').replace(/ddh/g, 'dh').replace(/ffu/g, 'fu').replace('dharan', 'dhran').replace('rinbu', 'rinbi');
  // atoll rims: the outlines the SCRD Operations Board uses (traced from Natural Earth 1:10m reefs, public domain); lon/lat
  const SHAPES = {"V":[[73.279,3.488],[73.278,3.508],[73.294,3.577],[73.305,3.6],[73.32,3.62],[73.385,3.683],[73.414,3.698],[73.465,3.67],[73.481,3.655],[73.489,3.632],[73.485,3.559],[73.496,3.551],[73.517,3.507],[73.549,3.502],[73.573,3.463],[73.591,3.462],[73.657,3.494],[73.68,3.492],[73.695,3.504],[73.716,3.501],[73.764,3.474],[73.757,3.451],[73.735,3.416],[73.706,3.395],[73.666,3.378],[73.62,3.368],[73.58,3.367],[73.564,3.353],[73.532,3.354],[73.503,3.345],[73.486,3.335],[73.484,3.308],[73.468,3.298],[73.456,3.303],[73.447,3.323],[73.427,3.334],[73.41,3.354],[73.398,3.377],[73.353,3.435],[73.324,3.455],[73.315,3.467],[73.297,3.471]],"M":[[73.337,2.799],[73.351,2.88],[73.345,2.905],[73.358,2.978],[73.361,3.175],[73.434,3.186],[73.461,3.183],[73.511,3.142],[73.525,3.135],[73.545,3.127],[73.568,3.132],[73.583,3.121],[73.618,3.115],[73.627,3.103],[73.645,3.105],[73.656,3.1],[73.661,3.086],[73.654,3.073],[73.642,3.069],[73.623,3.075],[73.613,3.067],[73.602,2.991],[73.613,2.975],[73.614,2.965],[73.585,2.883],[73.574,2.878],[73.554,2.88],[73.536,2.867],[73.437,2.822],[73.424,2.807],[73.436,2.78],[73.433,2.77],[73.424,2.763],[73.392,2.758],[73.366,2.764],[73.346,2.779]],"F":[[72.81,3.269],[72.811,3.29],[72.824,3.298],[72.825,3.325],[72.83,3.334],[72.87,3.343],[72.904,3.341],[72.913,3.347],[72.947,3.343],[72.974,3.332],[72.997,3.315],[73.024,3.278],[73.047,3.265],[73.059,3.232],[73.054,3.195],[73.033,3.172],[73.036,3.154],[73.029,3.139],[72.997,3.104],[72.975,3.094],[72.975,3.074],[72.968,3.064],[72.947,3.06],[72.928,3.045],[72.91,3.048],[72.89,3.039],[72.876,3.046],[72.872,3.057],[72.877,3.07],[72.888,3.075],[72.909,3.073],[72.916,3.08],[72.917,3.09],[72.873,3.141],[72.862,3.148],[72.829,3.2],[72.824,3.214],[72.823,3.251]],"Dh":[[72.825,2.919],[72.83,2.936],[72.845,2.945],[72.871,2.942],[72.892,2.957],[72.895,2.966],[72.891,2.991],[72.899,3.002],[72.916,3],[72.954,3.023],[72.978,3.03],[73.005,3.032],[73.026,3.02],[73.037,2.992],[73.045,2.898],[73.036,2.82],[73.038,2.749],[73.029,2.727],[72.981,2.708],[72.973,2.688],[72.965,2.682],[72.954,2.68],[72.933,2.688],[72.915,2.679],[72.903,2.655],[72.892,2.653],[72.882,2.658],[72.874,2.677],[72.855,2.699],[72.844,2.724],[72.83,2.819],[72.837,2.83],[72.834,2.866],[72.844,2.886]],"Th":[[72.908,2.453],[72.934,2.498],[72.961,2.522],[72.988,2.538],[73.009,2.532],[73.027,2.535],[73.053,2.552],[73.079,2.555],[73.092,2.571],[73.106,2.574],[73.125,2.559],[73.173,2.552],[73.198,2.535],[73.222,2.529],[73.227,2.524],[73.226,2.507],[73.237,2.498],[73.278,2.517],[73.313,2.522],[73.321,2.517],[73.33,2.507],[73.339,2.476],[73.371,2.433],[73.379,2.401],[73.373,2.352],[73.365,2.341],[73.34,2.33],[73.328,2.31],[73.305,2.306],[73.234,2.256],[73.223,2.239],[73.204,2.235],[73.171,2.212],[73.158,2.194],[73.14,2.191],[73.102,2.164],[73.063,2.154],[73.032,2.159],[73.017,2.149],[73.006,2.148],[72.995,2.156],[72.989,2.173],[72.956,2.201],[72.96,2.224],[72.958,2.232],[72.927,2.24],[72.911,2.271],[72.911,2.281],[72.919,2.297],[72.906,2.321],[72.91,2.338],[72.901,2.401]],"Ari":[[72.681,3.734],[72.716,3.774],[72.716,3.791],[72.687,3.813],[72.687,3.875],[72.698,3.917],[72.702,3.939],[72.714,3.957],[72.687,3.998],[72.687,4.046],[72.699,4.074],[72.687,4.097],[72.716,4.119],[72.714,4.138],[72.735,4.157],[72.738,4.174],[72.72,4.21],[72.727,4.276],[72.747,4.292],[72.789,4.28],[72.934,4.318],[72.923,4.292],[72.94,4.265],[72.933,4.13],[72.947,4.114],[72.958,4.068],[72.947,4.05],[72.95,3.964],[72.943,3.933],[72.961,3.892],[72.972,3.851],[72.963,3.816],[72.983,3.797],[72.987,3.757],[72.972,3.733],[72.975,3.704],[72.956,3.673],[72.957,3.632],[72.972,3.603],[72.939,3.587],[72.931,3.559],[72.945,3.535],[72.927,3.513],[72.905,3.521],[72.888,3.502],[72.895,3.48],[72.883,3.466],[72.865,3.471],[72.849,3.499],[72.809,3.498],[72.792,3.474],[72.771,3.476],[72.764,3.509],[72.73,3.528],[72.704,3.556],[72.714,3.604],[72.694,3.647],[72.692,3.665],[72.702,3.679]]};
  const PX = lon => (lon - 72.6) * 270, PY = lat => (4.5 - lat) * 270, FULL = [-132, 0, 600, 650];
  const RIM = { AA: 'Ari', ADh: 'Ari' }, LEFT = { AA: 1, ADh: 1, F: 1, Dh: 1, Th: 1 };
  function boxOf(a) {
    const p = GEO.filter(g => atollOf(g[0]) === a).map(g => [PX(g[2]), PY(g[1])]);
    let x0 = Math.min(...p.map(q => q[0])) - 50, x1 = Math.max(...p.map(q => q[0])) + 70, y0 = Math.min(...p.map(q => q[1])) - 40, y1 = Math.max(...p.map(q => q[1])) + 46;
    const ar = FULL[2] / FULL[3]; let w = x1 - x0, h = y1 - y0;
    if (w / h < ar) { const nw = h * ar; x0 -= (nw - w) / 2; w = nw; } else { const nh = w / ar; y0 -= (nh - h) / 2; h = nh; }
    return [x0, y0, w, h].map(v => Math.round(v * 10) / 10);
  }
  function mapSvg(day, st, hi, fresh, o = {}) {
    const metric = o.metric || 'status', vb = hi ? boxOf(hi) : FULL, k = vb[2] / FULL[2] * (hi ? 1.2 : 1);   // markers a little larger when zoomed in
    const nr = new Set(day.not_reported.map(keyOf));
    const pts = GEO.map(([name, lat, lon]) => ({ name, a: atollOf(name), x: PX(lon), y: PY(lat), s: st.get(keyOf(name)), nr: nr.has(keyOf(name)) }));
    const grat = hi ? '' : [2.5, 3, 3.5, 4].map(l => `<path class="wp-grat" d="M${FULL[0]} ${PY(l)}H${FULL[0] + FULL[2]}"/><text class="wp-gl" x="${FULL[0] + 5}" y="${PY(l) - 3}">${l}°N</text>`).join('') +
      [72.5, 73, 73.5, 74].map(l => `<path class="wp-grat" d="M${PX(l)} 0V650"/><text class="wp-gl" x="${PX(l) + 3}" y="11">${l}°E</text>`).join('') +
      // scale bar: 50 km is 0.4497° of latitude; north arrow
      `<g class="wp-scale" transform="translate(${FULL[0] + FULL[2] - 150} 628)"><path d="M0 0v6h121.4v-6M60.7 3v3"/><text x="0" y="-4">0</text><text x="121.4" y="-4" text-anchor="end">50 km</text><path class="n" d="M-22 6V-10l-4 6M-22 -10l4 6"/><text x="-22" y="-14" text-anchor="middle">N</text></g>`;
    const rims = Object.entries(SHAPES).map(([a, p]) => `<path class="wp-reef ${hi && (RIM[hi] || hi) === a ? 'on' : hi ? 'dim' : ''}" d="M${p.map(q => PX(q[0]).toFixed(1) + ' ' + PY(q[1]).toFixed(1)).join('L')}Z"/>`).join('') +
      `<circle class="wp-reef ${hi === 'AA' ? 'on' : hi ? 'dim' : ''}" cx="${PX(72.99)}" cy="${PY(4.263)}" r="9.5"/><circle class="wp-reef ${hi === 'AA' ? 'on' : hi ? 'dim' : ''}" cx="${PX(72.958)}" cy="${PY(4.437)}" r="6"/>`;
    const labels = hi ? '' : ORDER.map(a => {
      const p = pts.filter(q => q.a === a); if (!p.length) return '';
      const cy = p.reduce((t, q) => t + q.y, 0) / p.length, xs = p.map(q => q.x), x = LEFT[a] ? Math.min(...xs) - 26 : Math.max(...xs) + 30;
      const n = p.filter(q => q.s).length, bad = p.filter(q => q.s && q.s.sev).length;
      return `<g class="wp-alab" data-atoll="${a}" tabindex="0" role="button" aria-label="Zoom to ${ATOLLS[a]}" text-anchor="${LEFT[a] ? 'end' : 'start'}"><text class="c" x="${x.toFixed(1)}" y="${(cy - 2).toFixed(1)}">${a} <tspan class="nm">${ATOLLS[a]}</tspan></text><text class="sb ${bad ? 'bad' : ''}" x="${x.toFixed(1)}" y="${(cy + 12).toFixed(1)}">${n} reporting${bad ? ` · ${bad} need attention` : n ? ' · all normal' : ''}</text></g>`;
    }).join('');
    const rank = q => !q.s ? 0 : q.s.sev === 'crit' ? 3 : q.s.sev === 'warn' ? 2 : 1;
    const dots = pts.slice().sort((a, b) => rank(a) - rank(b)).map((q, n) => {
      const dim = hi && hi !== q.a ? 'dim' : '', tf = `translate(${q.x.toFixed(1)} ${q.y.toFixed(1)}) scale(${k.toFixed(3)})`;
      if (!q.s) return `<g class="wp-md ${q.nr ? 'nr' : 'none'} ${dim}" transform="${tf}"><title>${esc(q.name)}: ${q.nr ? 'no report for this day' : 'no water service reporting'}</title><circle r="${q.nr ? 5 : 2.2}"/>${hi === q.a ? `<text class="nm" y="15" text-anchor="middle">${esc(shortName(q.name))}</text>` : ''}</g>`;
      const i = q.s.i, d = q.s.days, full = pct(i.storage_m3, i.storage_capacity_m3), focus = o.focus === i.island;
      const sev = metric === 'days' ? (d == null ? 'ok' : d < 3 ? 'crit' : d < 5 ? 'warn' : 'ok') : metric === 'level' ? 'lvl' : (q.s.sev || 'ok');
      const inner = metric === 'days' ? (d != null ? (d === Infinity ? '∞' : d > 60 ? '60+' : d >= 10 ? Math.round(d) : d.toFixed(1)) : '') : metric === 'level' ? full.toFixed(0) : '';
      const label = focus || hi === q.a || (!hi && q.s.sev);
      return `<g class="wp-md ${sev} ${dim} ${focus ? 'focus' : ''}" data-go="${esc(i.island)}" transform="${tf}" style="--i:${n}" tabindex="0" role="button" aria-label="${esc(q.name)}">
        ${sev === 'crit' || focus ? `<circle class="pulse" r="9"/>` : ''}
        <circle class="trk" r="8.6"/><circle class="arc" r="8.6" pathLength="100" stroke-dasharray="${full.toFixed(0)} 100" transform="rotate(-90)"/>
        <circle class="dot" r="5.7"/>${inner !== '' ? `<text class="in" y="2.2" text-anchor="middle">${inner}</text>` : ''}
        ${label ? `<text class="nm" y="21" text-anchor="middle">${esc(shortName(q.name))}${d != null && d <= 60 && (q.s.sev || hi) ? ` · ${d.toFixed(1)} d` : ''}</text>${focus && q.s.label ? `<text class="why" y="31" text-anchor="middle">${esc(q.s.label)}</text>` : ''}` : ''}</g>`;
    }).join('');
    return `<svg class="wp-map ${fresh ? 'pop' : ''}" viewBox="${vb.join(' ')}" data-vb="${vb.join(' ')}" role="img" aria-label="Map of the seven atolls; each marker is an island: the ring shows how full its storage is and the colour its status">${grat}${rims}${labels}${dots}</svg>`;
  }
  const LEGEND = `<div class="wp-mlegend"><span style="--c:var(--green)">Normal</span><span style="--c:var(--amber)">Warning</span><span style="--c:var(--red)">Critical</span><span class="ring">No report</span><span class="tiny">No water service</span><span class="arcl">Ring = how full the storage is</span></div>`;
  const tipHtml = s => { const i = s.i, full = pct(i.storage_m3, i.storage_capacity_m3);
    return `<strong>${esc(i.island)}</strong><em class="${s.sev || 'ok'}">${s.sev === 'crit' ? 'Critical' : s.sev === 'warn' ? 'Warning' : 'Normal'}${s.label ? ' · ' + esc(s.label) : ''}</em>
      <dl><dt>Days of water left</dt><dd>${dtxt(s.days)}</dd><dt>Storage</dt><dd>${full.toFixed(0)}% · ${n0(i.storage_m3)} m³</dd><dt>Produced / used</dt><dd>${n0(i.production_m3)} / ${n0(i.distribution_m3)} m³</dd></dl><small>Click for details</small>`; };

  // the STELCO mark as in the Fleet Manager: three phase waves, yellow, red, blue
  const LOGO = (() => { const sine = ph => { let d = ''; for (let n = 0; n <= 64; n++) { const t = n / 64; d += (n ? 'L' : 'M') + (t * 64).toFixed(1) + ' ' + (32 - Math.sin(t * Math.PI * 2 * 1.2 + ph) * 16).toFixed(1); } return d; };
    return `<svg class="wp-logo" viewBox="0 0 64 64" aria-hidden="true"><path d="${sine(0)}" stroke="#f5b52e"/><path d="${sine(Math.PI * 2 / 3)}" stroke="#ff3a3f"/><path d="${sine(Math.PI * 4 / 3)}" stroke="#4f8cff"/></svg>`; })();
  // Days of water left: storage ÷ (average use − average production) over the last 7 reports, the same sum as the
  // Fleet Manager's low-storage alert. Taken from the feed's "supply" when it is there, else worked out from the days
  // in the feed. Infinity = producing as much as is used or more, so the storage is holding ("Steady").
  let SUP = new Map();
  function supplyOf(feed, i) {
    const s = i.supply;
    if (s && (s.days_left != null || s.holding)) return { days: s.holding ? Infinity : s.days_left, use: s.avg_use_m3, make: s.avg_production_m3 };
    const hist = (feed.days || []).filter(d => d.date <= i.date).slice(-7).map(d => d.islands.find(x => x.island === i.island)).filter(Boolean);
    const avg = a => a.length ? a.reduce((x, y) => x + y, 0) / a.length : null;
    const use = avg(hist.map(h => h.distribution_m3).filter(v => v > 0));
    const make = i.production_m3 > 0 ? avg(hist.map(h => h.production_m3).filter(v => v != null)) : 0;
    let days = null;
    if (use && i.storage_m3 != null) days = make > 0 ? (use > make ? i.storage_m3 / (use - make) : Infinity) : i.storage_m3 / use;
    return { days, use, make };
  }
  const daysOf = i => { const s = SUP.get(i.island); return s ? s.days : null; };
  const dtxt = d => d == null ? '–' : d === Infinity ? 'Steady' : d > 60 ? '60+' : d.toFixed(1);
  const dunit = d => d === Infinity ? 'storage holding' : 'days of water left';
  let PREV = new Map();                                  // island -> the day before, set by render() when the feed holds more than one day
  const delta = i => { const p = PREV.get(i.island); if (!p || p.storage_m3 == null || i.storage_m3 == null) return ''; const d = Math.round(i.storage_m3 - p.storage_m3);
    return `<span class="wp-delta ${d < 0 ? 'dn' : d > 0 ? 'up' : ''}">${d > 0 ? '+' : d < 0 ? '−' : '±'}${n0(Math.abs(d))} m³ since yesterday</span>`; };
  // a normal island as one compact row; islands with something to follow up keep the full card
  function mini(i, k) {
    const used = i.distribution_m3, days = daysOf(i), full = pct(i.storage_m3, i.storage_capacity_m3);
    return `<button class="wp-mini" data-go="${esc(i.island)}" style="--i:${k}" aria-label="${esc(i.island)}: open details">
      <span class="wp-mbar" title="${full.toFixed(0)}% full"><i data-w="${full.toFixed(0)}"></i></span>
      <span class="wp-mname"><strong>${esc(shortName(i.island))}</strong><small>${full.toFixed(0)}% full${delta(i) ? ' · ' + delta(i).replace(/<[^>]+>/g, '').replace(' since yesterday', '') : ''}</small></span>
      <span class="wp-mdays"><b>${dtxt(days)}</b><small>${days === Infinity ? '' : 'days'}</small></span>
      <span class="wp-mio"><small>Produced</small>${n0(i.production_m3)}<small>Used</small>${n0(used)}</span>
    </button>`;
  }

  function card(i, k) {
    const made = i.production_m3, used = i.distribution_m3;
    const days = daysOf(i);
    const full = pct(i.storage_m3, i.storage_capacity_m3);
    const lvl = days == null ? '' : days < 3 ? 'low' : days < 5 ? 'mid' : '';
    const sev = i.flags.some(f => f.severity === 'critical') || lvl === 'low' ? 'crit' : i.flags.length ? 'warn' : '';
    const run = i.plants.filter(p => p.operable !== false).length, all = i.plants.length;
    const f = i.flags.find(f => f.severity === 'critical') || i.flags[0];
    return `<article class="wp-card ${sev}" data-island="${esc(i.island)}" style="--i:${k}" tabindex="0" role="button" aria-label="${esc(i.island)}: open details">
      <div class="wp-card-h"><div class="wp-name"><strong>${esc(shortName(i.island))}</strong></div><span class="wp-status ${sev}">${sev === 'crit' ? 'Critical' : sev === 'warn' ? 'Warning' : 'Normal'}</span></div>
      <div class="wp-main">
        <div class="wp-tankbox">${tank(full, lvl === 'low', made > 0)}<div class="wp-tankcap"><b>${full.toFixed(0)}% full</b>${n0(i.storage_m3)} of ${n0(i.storage_capacity_m3)} m³${delta(i)}</div></div>
        <div class="wp-data">
          <div class="wp-days"><b class="${lvl}" ${days != null && days <= 60 ? `data-count="${days.toFixed(1)}" data-dec="1"` : ''}>${dtxt(days)}</b><span>${dunit(days)}</span></div>
          <div class="wp-pu"><span>Produced <b>${n0(made)}</b> m³</span><span class="${made != null && used != null && used > made ? 'neg' : ''}">Used <b>${n0(used)}</b> m³</span></div>
          ${all ? `<div class="wp-run ${run < all ? 'down' : ''}"><i class="wp-dot ${run < all ? 'down' : 'ok'}"></i>${run} of ${all} plants running</div>` : ''}
          <div class="wp-more">View details ›</div>
        </div>
      </div>
      ${sev ? `<div class="wp-flags"><div class="wp-flag ${sev === 'crit' ? 'critical' : ''}"><b>${esc(f && (f.severity === 'critical' || lvl !== 'low') ? (FLAG[f.flag] || f.flag) : 'Low storage')}</b></div></div>` : ''}
    </article>`;
  }

  function countUp(el) {
    const to = Number(el.dataset.count) || 0, dec = Number(el.dataset.dec) || 0;
    const show = v => el.textContent = dec ? v.toFixed(dec) : n0(v);
    if (still()) { show(to); return; }
    const t0 = performance.now(), dur = 1200;
    const step = t => { const p = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - p, 3); show(to * e); if (p < 1) requestAnimationFrame(step); };
    requestAnimationFrame(step);
  }

  // ----- island detail -----
  function chart(series, opt = {}) {           // series: [{ name, color, values:[..] }], one value per day (null = no report)
    const W = 520, H = 170, L = 38, R = 46, T = 10, B = 24, n = series[0].values.length;
    const all = series.flatMap(x => x.values).filter(v => v != null).concat(opt.cap || []);
    const max = Math.max(1, ...all) * 1.12, x = k => L + (W - L - R) * (n === 1 ? .5 : k / (n - 1)), y = v => T + (H - T - B) * (1 - v / max);
    const path = vals => { let d = '', pen = false; vals.forEach((v, k) => { if (v == null) { pen = false; return; } d += (pen ? 'L' : 'M') + x(k).toFixed(1) + ' ' + y(v).toFixed(1); pen = true; }); return d; };
    const ticks = [0, .5, 1].map(f => Math.round(max / 1.12 * f));
    const lastOf = vals => { for (let k = vals.length - 1; k >= 0; k--) if (vals[k] != null) return [k, vals[k]]; return null; };
    return `<svg class="wp-chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(opt.label || '')}">
      ${ticks.map(t => `<path class="grid" d="M${L} ${y(t).toFixed(1)}H${W - R}"/><text x="${L - 6}" y="${(y(t) + 4).toFixed(1)}" text-anchor="end">${n0(t)}</text>`).join('')}
      ${opt.cap ? `<path d="M${L} ${y(opt.cap).toFixed(1)}H${W - R}" stroke="var(--muted)" stroke-dasharray="4 4"/><text x="${W - R + 5}" y="${(y(opt.cap) + 4).toFixed(1)}">full</text>` : ''}
      ${opt.area ? `<path class="ar" d="${path(series[0].values)}L${x(lastOf(series[0].values)[0]).toFixed(1)} ${y(0)}L${x(series[0].values.findIndex(v => v != null)).toFixed(1)} ${y(0)}Z" fill="${series[0].color}" fill-opacity=".14"/>` : ''}
      ${series.map(sr => { const l = lastOf(sr.values); return `<path class="ln" pathLength="1" d="${path(sr.values)}" stroke="${sr.color}"/>${l ? `<circle class="ar" cx="${x(l[0]).toFixed(1)}" cy="${y(l[1]).toFixed(1)}" r="3.5" fill="${sr.color}"/><text class="ar" x="${(x(l[0]) + 7).toFixed(1)}" y="${(y(l[1]) + 4).toFixed(1)}" style="fill:var(--fg);font-weight:600">${n0(l[1])}</text>` : ''}`; }).join('')}
      <text x="${L}" y="${H - 6}">${esc(opt.from || '')}</text><text x="${W - R}" y="${H - 6}" text-anchor="end">${esc(opt.to || '')}</text>
    </svg>`;
  }
  function openDetail(el, feed, island) {
    close(el);
    const days = feed.days || [], day = days[days.length - 1], i = day.islands.find(x => x.island === island); if (!i) return;
    const made = i.production_m3, used = i.distribution_m3, sup = supplyOf(feed, i), left = sup.days;
    const full = pct(i.storage_m3, i.storage_capacity_m3), net = (made != null && used != null) ? made - used : null;
    const cap = i.plants.reduce((s, p) => s + (p.capacity_tpd || 0), 0);
    const hist = days.map(d => d.islands.find(x => x.island === island) || null), has = hist.filter(Boolean).length > 1;
    const sd = d => new Date(d + 'T00:00:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
    const fig = (label, val, unit, cls = '') => `<div class="${cls}"><span>${label}</span><b>${val} <i>${unit}</i></b></div>`;
    const wrap = document.createElement('div');
    wrap.className = 'wp-dwrap';
    wrap.innerHTML = `<div class="wp-back"></div>
      <aside class="wp-dlg" role="dialog" aria-modal="true" aria-label="${esc(island)} details">
        <div class="wp-dlg-h"><div><small>${esc(ATOLLS[atollOf(island)] || '')} · ${esc(fmtDay(day.date))}</small><h2>${esc(shortName(island))}</h2></div><button class="wp-x" aria-label="Close">×</button></div>
        <section class="wp-sec" style="--i:0"><h3>Storage</h3>
          <div class="wp-dtop">${tank(full, left != null && left < 3, made > 0)}
            <div class="wp-dfig">
              ${fig('Days of water left', dtxt(left), left === Infinity ? '' : 'days', left != null && left < 3 ? 'low' : '')}
              ${fig('Tank level', full.toFixed(0), '%')}
              ${fig('In storage', n0(i.storage_m3), 'm³')}
              ${fig('Tank size', n0(i.storage_capacity_m3), 'm³')}
            </div></div></section>
        <section class="wp-sec" style="--i:1"><h3>Today</h3>
          <div class="wp-dfig" style="grid-template-columns:repeat(3,minmax(0,1fr))">
            ${fig('Produced', n0(made), 'm³')}${fig('Used', n0(used), 'm³')}${fig('Balance', net == null ? '–' : (net < 0 ? '−' : '+') + n0(Math.abs(net)), 'm³', net == null ? '' : net < 0 ? 'neg' : 'pos')}
            ${fig('Plant capacity', n0(cap || null), 'TPD')}${fig('Capacity in use', cap && made != null ? Math.round(100 * made / cap) : '–', '%')}${fig('Electricity', i.electricity_kwh != null && made ? (i.electricity_kwh / made).toFixed(1) : '–', 'kWh per m³')}
          </div></section>
        ${i.flags.length ? `<section class="wp-sec" style="--i:2"><h3>Alerts</h3><div class="wp-flags" style="padding:0">${i.flags.map(f => `<div class="wp-flag ${f.severity === 'critical' ? 'critical' : ''}"><b>${esc(FLAG[f.flag] || f.flag)}:</b>${esc(f.text || '')}</div>`).join('')}</div></section>` : ''}
        ${i.plants.length ? `<section class="wp-sec" style="--i:3"><h3>RO plants · output against capacity</h3><div class="wp-plants" style="padding:0">${i.plants.map(p => `<div class="wp-prow ${p.operable === false ? 'down' : ''}"><span class="nm"><i class="wp-dot ${p.operable === true ? 'ok' : p.operable === false ? 'down' : ''}"></i>${esc(p.name)}</span><div class="wp-pbar"><i data-w="${pct(p.produced_m3, p.capacity_tpd).toFixed(0)}"></i></div><span class="v">${p.operable === false ? 'Down' : n0(p.produced_m3) + (p.capacity_tpd ? ` <i>/ ${n0(p.capacity_tpd)} m³</i>` : ' <i>m³</i>')}</span></div>`).join('')}</div></section>` : ''}
        <section class="wp-sec" style="--i:4"><h3>Produced and used · last ${days.length} days</h3>
          ${has ? `<div class="wp-legend"><span style="--c:var(--blue)">Produced (m³)</span><span style="--c:var(--green)">Used (m³)</span></div>${chart([{ color: 'var(--blue)', values: hist.map(h => h ? h.production_m3 : null) }, { color: 'var(--green)', values: hist.map(h => h ? h.distribution_m3 : null) }], { from: sd(days[0].date), to: sd(day.date), label: 'Produced and used per day' })}` : `<p class="wp-nohist">The trend appears once SRD keeps more than one day of data.</p>`}</section>
        ${has ? `<section class="wp-sec" style="--i:5"><h3>Water in storage · last ${days.length} days</h3>${chart([{ color: 'var(--blue)', values: hist.map(h => h ? h.storage_m3 : null) }], { area: true, cap: i.storage_capacity_m3, from: sd(days[0].date), to: sd(day.date), label: 'Water in storage per day' })}</section>` : ''}
      </aside>`;
    el.appendChild(wrap);
    document.documentElement.style.overflow = 'hidden';
    const done = () => close(el);
    wrap.querySelector('.wp-back').onclick = done; wrap.querySelector('.wp-x').onclick = done;
    el._wpKey = e => { if (e.key === 'Escape') done(); }; document.addEventListener('keydown', el._wpKey);
    wrap.querySelector('.wp-x').focus();
    const fill = () => wrap.querySelectorAll('[data-h],[data-w]').forEach(x => x.dataset.h != null ? x.style.setProperty('--lv', Number(x.dataset.h) / 100) : x.style.setProperty('--w', x.dataset.w + '%'));
    if (still()) { wrap.querySelectorAll('[data-h],[data-w]').forEach(x => x.style.transition = 'none'); fill(); } else setTimeout(fill, 260);
  }
  function close(el) {
    const w = el.querySelector('.wp-dwrap'); if (w) w.remove();
    document.documentElement.style.overflow = '';
    if (el._wpKey) { document.removeEventListener('keydown', el._wpKey); el._wpKey = null; }
  }

  function render(el, feed, opts = {}) {
    // one plant down is a warning; it is critical only when every plant on the island is down (owner, 3 Dec 2026)
    if (!feed._wpSev) { feed._wpSev = true; for (const d of feed.days || []) for (const i of d.islands) for (const f of i.flags) if (f.flag === 'plant_down')
      f.severity = i.plants.length && i.plants.every(p => p.operable === false) ? 'critical' : 'warn'; }
    const day = (feed.days && feed.days[feed.days.length - 1]) || { date: '', islands: [], not_reported: [] };
    const state = el._wp || (el._wp = { atoll: 'all', alerts: false, q: '', seen: null, view: 'cards', tv: false, tvI: 0, metric: 'status', tour: false, tourI: 0, attOpen: false });
    const fresh = state.seen !== day.date; state.seen = day.date;          // animate in on a new day, not on every filter click
    const list = day.islands.filter(i => (state.atoll === 'all' || atollOf(i.island) === state.atoll) && (!state.alerts || i.flags.length) && (!state.q || i.island.toLowerCase().includes(state.q)));
    const sum = k => day.islands.reduce((s, i) => s + (i[k] || 0), 0);
    const alerts = day.islands.filter(i => i.flags.length).length;
    const expected = opts.reportingIslands || (day.islands.length + day.not_reported.length);
    const atolls = ORDER.filter(a => day.islands.some(i => atollOf(i.island) === a));
    SUP = new Map(day.islands.map(i => [i.island, supplyOf(feed, i)]));
    const attn = day.islands.map(i => {
      const d = daysOf(i), crit = i.flags.some(f => f.severity === 'critical') || (d != null && d < 3);
      if (!i.flags.length && !(d != null && d < 3)) return null;
      const f = i.flags.find(f => f.severity === 'critical') || i.flags[0];
      return { i, days: d, sev: crit ? 'crit' : 'warn', label: f ? (FLAG[f.flag] || f.flag) : 'Low storage', text: f ? (f.text || '') : 'under 3 days of water in storage' };
    }).filter(Boolean).sort((a, b) => (a.sev === b.sev ? (a.days ?? 99) - (b.days ?? 99) : a.sev === 'crit' ? -1 : 1));
    let k = 0;
    const st = new Map(day.islands.map(i => { const a = attn.find(x => x.i === i); return [keyOf(i.island), { i, sev: a ? a.sev : '', days: daysOf(i), label: a ? a.label : '' }]; }));
    const tvAtoll = atolls.length ? atolls[state.tvI % atolls.length] : null;
    const prevDay = feed.days && feed.days.length > 1 ? feed.days[feed.days.length - 2] : null;
    PREV = new Map(prevDay ? prevDay.islands.map(i => [i.island, i]) : []);
    const sevOf = i => (st.get(keyOf(i.island)) || {}).sev;
    const grid = (a, isl) => {
      const all = day.islands.filter(i => atollOf(i.island) === a), stored = all.reduce((t, i) => t + (i.storage_m3 || 0), 0);
      const lowI = all.filter(i => Number.isFinite(daysOf(i))).sort((x, y) => daysOf(x) - daysOf(y))[0];
      const full = opts.fullCards ? isl : isl.filter(sevOf), small = opts.fullCards ? [] : isl.filter(i => !sevOf(i));
      return `<div class="wp-atoll"><h3>${a} · ${ATOLLS[a]}</h3><small>${all.length} island${all.length > 1 ? 's' : ''} · ${n0(stored)} m³ stored${lowI ? ` · lowest supply ${esc(shortName(lowI.island))}, ${daysOf(lowI).toFixed(1)} days` : ''}</small></div>
        ${full.length ? `<div class="wp-grid">${full.map(i => card(i, k++)).join('')}</div>` : ''}${small.length ? `<div class="wp-minis">${small.map(i => mini(i, k++)).join('')}</div>` : ''}`;
    };
    const lowest = day.islands.filter(i => Number.isFinite(daysOf(i))).sort((x, y) => daysOf(x) - daysOf(y))[0];
    const summary = day.islands.length ? `<b>${day.islands.length - attn.length} of ${day.islands.length}</b> reporting islands are normal.${lowest ? ` Lowest supply: <b>${esc(shortName(lowest.island))}</b>, ${daysOf(lowest).toFixed(1)} days.` : ''}${day.not_reported.length ? ` ${day.not_reported.length} ${day.not_reported.length > 1 ? 'have' : 'has'} not reported.` : ''}` : 'No reports for this day.';
    const worstFirst = (x, y) => opts.issuesFirst ? ((y.flags.length - x.flags.length) || ((daysOf(x) ?? 99) - (daysOf(y) ?? 99))) : shortName(x.island).localeCompare(shortName(y.island));   // A-Z unless options.issuesFirst

    el.classList.toggle('wp-anim', fresh);
    el.classList.toggle('wp-tv', state.tv);
    el.innerHTML = DEFS + `
      <header class="wp-hero">
        <div class="wp-hero-top">
          <div class="wp-headl">${LOGO}<div><div class="wp-eyebrow">South Central Regional STELCO · Water and Sewerage Unit</div><h1 class="wp-title">Island water · ${day.date ? esc(fmtDay(day.date)) : 'no data'}</h1><p class="wp-sum">${summary}</p></div></div>
          <div class="wp-day">
            <button class="wp-btn" data-k="-1" aria-label="Previous day">‹</button>
            <input type="date" value="${esc(day.date)}" aria-label="Day">
            <button class="wp-btn" data-k="1" aria-label="Next day">›</button>
            <button class="wp-btn wp-tvbtn" data-tv>${state.tv ? 'Exit TV mode' : 'TV mode'}</button>
          </div>
        </div>
        <section class="wp-kpis">
          <div class="wp-kpi"><span>Islands reported</span><b><i data-count="${day.islands.length}" style="font-style:normal">0</i> <small>of ${expected}</small></b></div>
          <div class="wp-kpi"><span>Water produced</span><b><i data-count="${sum('production_m3')}" style="font-style:normal">0</i> <small>m³</small></b></div>
          <div class="wp-kpi"><span>Water used</span><b><i data-count="${sum('distribution_m3')}" style="font-style:normal">0</i> <small>m³</small></b></div>
          <div class="wp-kpi"><span>Water in storage</span><b><i data-count="${sum('storage_m3')}" style="font-style:normal">0</i> <small>m³</small></b></div>
        </section>
      </header>
      <div class="wp-bar">
        <span class="wp-seg"><button data-view="cards" aria-pressed="${state.view === 'cards'}">Cards</button><button data-view="map" aria-pressed="${state.view === 'map'}">Map</button></span>
        <button class="wp-chip" data-atoll="all" aria-pressed="${state.atoll === 'all'}">All atolls</button>
        ${atolls.map(a => `<button class="wp-chip" data-atoll="${a}" aria-pressed="${state.atoll === a}">${a}</button>`).join('')}
        <button class="wp-chip" data-alerts aria-pressed="${state.alerts}">Alerts only</button>
        <input class="wp-search" type="search" placeholder="Find island" value="${esc(state.q)}" aria-label="Find island">
      </div>
      ${state.tv ? `<div class="wp-tvgrid">
          <div class="wp-mapbox">${mapSvg(day, st, tvAtoll, fresh)}<div class="wp-tip" hidden></div>${LEGEND}</div>
          <div class="wp-tvside">${tvAtoll ? grid(tvAtoll, day.islands.filter(i => atollOf(i.island) === tvAtoll).sort(worstFirst)) : ''}
            <div class="wp-tvdots">${atolls.map(a => `<i class="${a === tvAtoll ? 'on' : ''}"></i>`).join('')}</div></div>
        </div>`
      : state.view === 'map' ? `<div class="wp-mapwrap">
          <div class="wp-mapbox">
            <div class="wp-maph">
              <span class="wp-seg sm"><button data-metric="status" aria-pressed="${state.metric === 'status'}">Status</button><button data-metric="days" aria-pressed="${state.metric === 'days'}">Days left</button><button data-metric="level" aria-pressed="${state.metric === 'level'}">Tank level %</button></span>
              <span class="wp-mapbtns">${state.atoll !== 'all' ? `<button class="wp-chip" data-atoll="all">‹ All atolls</button>` : ''}${attn.length ? `<button class="wp-chip ${state.tour ? 'on' : ''}" data-tour>${state.tour ? '■ Stop tour' : '▶ Tour the alerts'}</button>` : ''}</span>
            </div>
            ${mapSvg(day, st, state.atoll === 'all' ? null : state.atoll, fresh, { metric: state.metric, focus: state.tour && attn.length ? attn[state.tourI % attn.length].i.island : null })}
            <div class="wp-tip" hidden></div>${LEGEND}</div>
          <aside class="wp-mapside">${state.atoll === 'all' ? `<h3>By atoll</h3>${atolls.map(a => { const n = day.islands.filter(i => atollOf(i.island) === a).length, bad = attn.filter(x => atollOf(x.i.island) === a).length;
              return `<button class="wp-arow2 ${bad ? 'bad' : ''}" data-atoll="${a}"><strong>${a} · ${ATOLLS[a]}</strong><span>${n} reporting</span><b>${bad ? bad + ' need attention' : 'All normal'}</b></button>`; }).join('')}
              <p>Select an atoll to zoom in, or a marker for the island's details.</p>`
            : `<h3>${state.atoll} · ${ATOLLS[state.atoll]}</h3>${day.islands.filter(i => atollOf(i.island) === state.atoll).sort(worstFirst).map(i => { const z = st.get(keyOf(i.island));
              return `<button class="wp-arow2 ${z.sev ? 'bad' : ''}" data-go="${esc(i.island)}"><strong>${esc(shortName(i.island))}</strong><span>${z.label || 'Normal'} · ${pct(i.storage_m3, i.storage_capacity_m3).toFixed(0)}% full</span><b class="${z.sev === 'warn' ? 'w' : ''}">${z.days != null ? dtxt(z.days) + (z.days === Infinity ? '' : ' days') : '–'}</b></button>`; }).join('')}
              <p>Select an island for its details.</p>`}</aside>
        </div>`
      : list.length ? ORDER.filter(a => list.some(i => atollOf(i.island) === a)).map(a => grid(a, list.filter(i => atollOf(i.island) === a).sort(worstFirst))).join('') : `<div class="wp-empty">No islands match.</div>`}
      <details class="wp-att" ${state.attOpen ? 'open' : ''}>
        <summary class="wp-att-h"><h2>${attn.length ? 'Follow-ups · ' + attn.length + ' island' + (attn.length > 1 ? 's' : '') : 'All reporting islands are normal'}</h2><span class="wp-att-more">${state.attOpen ? 'Hide' : 'Show'}</span>
          <div class="wp-tally"><span style="--c:var(--red)"><b>${attn.filter(x => x.sev === 'crit').length}</b> critical</span><span style="--c:var(--amber)"><b>${attn.filter(x => x.sev === 'warn').length}</b> warning</span><span style="--c:var(--green)"><b>${day.islands.length - attn.length}</b> normal</span><span style="--c:var(--muted)"><b>${day.not_reported.length}</b> no report</span></div></summary>
        ${attn.length ? attn.map((x, n) => `<button class="wp-arow ${x.sev}" style="--i:${n}" data-go="${esc(x.i.island)}"><i></i><strong>${esc(x.i.island)}</strong><span class="why"><b>${esc(x.label)}</b></span><span class="d ${x.days != null && x.days < 3 ? 'low' : ''}">${x.days != null ? dtxt(x.days) + (x.days === Infinity ? '' : ' <small>days left</small>') : ''}</span></button>`).join('') : `<div class="wp-allok">No leaks, low storage or plants down in today's reports.</div>`}
      </details>
      ${day.not_reported.length ? `<section class="wp-missing"><h3>No report for this day (${day.not_reported.length})</h3><p>${day.not_reported.map(esc).join(' · ')}</p></section>` : ''}
      <p class="wp-foot">From the islands' daily production reports in the STELCO South Central Fleet Manager. Days of water left = storage ÷ (average use − average production) over the last 7 reports; “Steady” means the plants make as much as is used. Red means under 3 days. Select an island for its plants, alerts and trend. Map: islands at their true latitude and longitude, drawn to scale; atoll rims from Natural Earth reef data, as on the SCRD Operations Board.</p>`;

    // fill the tanks and bars (from empty on a new day, straight to the value on a filter change)
    const fill = () => el.querySelectorAll('[data-h],[data-w]').forEach(x => x.dataset.h != null ? x.style.setProperty('--lv', Number(x.dataset.h) / 100) : x.style.setProperty('--w', x.dataset.w + '%'));
    if (fresh && !still()) requestAnimationFrame(() => requestAnimationFrame(fill)); else { el.querySelectorAll('[data-h],[data-w]').forEach(x => x.style.transition = 'none'); fill(); }
    el.querySelectorAll('[data-count]').forEach(x => fresh ? countUp(x) : (x.textContent = x.dataset.dec ? Number(x.dataset.count).toFixed(Number(x.dataset.dec)) : n0(Number(x.dataset.count))));

    el.querySelectorAll('[data-go]').forEach(b => b.onclick = () => openDetail(el, feed, b.dataset.go));
    el.querySelectorAll('.wp-card').forEach(c => { c.onclick = () => openDetail(el, feed, c.dataset.island); c.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openDetail(el, feed, c.dataset.island); } }; });
    const again = () => render(el, feed, opts);
    const dt = el.querySelector('details.wp-att'); if (dt) dt.ontoggle = () => { state.attOpen = dt.open; const m = dt.querySelector('.wp-att-more'); if (m) m.textContent = dt.open ? 'Hide' : 'Show'; };
    el.querySelectorAll('.wp-md[data-go]').forEach(g => g.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openDetail(el, feed, g.dataset.go); } });
    el.querySelectorAll('[data-view]').forEach(b => b.onclick = () => { state.view = b.dataset.view; if (state.view !== 'map') stopTour(); again(); });
    el.querySelectorAll('.wp-alab').forEach(g => g.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); g.dispatchEvent(new MouseEvent('click', { bubbles: true })); } });
    el.querySelectorAll('[data-metric]').forEach(b => b.onclick = () => { state.metric = b.dataset.metric; again(); });
    const stopTour = () => { state.tour = false; clearInterval(el._wpTour); el._wpTour = null; };
    const tb = el.querySelector('[data-tour]');
    if (tb) tb.onclick = () => {
      if (state.tour) { stopTour(); state.atoll = 'all'; return again(); }
      state.tour = true; state.tourI = 0; state.atoll = atollOf(attn[0].i.island);
      el._wpTour = setInterval(() => { if (el.querySelector('.wp-dwrap')) return; const cur = el._wp, list = el._wpAttn || []; if (!list.length) return; cur.tourI = (cur.tourI + 1) % list.length; cur.atoll = atollOf(list[cur.tourI]); render(el, feed, opts); }, opts.tourSeconds ? opts.tourSeconds * 1000 : 4500);
      again();
    };
    el._wpAttn = attn.map(x => x.i.island);
    // the map glides from its last view to the new one
    const svg = el.querySelector('.wp-map');
    if (svg) {
      const to = svg.dataset.vb.split(' ').map(Number), from = el._wpVB || to; el._wpVB = to;
      if (from.join() !== to.join() && !still()) {
        const t0 = performance.now(), dur = 750; svg.setAttribute('viewBox', from.join(' '));
        const step = t => { if (!svg.isConnected) return; const p = Math.min(1, (t - t0) / dur), e = p < .5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
          svg.setAttribute('viewBox', from.map((v, n) => (v + (to[n] - v) * e).toFixed(1)).join(' ')); if (p < 1) requestAnimationFrame(step); };
        requestAnimationFrame(step);
      }
      const tip = el.querySelector('.wp-tip'), box = tip.parentElement;
      svg.querySelectorAll('.wp-md[data-go]').forEach(g => {
        const show = () => { const z = st.get(keyOf(g.dataset.go)); if (!z) return; tip.innerHTML = tipHtml(z); tip.hidden = false;
          const r = g.querySelector('.dot').getBoundingClientRect(), b = box.getBoundingClientRect(); let x = r.left - b.left + r.width / 2, y = r.top - b.top;
          tip.style.left = Math.max(110, Math.min(b.width - 110, x)) + 'px'; tip.style.top = (y < 150 ? y + r.height + 12 : y - 10) + 'px'; tip.classList.toggle('below', y < 150); };
        g.onpointerenter = show; g.onfocus = show; g.onpointerleave = g.onblur = () => { tip.hidden = true; };
      });
    }
    const tvOff = () => { state.tv = false; clearInterval(el._wpTv); el._wpTv = null; document.removeEventListener('keydown', el._wpTvKey); if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); again(); };
    el.querySelector('[data-tv]').onclick = () => {
      if (state.tv) return tvOff();
      state.tv = true; state.tvI = 0;
      if (el.requestFullscreen) el.requestFullscreen().catch(() => {});          // refused in some embeds: the page still fills the window
      el._wpTv = setInterval(() => { if (!el.querySelector('.wp-dwrap')) { state.tvI++; render(el, feed, opts); } }, opts.tvSeconds ? opts.tvSeconds * 1000 : 10000);
      el._wpTvKey = e => { if (e.key === 'Escape' && !el.querySelector('.wp-dwrap')) tvOff(); }; document.addEventListener('keydown', el._wpTvKey);
      again();
    };
    el.querySelectorAll('[data-atoll]').forEach(b => b.onclick = () => { if (state.tour) stopTour(); state.atoll = b.dataset.atoll; again(); });
    el.querySelector('[data-alerts]').onclick = () => { state.alerts = !state.alerts; again(); };
    const q = el.querySelector('.wp-search');
    q.oninput = () => { state.q = q.value.trim().toLowerCase(); again(); const n = el.querySelector('.wp-search'); n.focus(); n.setSelectionRange(n.value.length, n.value.length); };
    const go = d => opts.onDay ? opts.onDay(d) : null;
    el.querySelectorAll('[data-k]').forEach(b => b.onclick = () => go(shift(day.date, Number(b.dataset.k))));
    el.querySelector('input[type=date]').onchange = e => go(e.target.value);
  }
  return { render };
})();
window.WaterPanel = WaterPanel;
