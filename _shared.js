/* ==========================================================================
   Cannon Fight Lab — shared JS
   Loaded by every page. Provides:
     - window.cflSupabase  → Supabase client
     - window.cfl          → helpers namespace
   ========================================================================== */

(function () {
  // --------- Supabase client ---------
  const SUPABASE_URL = 'https://uftancejftcryfvbggll.supabase.co';
  const SUPABASE_KEY = 'sb_publishable_boJGOA1CFN-SF14HHFGUAw_YEEm0DU8';
  // The default Supabase JS client uses a lock mechanism around auth state
  // that can get stuck in some browsers, causing all subsequent DB queries
  // to hang on a pending Promise. We pass an explicit auth config that uses
  // a no-op lock to avoid the bug. See:
  // https://github.com/supabase/auth-js/issues/762
  window.cflSupabase = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY, {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
      storage: window.localStorage,
      storageKey: 'cfl-auth',
      // No-op lock: we don't have multi-tab use cases that need synchronization
      // and the default lock has a hang bug. Replace with a passthrough.
      lock: async (name, acquireTimeout, fn) => fn()
    }
  });

  // --------- Helpers ---------
  const cfl = {};

  // --------- Model registry (July 2026 three-product restructure) ---------
  // The models the public site shows. All six are live. Caveats: v1/v2 don't
  // beat the closing favorite, and v5 was trained with the market line — its
  // accuracy is partly the market's own and it can't produce a pick before a
  // line exists. Each model's tagline states its limit. Story: edges.html.
  //
  // trainEnd is duplicated here (not just in model_versions) on purpose: it
  // is the client-side floor below which a model's graded stats must never be
  // displayed, even if the DB row's test_start_date is wrong. That exact bug
  // is how v6 publicly claimed a 2021-2026 "never seen" record that included
  // four years of its own training data.
  cfl.MODELS = {
    v6: {
      slot: 'roi',
      name: 'Value — beats the opener',
      tagline: 'Hunts fights where the opening line is wrong. Every pick locked at first write, never re-priced.',
      trainEnd: '2024-12-31',
      money: true,
    },
    v3: {
      slot: 'accuracy',
      name: 'Fight IQ — tape only',
      tagline: 'Predicts winners from fighter data alone. Never sees a betting line, so its number is fully independent of the market.',
      trainEnd: '2022-12-31',
      money: false,
    },
    v5: {
      slot: 'accuracy',
      name: 'Accuracy v5 — market + tape',
      tagline: 'XGBoost on 44 features including the Vegas line. Its 70% is tied to the market, so it reads best as a benchmark, not a live pre-line pick.',
      trainEnd: '2023-12-31',
      money: false,
    },
    v4: {
      slot: 'accuracy',
      name: 'Stacker — models on models',
      tagline: 'Blends v1/v2/v3 into one number, plus the opener. Sharper on a smaller, higher-conviction pick set.',
      trainEnd: '2024-12-31',
      money: false,
    },
    v2: {
      slot: 'accuracy',
      name: 'Elo — opponent quality',
      tagline: "Baseline tape stats plus a fighter Elo, so beating a contender counts more than beating a debutant.",
      trainEnd: '2022-12-31',
      money: false,
    },
    v1: {
      slot: 'accuracy',
      name: 'Baseline — tape only',
      tagline: 'The reference model: rolling fighter stats, no opponent-quality signal. Shows what every later feature actually buys.',
      trainEnd: '2022-12-31',
      money: false,
    },
  };
  cfl.PUBLIC_MODELS = ['v6', 'v3', 'v5', 'v4', 'v2', 'v1'];

  cfl.modelName = function (id, dbName) {
    return (cfl.MODELS[id] && cfl.MODELS[id].name) || dbName || id;
  };

  // One plain-English definition per model, reused by every picker and the
  // "How each model works" panel. 'engine' and 'consensus' aren't in
  // cfl.MODELS, so they're handled explicitly. Single source of truth — edit
  // the tagline in cfl.MODELS / cfl.ENGINE and it updates everywhere.
  cfl.modelDef = function (id) {
    if (id === 'engine') return cfl.ENGINE.accuracy.tagline;
    if (id === 'consensus') return 'The average call across every model shown — a fight only counts when the models agree. A useful gut-check, but only as sound as the models feeding it.';
    return (cfl.MODELS[id] && cfl.MODELS[id].tagline) || '';
  };

  // --------- Engine (July 2026 "one engine" rebuild) ---------
  // The engine is one brain with two product faces. It publishes to the
  // model_picks / model_edges tables (read via the graded views below), NOT
  // model_predictions — so it deliberately lives outside cfl.MODELS, whose
  // keys are model_version values queried against model_predictions.
  // engine_v1/engine_v2/… rows are one model family: never filter by
  // model_version (the string is provenance, shown as-is). Simulated-vs-live
  // maps to the source column ('backtest' / 'live'). Every backtest row is
  // out-of-sample by construction (walk-forward; the uncalibrated fold 0 is
  // excluded at publish), so no trainEnd window clamp applies here.
  cfl.ENGINE = {
    family: 'engine',
    accuracy: {
      name: 'Fight IQ — tape only',
      tagline: 'One calibrated winner probability per fight, built from fighter history, fight stats, and physical attributes. Never sees a betting line.',
    },
    roi: {
      name: 'Value — where the price is wrong',
      tagline: 'Flags fights where the model disagrees with the vig-free market price, with a disciplined stake attached. Live picks are locked at first write, never re-priced.',
    },
    tiers: { Lock: 0.65, Pick: 0.57 }, // mirrors cfl_engine/faces.py tier_of
  };

  // Graded-view loaders. Both views join fights server-side: hit/won are NULL
  // while the fight is unresolved (render as pending, never as a loss). Pass a
  // modifier to filter, e.g. cfl.fetchEnginePicks(q => q.eq('source', 'live')).
  cfl.fetchEnginePicks = function (mod) {
    const sb = window.cflSupabase;
    return cfl.fetchAll(() => {
      const q = sb.from('v_model_picks_graded').select('*')
        .order('event_date', { ascending: true }).order('id', { ascending: true });
      return mod ? mod(q) : q;
    });
  };
  cfl.fetchEngineEdges = function (mod) {
    const sb = window.cflSupabase;
    return cfl.fetchAll(() => {
      const q = sb.from('v_model_edges_graded').select('*')
        .order('event_date', { ascending: true }).order('id', { ascending: true });
      return mod ? mod(q) : q;
    });
  };

  // Honest out-of-sample floor for a model's graded stats: the later of the
  // DB's test_start_date and the day after the model's training cutoff.
  cfl.modelWindowStart = function (id, testStartDate) {
    const m = cfl.MODELS[id];
    let floor = testStartDate || null;
    if (m && m.trainEnd) {
      const d = new Date(m.trainEnd + 'T00:00:00Z');
      d.setUTCDate(d.getUTCDate() + 1);
      const afterTrain = d.toISOString().slice(0, 10);
      if (!floor || afterTrain > floor) floor = afterTrain;
    }
    return floor;
  };

  cfl.initials = function (name) {
    if (!name) return '?';
    return name.split(/\s+/).filter(Boolean).map(w => w[0]).join('').slice(0, 2).toUpperCase();
  };

  // ---- Country of origin -------------------------------------------------
  // Flags are drawn as CSS gradients rather than images or emoji. Flag emoji
  // have no glyphs on Windows (they render as the bare letters "US", "BR"),
  // and an image set would be ~26 extra requests on a full card. A gradient is
  // one string, scales to any size, and at low opacity reads as the flag's
  // colours — which is all a background tint has to do.
  //
  // Each entry is [orientation, ...colours]: 'v' vertical bands, 'h'
  // horizontal bands, 'd' diagonal (used for flags whose real design is a
  // cross, canton, or emblem that bands cannot approximate).
  const FLAG_COLORS = {
    US: ['h', '#b22234', '#ffffff', '#3c3b6e'],
    BR: ['d', '#009b3a', '#ffdf00', '#002776'],
    MX: ['v', '#006847', '#ffffff', '#ce1126'],
    CA: ['v', '#d80621', '#ffffff', '#d80621'],
    RU: ['h', '#ffffff', '#0039a6', '#d52b1e'],
    GB: ['d', '#012169', '#ffffff', '#c8102e'],
    IE: ['v', '#169b62', '#ffffff', '#ff883e'],
    AU: ['d', '#012169', '#ffffff', '#e4002b'],
    NZ: ['d', '#012169', '#ffffff', '#c8102e'],
    CN: ['d', '#de2910', '#ffde00', '#de2910'],
    JP: ['d', '#ffffff', '#bc002d', '#ffffff'],
    KR: ['d', '#ffffff', '#cd2e3a', '#0047a0'],
    KP: ['h', '#024fa2', '#ffffff', '#ed1c27'],
    FR: ['v', '#002395', '#ffffff', '#ed2939'],
    DE: ['h', '#000000', '#dd0000', '#ffce00'],
    ES: ['h', '#aa151b', '#f1bf00', '#aa151b'],
    IT: ['v', '#008c45', '#f4f5f0', '#cd212a'],
    NL: ['h', '#ae1c28', '#ffffff', '#21468b'],
    BE: ['v', '#000000', '#fdda24', '#ef3340'],
    SE: ['d', '#006aa7', '#fecc00', '#006aa7'],
    NO: ['d', '#ba0c2f', '#ffffff', '#00205b'],
    DK: ['d', '#c60c30', '#ffffff', '#c60c30'],
    FI: ['d', '#ffffff', '#002f6c', '#ffffff'],
    IS: ['d', '#02529c', '#ffffff', '#dc1e35'],
    PL: ['h', '#ffffff', '#dc143c', '#dc143c'],
    CZ: ['d', '#11457e', '#ffffff', '#d7141a'],
    SK: ['h', '#ffffff', '#0b4ea2', '#ee1c25'],
    AT: ['h', '#ed2939', '#ffffff', '#ed2939'],
    CH: ['d', '#d52b1e', '#ffffff', '#d52b1e'],
    PT: ['v', '#046a38', '#046a38', '#da291c'],
    GR: ['h', '#0d5eaf', '#ffffff', '#0d5eaf'],
    HR: ['h', '#ff0000', '#ffffff', '#171796'],
    RS: ['h', '#c6363c', '#0c4076', '#ffffff'],
    BA: ['d', '#002395', '#fecb00', '#002395'],
    SI: ['h', '#ffffff', '#005da4', '#ed1c24'],
    HU: ['h', '#ce2939', '#ffffff', '#477050'],
    RO: ['v', '#002b7f', '#fcd116', '#ce1126'],
    BG: ['h', '#ffffff', '#00966e', '#d62612'],
    UA: ['h', '#0057b7', '#0057b7', '#ffd700'],
    BY: ['h', '#c8313e', '#ffffff', '#4aa657'],
    MD: ['v', '#0046ae', '#ffd200', '#cc092f'],
    LT: ['h', '#fdb913', '#006a44', '#c1272d'],
    LV: ['h', '#9e3039', '#ffffff', '#9e3039'],
    EE: ['h', '#0072ce', '#000000', '#ffffff'],
    GE: ['d', '#ffffff', '#ff0000', '#ffffff'],
    AM: ['h', '#d90012', '#0033a0', '#f2a800'],
    AZ: ['h', '#0092bc', '#ed2939', '#3f9c35'],
    KZ: ['d', '#00afca', '#fec50c', '#00afca'],
    UZ: ['h', '#0099b5', '#ffffff', '#1eb53a'],
    KG: ['d', '#e8112d', '#ffef00', '#e8112d'],
    TJ: ['h', '#cc0000', '#ffffff', '#006600'],
    TM: ['v', '#28ae66', '#ffffff', '#28ae66'],
    TR: ['d', '#e30a17', '#ffffff', '#e30a17'],
    IR: ['h', '#239f40', '#ffffff', '#da0000'],
    IQ: ['h', '#ce1126', '#ffffff', '#000000'],
    IL: ['h', '#ffffff', '#0038b8', '#ffffff'],
    LB: ['h', '#ed1c24', '#ffffff', '#00a651'],
    JO: ['h', '#000000', '#ffffff', '#007a3d'],
    SY: ['h', '#ce1126', '#ffffff', '#000000'],
    SA: ['d', '#006c35', '#ffffff', '#006c35'],
    AE: ['h', '#00732f', '#ffffff', '#000000'],
    BH: ['v', '#ffffff', '#ce1126', '#ce1126'],
    KW: ['h', '#007a3d', '#ffffff', '#ce1126'],
    QA: ['v', '#ffffff', '#8a1538', '#8a1538'],
    OM: ['h', '#ffffff', '#db161b', '#008000'],
    AF: ['v', '#000000', '#d32011', '#007a36'],
    PK: ['v', '#ffffff', '#01411c', '#01411c'],
    IN: ['h', '#ff9933', '#ffffff', '#138808'],
    NP: ['d', '#dc143c', '#ffffff', '#003893'],
    BD: ['d', '#006a4e', '#f42a41', '#006a4e'],
    LK: ['d', '#ffbe29', '#8d153a', '#00534e'],
    TH: ['h', '#a51931', '#f4f5f8', '#2d2a4a'],
    VN: ['d', '#da251d', '#ffff00', '#da251d'],
    PH: ['d', '#0038a8', '#ffffff', '#ce1126'],
    ID: ['h', '#ce1126', '#ce1126', '#ffffff'],
    MY: ['h', '#010066', '#ffffff', '#cc0001'],
    SG: ['h', '#ed2939', '#ffffff', '#ffffff'],
    MM: ['h', '#fecb00', '#34b233', '#ea2839'],
    KH: ['h', '#032ea1', '#e00025', '#032ea1'],
    LA: ['h', '#ce1126', '#002868', '#ce1126'],
    MN: ['v', '#c4272f', '#015197', '#c4272f'],
    AR: ['h', '#74acdf', '#ffffff', '#74acdf'],
    CL: ['d', '#0039a6', '#ffffff', '#d52b1e'],
    PE: ['v', '#d91023', '#ffffff', '#d91023'],
    CO: ['h', '#fcd116', '#003893', '#ce1126'],
    VE: ['h', '#ffcc00', '#00247d', '#cf142b'],
    EC: ['h', '#ffdd00', '#034ea2', '#ed1c24'],
    BO: ['h', '#d52b1e', '#f9e300', '#007a33'],
    UY: ['d', '#0038a8', '#ffffff', '#0038a8'],
    PY: ['h', '#d52b1e', '#ffffff', '#0038a8'],
    PA: ['d', '#005293', '#ffffff', '#d21034'],
    CR: ['h', '#002b7f', '#ffffff', '#ce1126'],
    GT: ['v', '#4997d0', '#ffffff', '#4997d0'],
    HN: ['h', '#0073cf', '#ffffff', '#0073cf'],
    NI: ['h', '#0067c6', '#ffffff', '#0067c6'],
    SV: ['h', '#0f47af', '#ffffff', '#0f47af'],
    CU: ['d', '#002a8f', '#ffffff', '#cf142b'],
    DO: ['d', '#002d62', '#ffffff', '#ce1126'],
    PR: ['d', '#ed0000', '#ffffff', '#0050f0'],
    JM: ['d', '#009b3a', '#fed100', '#000000'],
    TT: ['d', '#da1a35', '#ffffff', '#000000'],
    HT: ['h', '#00209f', '#00209f', '#d21034'],
    BS: ['h', '#00abc9', '#ffc72c', '#000000'],
    SR: ['h', '#377e3f', '#ffffff', '#b40a2d'],
    GY: ['d', '#009e49', '#fcd116', '#ce1126'],
    BZ: ['h', '#003f87', '#ce1126', '#003f87'],
    NG: ['v', '#008751', '#ffffff', '#008751'],
    GH: ['h', '#ce1126', '#fcd116', '#006b3f'],
    CM: ['v', '#007a5e', '#ce1126', '#fcd116'],
    ZA: ['d', '#007749', '#ffb612', '#de3831'],
    KE: ['h', '#000000', '#bb0000', '#006600'],
    MA: ['d', '#c1272d', '#006233', '#c1272d'],
    DZ: ['v', '#006233', '#ffffff', '#d21034'],
    TN: ['d', '#e70013', '#ffffff', '#e70013'],
    EG: ['h', '#ce1126', '#ffffff', '#000000'],
    SN: ['v', '#00853f', '#fdef42', '#e31b23'],
    AO: ['h', '#ce1126', '#000000', '#ce1126'],
    CG: ['d', '#009543', '#fbde4a', '#dc241f'],
    CD: ['d', '#007fff', '#f7d618', '#ce1021'],
    CI: ['v', '#f77f00', '#ffffff', '#009e60'],
    ML: ['v', '#14b53a', '#fcd116', '#ce1126'],
    SD: ['h', '#d21034', '#ffffff', '#000000'],
    ET: ['h', '#009a49', '#fedd00', '#da121a'],
    TZ: ['d', '#1eb53a', '#000000', '#00a3dd'],
    UG: ['h', '#000000', '#fcdc04', '#d90000'],
    ZW: ['h', '#319208', '#ffd200', '#de2010'],
    MZ: ['h', '#007168', '#ffffff', '#d21034'],
    GU: ['d', '#0071bc', '#ffffff', '#0071bc'],
    WS: ['d', '#ce1126', '#002b7f', '#ce1126'],
    AS: ['d', '#002b7f', '#ffffff', '#c8102e'],
    FJ: ['d', '#68bfe5', '#ffffff', '#68bfe5'],
    TO: ['d', '#c10000', '#ffffff', '#c10000'],
    PG: ['d', '#000000', '#ce1126', '#fcd116'],
    CV: ['h', '#003893', '#ffffff', '#cf2027'],
  };

  const FLAG_ANGLE = { v: '90deg', h: '180deg', d: '125deg' };

  // A CSS gradient approximating a country's flag, for use as a background
  // tint. Returns null for unknown or missing codes so callers fall back to a
  // plain surface rather than an arbitrary colour.
  cfl.flagTint = function (code) {
    const spec = FLAG_COLORS[String(code || '').toUpperCase()];
    if (!spec) return null;
    const colors = spec.slice(1);
    const angle = FLAG_ANGLE[spec[0]] || '180deg';
    const step = 100 / colors.length;
    const stops = colors.map((c, i) => c + ' ' + (i * step) + '% ' + ((i + 1) * step) + '%');
    return 'linear-gradient(' + angle + ', ' + stops.join(', ') + ')';
  };

  cfl.hasFlag = function (code) {
    return !!FLAG_COLORS[String(code || '').toUpperCase()];
  };

  // Markup helpers so every page renders the flag the same way.
  //
  // Background wash — pair the class with the style on the same element:
  //   `<a class="side${cfl.flagClass(f.country_code)}"${cfl.flagStyle(f)}>`
  // Both return '' for an unknown country, so the element falls back to a
  // plain surface instead of an arbitrary colour.
  cfl.flagClass = function (code) {
    return cfl.hasFlag(code) ? ' cfl-flagged' : '';
  };

  cfl.flagStyle = function (fighter) {
    const f = fighter || {};
    const tint = cfl.flagTint(f.country_code);
    if (!tint) return '';
    // The real flag, not the stripes: a gradient of the US colours read as a
    // generic red-white-and-blue band, with no stars and no canton. The image
    // is layered over the gradient, so a CDN miss still leaves the colours.
    // The code is the two letters hasFlag() just matched in our own table,
    // and the gradient comes from that table too — never from user input.
    const code = String(f.country_code).trim().toLowerCase();
    const flag = 'url(https://flagcdn.com/w320/' + code + '.png) left center / cover no-repeat, ' + tint;
    const title = f.country ? ' title="' + cfl.escapeHtml(f.country) + '"' : '';
    return ' style="--flag:' + flag + '"' + title;
  };

  // Legible version: the real flag next to the country name, for pages where
  // where a fighter is from is information rather than texture.
  //
  // This used to draw cfl.flagTint()'s gradient of stripes, which is fine as a
  // background wash but wrong as a flag — the US came out looking Dutch, and
  // every flag carrying a symbol (the maple leaf, the Brazilian globe, the
  // Union Jack) was simply not that flag. The image is the flag.
  //
  // A missing or malformed country_code would 404 on the CDN and paint a
  // broken-image icon, so those render the country name on its own. As of
  // August 2026 that is 903 of 4,529 fighters — none of which reach here,
  // because every one of them has a null `country` too.
  cfl.flagChip = function (fighter) {
    const f = fighter || {};
    if (!f.country) return '';
    const name = cfl.escapeHtml(f.country);
    const code = String(f.country_code || '').trim();
    if (!/^[A-Za-z]{2}$/.test(code)) return '<span class="cfl-flag">' + name + '</span>';
    return '<span class="cfl-flag"><img src="https://flagcdn.com/w40/' + code.toLowerCase() + '.png"'
      + ' width="20" height="14" loading="lazy" alt="">' + name + '</span>';
  };

  // Put an upcoming card's fights into true card order and drop dead bookings.
  //
  // The fights table has two decay modes this compensates for:
  //  - upserts key on ufc_fight_id, so a booking that drops off the UFCStats
  //    event page stops being updated and can keep a stale is_main_event=true
  //    forever (two "main events", the older row id winning the sort);
  //  - opponent changes create a NEW ufc_fight_id, and nothing pruned the old
  //    row, so the same fighter can appear in two fights on one card.
  //
  // Strategy, in order of trust:
  //  1. rows the scraper marked is_active=false are dropped (column may not
  //     exist yet — absent reads as undefined, which passes);
  //  2. a fighter booked in two fights keeps only the newest row (higher id);
  //  3. the real main event is resolved from the event name ("...: X vs. Y"),
  //     which is authoritative in a way the flag isn't; ties on the flag keep
  //     the newest claimant. The winning row's is_main_event is corrected in
  //     place so page labels agree with the sort;
  //  4. sort by bout_order when the scraper has written it, else main event
  //     first then insert id (id order matches page order within one scrape).
  cfl.orderCard = function (fights, eventName) {
    if (!Array.isArray(fights) || fights.length === 0) return fights || [];
    let rows = fights.filter(f => f.is_active !== false);

    const newestByFighter = new Map();
    rows.forEach(f => {
      [f.fighter_a_id, f.fighter_b_id].forEach(id => {
        if (id == null) return;
        const prev = newestByFighter.get(id);
        if (!prev || f.id > prev.id) newestByFighter.set(id, f);
      });
    });
    rows = rows.filter(f =>
      (f.fighter_a_id == null || newestByFighter.get(f.fighter_a_id) === f) &&
      (f.fighter_b_id == null || newestByFighter.get(f.fighter_b_id) === f));

    let mainRow = null;
    const m = (eventName || '').match(/:\s*(.+?)\s+vs\.?\s+(.+)$/i);
    if (m) {
      const n1 = m[1].trim().toLowerCase();
      const n2 = m[2].trim().toLowerCase();
      mainRow = rows.find(f => {
        const names = ((f.fighter_a_name || '') + '|' + (f.fighter_b_name || '')).toLowerCase();
        return names.includes(n1) && names.includes(n2);
      }) || null;
    }
    if (!mainRow) {
      const claims = rows.filter(f => f.is_main_event);
      if (claims.length) mainRow = claims.reduce((a, b) => (b.id > a.id ? b : a));
    }
    rows.forEach(f => { f.is_main_event = (f === mainRow); });

    const hasOrder = rows.some(f => f.bout_order != null);
    rows.sort((a, b) => {
      if (hasOrder && a.bout_order != null && b.bout_order != null) return a.bout_order - b.bout_order;
      if (a.is_main_event !== b.is_main_event) return a.is_main_event ? -1 : 1;
      return a.id - b.id;
    });
    return rows;
  };

  cfl.escapeHtml = function (s) {
    if (s == null) return '';
    return String(s).replace(/[&<>"']/g, c => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[c]));
  };

  cfl.formatRecord = function (w, l, d) {
    if (w == null && l == null && d == null) return '—';
    return `${w ?? 0}-${l ?? 0}-${d ?? 0}`;
  };

  cfl.formatHeight = function (inches) {
    if (inches == null) return '—';
    const ft = Math.floor(inches / 12);
    const inch = Math.round(inches % 12);
    return `${ft}'${inch}"`;
  };

  cfl.formatReach = function (inches) {
    if (inches == null) return '—';
    return `${inches}"`;
  };

  cfl.formatDate = function (isoDate) {
    if (!isoDate) return '—';
    const d = new Date(isoDate + 'T00:00:00');
    return d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' });
  };

  cfl.formatDateShort = function (isoDate) {
    if (!isoDate) return '—';
    const d = new Date(isoDate + 'T00:00:00');
    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  };

  cfl.daysUntil = function (isoDate) {
    if (!isoDate) return null;
    const target = new Date(isoDate + 'T00:00:00');
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return Math.round((target - today) / (1000 * 60 * 60 * 24));
  };

  // --------- Current-event window ---------
  // How long a card stays on the home page / Card Lab after its own date ends,
  // before we roll over to the next upcoming event. Local time, not UTC.
  // 6h keeps a Saturday-night card up through Sunday sunrise, then rolls.
  cfl.ROLLOVER_HOURS = 6;

  // Returns { fromStr, todayStr } — the inclusive event_date range that counts
  // as "happening now". Single source of truth: index.html and card-lab.html
  // both select the current event with this window.
  cfl.eventWindow = function (nowOverride) {
    const now = nowOverride || new Date();
    const from = new Date(now.getTime() - cfl.ROLLOVER_HOURS * 3600000);
    return { fromStr: localDateStr(from), todayStr: localDateStr(now) };
  };

  function localDateStr(d) {
    const p = n => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
  }

  // --------- Active fighter cutoff ---------
  cfl.activeCutoff = (function () {
    const d = new Date();
    d.setMonth(d.getMonth() - 24);
    return d.toISOString().slice(0, 10);
  })();

  // --------- URL helpers ---------
  cfl.fighterUrl = function (id) { return `fighter.html?id=${id}`; };
  cfl.eventUrl = function (id) { return `event.html?id=${id}`; };

  cfl.getQueryParam = function (key) {
    return new URLSearchParams(window.location.search).get(key);
  };

  // --------- Nav renderer ---------
  // Marks active link based on current page
  // `keys` are the names pages pass to renderNav.
  // Four places, in the same order everywhere: across the top on a computer,
  // fixed to the bottom of the screen on a phone. Cardio lives inside Stats.
  const NAV_PAGES = [
    { href: 'index.html#next', label: 'Fights', keys: ['home', 'cardlab', 'fight'],
      icon: 'M4 5h16v14H4zM12 5v14' },
    { href: 'market.html', label: 'Odds', keys: ['market'], icon: 'M4 17l5-6 4 4 7-8' },
    { href: 'stats.html', label: 'Stats', keys: ['stats', 'cardio'], icon: 'M6 20v-6M12 20V5M18 20v-9' },
    { href: 'parlay.html', label: 'Parlay', keys: ['parlay'], icon: 'M12 5v14M5 12h14' },
  ];
  const svg = d => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;

  cfl.renderNav = function (active) {
    const isOn = p => p.keys.indexOf(active) !== -1;
    const items = NAV_PAGES.map(p =>
      `<a href="${p.href}" class="cfl-main${isOn(p) ? ' active' : ''}"${isOn(p) ? ' aria-current="page"' : ''}>${svg(p.icon)}<span>${p.label}</span>` +
      (p.label === 'Parlay' ? '<b class="cfl-pn" hidden></b>' : '') + '</a>').join('');
    // DOM order matters on mobile: slot comes before burger so the flex layout
    // ends up [logo] ... [find][slot][burger] with burger as the far-right tap
    // target (standard mobile pattern). The drawer is position:fixed so its
    // DOM position doesn't affect the bar layout.
    const navHtml = `
      <a class="cfl-logo" href="index.html">
        <span class="full">Cannon Fight <span class="accent">Lab</span></span>
        <span class="short">C<span class="accent">F</span>L</span>
      </a>
      <div class="cfl-nav-links" id="cflNavLinks">
        ${items}
        <a href="watchlist.html" data-auth-only="true" style="display:none"${active === 'watchlist' ? ' class="active" aria-current="page"' : ''}>My Watchlist</a>
        <a href="mybook.html" data-auth-only="true" style="display:none"${active === 'mybook' ? ' class="active" aria-current="page"' : ''}>My Bets</a>
        <a class="cfl-drawer-only" href="how-it-works.html">How it works</a>
        <a class="cfl-drawer-only" href="login.html" data-guest-only="true">Sign in</a>
      </div>
      <button type="button" class="cfl-find" id="cflFind" aria-haspopup="dialog">${svg('M20 20l-4-4M18 11a7 7 0 1 1-14 0 7 7 0 0 1 14 0')}<span>Find a fighter</span></button>
      <div class="cfl-nav-slot" id="cflNavSlot"></div>
      <button class="cfl-nav-burger" id="cflNavBurger" aria-label="Menu" aria-expanded="false">
        <span></span><span></span><span></span>
      </button>
    `;
    const navEl = document.querySelector('nav.cfl-nav');
    if (navEl) {
      navEl.innerHTML = navHtml;
      // Phones: the same four pages, always on screen. CSS shows this bar only
      // at drawer widths.
      if (!document.querySelector('.cfl-tabs')) {
        const tabs = document.createElement('div');
        tabs.className = 'cfl-tabs';
        tabs.setAttribute('role', 'navigation');
        tabs.setAttribute('aria-label', 'Main pages');
        tabs.innerHTML = items;
        navEl.insertAdjacentElement('afterend', tabs);
        document.body.classList.add('has-tabs');
      }
      paintParlayCount();
      document.getElementById('cflFind').addEventListener('click', openFind);
      // Wire the auth slot once cflAuth is available. cflAuth handles its own
      // re-rendering on auth state change so we don't need to call this again.
      if (window.cflAuth) {
        const slot = document.getElementById('cflNavSlot');
        window.cflAuth.renderNavSlot(slot);
      }
      // Mobile drawer toggle
      const burger = document.getElementById('cflNavBurger');
      const links  = document.getElementById('cflNavLinks');
      if (burger && links) {
        burger.addEventListener('click', () => {
          const open = navEl.classList.toggle('cfl-nav-open');
          burger.setAttribute('aria-expanded', open ? 'true' : 'false');
        });
        // Close on link tap (mobile)
        links.querySelectorAll('a').forEach(a => {
          a.addEventListener('click', () => {
            navEl.classList.remove('cfl-nav-open');
            burger.setAttribute('aria-expanded', 'false');
          });
        });
      }
    }
  };

  // --------- The next card ---------
  // One read shared by the fighter search and the Stats and Cardio pages:
  // { event, fights } in card order, or null when it could not be read. The
  // card is the one the Fight Card page shows: tonight's, else the next one.
  let _nextCard = null;
  cfl.loadNextCard = function () {
    if (!_nextCard) {
      _nextCard = (async () => {
        const sb = window.cflSupabase;
        const { data: ev, error } = await sb.from('events').select('id, name, event_date')
          .gte('event_date', cfl.eventWindow().fromStr).order('event_date', { ascending: true }).limit(1);
        if (error) throw error;
        if (!ev || !ev[0]) return null;
        const { data: fights, error: e2 } = await sb.from('fights').select('*').eq('event_id', ev[0].id);
        if (e2) throw e2;
        return { event: ev[0], fights: cfl.orderCard(fights || [], ev[0].name) };
      })().catch(err => { console.warn('[cfl] next card failed', err); _nextCard = null; return null; });
    }
    return _nextCard;
  };
  // A fight's own page. `tab` is odds, compare, past or last5.
  cfl.fightUrl = function (id, tab) { return 'fight.html?id=' + id + (tab ? '#' + tab : ''); };

  // --------- Find a fighter ---------
  // A name on an upcoming card goes to that fight. Anyone else goes to their
  // own page.
  async function upcomingFights() {
    const sb = window.cflSupabase;
    const { data: evs, error } = await sb.from('events').select('id, event_date')
      .gte('event_date', cfl.eventWindow().fromStr).order('event_date', { ascending: true }).limit(12);
    if (error) throw error;
    if (!evs || !evs.length) return [];
    const date = {}; evs.forEach(e => { date[e.id] = e.event_date; });
    const { data, error: e2 } = await sb.from('fights')
      .select('id, event_id, fighter_a_id, fighter_b_id, fighter_a_name, fighter_b_name, is_active').in('event_id', evs.map(e => e.id));
    if (e2) throw e2;
    return (data || []).filter(f => f.is_active !== false)
      .flatMap(f => [{ f, id: f.fighter_a_id, name: f.fighter_a_name, opp: f.fighter_b_name },
                     { f, id: f.fighter_b_id, name: f.fighter_b_name, opp: f.fighter_a_name }])
      .map(x => Object.assign(x, { date: date[x.f.event_id] }))
      .sort((x, y) => x.date < y.date ? -1 : x.date > y.date ? 1 : 0);
  }
  const plain = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  function openFind() {
    let ov = document.getElementById('cflFindBox');
    if (!ov) {
      ov = document.createElement('dialog');
      ov.id = 'cflFindBox';
      ov.setAttribute('aria-label', 'Find a fighter');
      ov.innerHTML = '<form method="dialog" class="cfl-find-top"><input id="cflFindQ" type="search" aria-label="Fighter name" ' +
        'placeholder="Type a name" autocomplete="off" spellcheck="false"><button type="submit">Close</button></form>' +
        '<div id="cflFindHits" class="cfl-find-hits" aria-live="polite"></div>';
      document.body.appendChild(ov);
      const q = ov.querySelector('#cflFindQ'), hits = ov.querySelector('#cflFindHits');
      const row = (href, name, sub) => `<a href="${href}"><b>${cfl.escapeHtml(name || '')}</b><span>${cfl.escapeHtml(sub)}</span></a>`;
      let up = null, turn = 0, timer = null;
      const run = async () => {
        const mine = ++turn, term = q.value.trim(), words = plain(term).split(/\s+/).filter(Boolean);
        try { up = up || await upcomingFights(); } catch (e) { up = null; }
        if (mine !== turn) return;
        const inFight = (up || []).filter(x => words.every(w => plain(x.name).includes(w)));
        const top = inFight.slice(0, words.length ? 10 : 8)
          .map(x => row(cfl.fightUrl(x.f.id), x.name, 'vs ' + (x.opp || 'TBD') + ', ' + cfl.formatDateShort(x.date))).join('');
        if (term.length < 2) {
          hits.innerHTML = top ? '<p>Coming up</p>' + top : '<p>Type at least two letters.</p>';
          return;
        }
        hits.innerHTML = top || '<p>Looking…</p>';
        // % and _ are wildcards in the lookup, so they never go in as typed.
        let query = window.cflSupabase.from('fighters').select('id, name, wins, losses, draws');
        term.split(/\s+/).forEach(w => { query = query.ilike('name', '%' + w.replace(/[%_\\,()*]/g, '') + '%'); });
        const { data, error } = await query.order('last_fight_date', { ascending: false, nullsFirst: false }).limit(12);
        if (mine !== turn) return;
        const seen = new Set(inFight.map(x => x.id));
        const rest = (data || []).filter(f => !seen.has(f.id))
          .map(f => row(cfl.fighterUrl(f.id), f.name, cfl.formatRecord(f.wins, f.losses, f.draws))).join('');
        hits.innerHTML = top + rest || (error ? '<p>Search didn’t load. Try again in a moment.</p>' : '<p>No fighter by that name.</p>');
      };
      q.addEventListener('input', () => { clearTimeout(timer); timer = setTimeout(run, 180); });
      // Enter opens the first result instead of closing the box.
      q.addEventListener('keydown', e => {
        if (e.key !== 'Enter') return;
        e.preventDefault();
        const first = hits.querySelector('a'); if (first && q.value.trim()) first.click();
      });
      ov.addEventListener('click', e => { if (e.target === ov || e.target.closest('a')) ov.close(); });
      ov._run = run;
    }
    ov.querySelector('#cflFindQ').value = '';
    ov.showModal();
    ov.querySelector('#cflFindQ').focus();
    ov._run();
  }

  // --------- Parlay picks ---------
  // Kept on this device only, so a fighter added on a fight page is waiting on
  // the Parlay page. One fighter per fight. Prices are never stored: the
  // Parlay page reads today's.
  const PARLAY_KEY = 'cfl_parlay_v1';
  let _picks = null;
  cfl.parlay = {
    list() {
      if (_picks) return _picks;
      try {
        const v = JSON.parse(localStorage.getItem(PARLAY_KEY) || '[]');
        _picks = Array.isArray(v) ? v.filter(x => x && Number(x.fightId) > 0 && Number(x.fighterId) > 0) : [];
      } catch (e) { _picks = []; }
      return _picks;
    },
    has(fightId, fighterId) { return cfl.parlay.list().some(x => +x.fightId === +fightId && +x.fighterId === +fighterId); },
    // Adds the fighter, swaps them in for their opponent, or takes them out.
    // Returns true when they are in the parlay afterwards.
    toggle(pick) {
      const was = cfl.parlay.has(pick.fightId, pick.fighterId);
      const rest = cfl.parlay.list().filter(x => +x.fightId !== +pick.fightId);
      cfl.parlay.save(was ? rest : rest.concat([pick]));
      return !was;
    },
    save(list) {
      _picks = list.map(x => ({ fightId: +x.fightId, fighterId: +x.fighterId, fighterName: x.fighterName, opponentName: x.opponentName }));
      try { localStorage.setItem(PARLAY_KEY, JSON.stringify(_picks)); } catch (e) {}
      paintParlayCount();
    },
  };
  function paintParlayCount() {
    const n = cfl.parlay.list().length;
    document.querySelectorAll('.cfl-pn').forEach(el => {
      el.hidden = !n; el.textContent = n || '';
      el.setAttribute('aria-label', n + (n === 1 ? ' fighter' : ' fighters') + ' in your parlay');
    });
  }
  // Another tab, or this page coming back from the back button, may be behind.
  const rereadPicks = () => { _picks = null; paintParlayCount(); document.dispatchEvent(new Event('cfl:parlay')); };
  window.addEventListener('storage', e => { if (e.key === PARLAY_KEY) rereadPicks(); });
  window.addEventListener('pageshow', e => { if (e.persisted) rereadPicks(); });

  // --------- Footer renderer ---------
  cfl.renderFooter = function () {
    const footerHtml = `
      <div class="footer-logo">Cannon Fight <span class="accent">Lab</span></div>
      <div class="cfl-footer-text">Cannon Fight Lab is not a sportsbook. Past stats don’t tell you who will win. 21+ only. Problem gambling? Call 1-800-GAMBLER or the Tennessee REDLINE at 1-800-889-9789.</div>
      <div class="cfl-footer-links">
        <a href="about.html">About</a>
        <a href="contact.html">Contact</a>
        <a href="how-it-works.html">How it works</a>
        <a href="pricing.html">Pricing</a>
        <a href="disclaimer.html">Disclaimer</a>
        <a href="privacy.html">Privacy</a>
      </div>
    `;
    const footEl = document.querySelector('footer.cfl-footer');
    if (footEl) footEl.innerHTML = footerHtml;
  };

  // --------- Loading / error helpers ---------
  cfl.loadingHtml = function (msg) {
    return `<div class="loading-state"><div class="loading-spinner"></div><div>${cfl.escapeHtml(msg || 'Loading…')}</div></div>`;
  };

  cfl.errorHtml = function (msg) {
    return `<div class="error-state">${cfl.escapeHtml(msg)}</div>`;
  };

  // --------- Pagination helper for Supabase queries ---------
  // Use to grab >1000 rows, since Supabase caps per-call at 1000
  cfl.fetchAll = async function (queryBuilder) {
    let all = [];
    let from = 0;
    const pageSize = 1000;
    while (true) {
      const { data, error } = await queryBuilder().range(from, from + pageSize - 1);
      if (error) throw error;
      if (!data || data.length === 0) break;
      all = all.concat(data);
      if (data.length < pageSize) break;
      from += pageSize;
    }
    return all;
  };

  // --------- Fighter chip (compact representation) ---------
  cfl.fighterChip = function (fighter, opts) {
    opts = opts || {};
    const size = opts.size || 'md';
    const link = opts.link !== false;
    const inner = `
      <div class="cfl-avatar ${size}">${cfl.escapeHtml(cfl.initials(fighter.name))}</div>
      <div class="fighter-info">
        <div class="fighter-name">${cfl.escapeHtml(fighter.name)}</div>
        ${opts.subline ? `<div class="fighter-meta">${cfl.escapeHtml(opts.subline)}</div>` : ''}
      </div>
    `;
    if (link && fighter.id) {
      return `<a href="${cfl.fighterUrl(fighter.id)}" class="fighter-chip-link">${inner}</a>`;
    }
    return `<div class="fighter-chip">${inner}</div>`;
  };

  // --------- Traffic-funnel widgets ---------
  // Drop a signup CTA into any page:
  //   <div class="cfl-funnel-cta" data-source="fighters-bottom"></div>
  // …then call cfl.renderFunnelCtas() after the page loads. We auto-hide
  // each banner if the visitor is already signed in, so it never nags
  // existing users.
  cfl.renderFunnelCtas = function () {
    const els = document.querySelectorAll('.cfl-funnel-cta:not([data-cfl-rendered])');
    if (!els.length) return;
    const signedIn = window.cflAuth && window.cflAuth.isSignedIn && window.cflAuth.isSignedIn();
    els.forEach(el => {
      el.setAttribute('data-cfl-rendered', '1');
      if (signedIn) { el.style.display = 'none'; return; }
      const source = el.getAttribute('data-source') || 'inline';
      // T-036 / the September 2026 repositioning: this used to promise "every
      // edge factor unlocked" and "every model verdict", both of which describe
      // a product CFL no longer ships. The offer is the research surface.
      const headline = el.getAttribute('data-headline') || 'Free during beta. Every feature is open.';
      const sub = el.getAttribute('data-sub') || 'Make a free account to follow fights, get odds alerts and track your bets.';
      el.innerHTML = `
        <div class="cfl-funnel-cta-inner">
          <div class="cfl-funnel-cta-copy">
            <strong>${cfl.escapeHtml(headline)}</strong>
            <span>${cfl.escapeHtml(sub)}</span>
          </div>
          <div class="cfl-funnel-cta-actions">
            <a class="btn" href="/signup.html?src=${encodeURIComponent(source)}">Create free account →</a>
          </div>
        </div>
      `;
      const cta = el.querySelector('.cfl-funnel-cta-actions a');
      if (cta) cta.addEventListener('click', () => cfl.track('pro_cta_clicked', { source: source }));
    });
    // Re-evaluate on auth change so the banner disappears immediately after
    // signup without a hard reload.
    if (window.cflAuth && window.cflAuth.onAuthChange) {
      window.cflAuth.onAuthChange((user) => {
        if (user) {
          document.querySelectorAll('.cfl-funnel-cta[data-cfl-rendered]').forEach(el => { el.style.display = 'none'; });
        }
      });
    }
  };

  // Email-only lead magnet. Drop:
  //   <div class="cfl-email-capture" data-source="home-footer"></div>
  // …then call cfl.renderEmailCaptures(). Submitting writes to the
  // email_subscribers table; the digest workflow picks it up from there.
  //
  // The product this signs people up for is THE CANNON CARD BRIEF.
  cfl.renderEmailCaptures = function () {
    const els = document.querySelectorAll('.cfl-email-capture:not([data-cfl-rendered])');
    els.forEach(el => {
      el.setAttribute('data-cfl-rendered', '1');
      const source = el.getAttribute('data-source') || 'inline';
      // THE CANNON CARD BRIEF. One email before each card: what moved, where
      // the books disagree, what changed during fight week. Deliberately not
      // "get our picks" — there are none, and the list is worth more to a
      // researcher than to someone waiting to be told what to back.
      const headline = el.getAttribute('data-headline') || 'The Cannon Card Brief.';
      const sub = el.getAttribute('data-sub') || 'One email before each UFC card with the biggest odds moves and best prices. No picks.';
      el.innerHTML = `
        <div class="cfl-email-capture-inner">
          <div class="cfl-email-capture-copy">
            <strong>${cfl.escapeHtml(headline)}</strong>
            <span>${cfl.escapeHtml(sub)}</span>
          </div>
          <form class="cfl-email-capture-form" novalidate>
            <input type="email" required placeholder="you@example.com" autocomplete="email" aria-label="Email address">
            <button type="submit">Get the Brief</button>
          </form>
          <div class="cfl-email-capture-msg" aria-live="polite"></div>
        </div>
      `;
      const form = el.querySelector('form');
      const input = el.querySelector('input[type=email]');
      const btn = el.querySelector('button');
      const msg = el.querySelector('.cfl-email-capture-msg');
      // Fires once per capture element, on first focus. Focus rather than
      // keystroke, and once rather than per event, so "started" means a person
      // engaged the form and not that a browser autofilled it thirty times.
      input.addEventListener('focus', () => {
        if (el.getAttribute('data-cfl-started')) return;
        el.setAttribute('data-cfl-started', '1');
        cfl.track('card_brief_signup_started', { source: source });
      }, { once: false });

      form.addEventListener('submit', async (ev) => {
        ev.preventDefault();
        msg.textContent = '';
        msg.classList.remove('err', 'ok');
        if (!window.cflAuth || !window.cflAuth.subscribeEmail) {
          msg.classList.add('err');
          msg.textContent = 'Subscription is temporarily unavailable.';
          return;
        }
        btn.disabled = true;
        const originalLabel = btn.textContent;
        btn.textContent = 'Submitting…';
        const { error } = await window.cflAuth.subscribeEmail(input.value, source);
        btn.disabled = false;
        btn.textContent = originalLabel;
        // Completed means the insert succeeded. The event records THAT a signup
        // happened and its source — never the address. See ANALYTICS_SCHEMA.md.
        if (!error) cfl.track('card_brief_signup_completed', { source: source });
        if (error) {
          msg.classList.add('err');
          msg.textContent = error.message || 'Something went wrong. Try again.';
          return;
        }
        msg.classList.add('ok');
        msg.textContent = 'Subscribed. The next Cannon Card Brief lands before the next card.';
        form.reset();
      });
    });
  };

  // Auto-render funnel widgets whenever the DOM is ready. Safe to call this
  // even on pages that don't include any widget elements — the queries return
  // empty NodeLists and short-circuit.
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
      cfl.renderFunnelCtas();
      cfl.renderEmailCaptures();
      cfl.trackSessionStart();
    });
  } else {
    setTimeout(() => {
      cfl.renderFunnelCtas();
      cfl.renderEmailCaptures();
      cfl.trackSessionStart();
    }, 0);
  }

  // ===========================================================================
  // Funnel analytics — cfl.track()
  // ===========================================================================
  // PLAIN ENGLISH: counts which pages people open and which things they click,
  // so we can tell whether anyone reaches Card Lab or opens a fight. A visitor
  // sees nothing. No cookie is set. No new third party is added.
  //
  // One emitter, two sinks, and the split is deliberate:
  //
  //   funnel_events (Supabase)  the one we own. Joins to our own data, no
  //                             per-property cost, and answers "did they come
  //                             back during the same fight week", which a
  //                             hosted dashboard cannot without more.
  //   Plausible                 ALREADY installed on 25 pages before this
  //                             existed. Firing the same name at it costs
  //                             nothing, adds no vendor, and gives a dashboard
  //                             immediately. Name only — no props, because
  //                             custom properties are a paid Plausible feature
  //                             and spending money is an L3 decision.
  //
  // Specification, including the nine questions this exists to answer and what
  // is deliberately NOT collected: ANALYTICS_SCHEMA.md.
  //
  // THREE RULES, and each one is why this is a function rather than inline code:
  //
  //  1. It never throws and never blocks. Analytics is the least important
  //     thing on any page; a tracker that breaks a render has done more damage
  //     than it could ever measure. Every path is wrapped and failure is
  //     silent.
  //  2. It never sends anything that identifies a person. There is no argument
  //     for an email, a name, a user id or a bet amount in a prop, so the
  //     emitter strips any key that looks like one rather than trusting every
  //     future call site to remember.
  //  3. Event names come from cfl.EVENTS. The database has the same list as a
  //     CHECK constraint, so a typo is a rejected insert, not a funnel step
  //     that silently reads zero forever.

  // Mirrored in funnel_events_migration.sql (funnel_events_known_event) and in
  // ANALYTICS_SCHEMA.md. Adding an event means editing all three.
  cfl.EVENTS = [
    'landing_view', 'card_lab_view', 'fight_opened', 'market_lab_view',
    'book_breakdown_expanded', 'market_sort_changed', 'factor_lab_view',
    'methodology_opened', 'fighter_page_view', 'event_page_view',
    'best_price_clicked', 'fight_shared', 'card_brief_signup_started',
    'card_brief_signup_completed', 'pricing_view', 'pro_cta_clicked',
    // recurring use: watchlists and alerts. `alert_fired` is the one event on
    // this list emitted by the SERVER (build/send-alerts.js), not the browser —
    // nothing a visitor does causes an alert to fire.
    'watchlist_added', 'watchlist_removed', 'alert_created', 'alert_fired',
    'alert_clicked',
    // declared, not emitted: no checkout exists yet. They live here so the
    // sprint that builds one does not invent its own names.
    'checkout_started', 'checkout_completed', 'return_visit',
    // A person did something on the page: scrolled, clicked, tapped or typed.
    // Added 2026-10-12. landing_view fires for anything that executes
    // JavaScript, including search and AI crawlers, so it cannot tell a reader
    // from a bot; this is the first event a crawler does not produce.
    'engaged_session'
  ];

  // Keys we refuse to send even if a call site passes them. Rule 2 above.
  const PROP_DENY = /(^|_)(email|mail|name|user|uid|user_id|token|password|ip|address|phone|stake|amount|wager|bankroll)($|_)/i;

  const SESSION_KEY = 'cfl_sid';
  const LAST_SEEN_KEY = 'cfl_last_seen';

  function sessionId() {
    try {
      let id = sessionStorage.getItem(SESSION_KEY);
      if (!id) {
        // Random, per session, never joined to an account.
        id = 's' + Math.random().toString(36).slice(2, 12) +
                   Math.random().toString(36).slice(2, 8);
        sessionStorage.setItem(SESSION_KEY, id);
      }
      return id;
    } catch (e) {
      // Private mode, blocked storage, or a thrown accessor. An un-grouped
      // event still counts; a broken page does not.
      return 'nostore';
    }
  }

  function cleanProps(props) {
    const out = {};
    if (!props || typeof props !== 'object') return out;
    Object.keys(props).forEach(k => {
      if (PROP_DENY.test(k)) return;
      const v = props[k];
      if (v === null || v === undefined) return;
      if (typeof v === 'number' && isFinite(v)) { out[k] = v; return; }
      if (typeof v === 'boolean') { out[k] = v; return; }
      // Strings are capped: a prop is a label, never a payload.
      const s = String(v);
      if (s.length) out[k] = s.slice(0, 120);
    });
    return out;
  }

  cfl.track = function (event, props) {
    try {
      if (cfl.EVENTS.indexOf(event) === -1) {
        // Loud in development, silent to the visitor either way.
        if (window.console && console.warn) {
          console.warn('[cfl.track] unknown event "' + event + '" — add it to ' +
                       'cfl.EVENTS, ANALYTICS_SCHEMA.md and the DB constraint.');
        }
        return;
      }
      const clean = cleanProps(props);

      // Sink 1: the table we own. Fire-and-forget; a rejected insert is not a
      // page problem, so the promise is swallowed rather than surfaced.
      try {
        if (window.cflSupabase) {
          window.cflSupabase.from('funnel_events').insert({
            event: event,
            session_id: sessionId(),
            path: (location.pathname || '/').slice(0, 200),
            props: clean
          }).then(function () {}, function () {});
        }
      } catch (e) { /* never block */ }

      // Sink 2: Plausible, already on the page. Name only, per the note above.
      try {
        if (typeof window.plausible === 'function') window.plausible(event);
      } catch (e) { /* never block */ }
    } catch (e) { /* never block */ }
  };

  // Fires landing_view once per session, and return_visit when this session
  // follows an earlier one. "Same fight week" is answered here rather than in
  // SQL because localStorage is the only place the previous visit is known.
  // User agents that announce themselves as automation. Only a flag is sent,
  // never the string.
  const BOT_UA = /bot|crawl|spider|slurp|headless|lighthouse|pagespeed|preview|facebookexternalhit|embedly|python|curl|wget|httpclient|java\/|go-http|phantomjs|puppeteer|playwright|selenium/i;

  // engaged_session: once per session, on the first real interaction —
  // pointer, touch, key, or a scroll past the first screen — at least two
  // seconds after the page loaded, while the tab is visible.
  // Corrected 2026-10-13, the first hour after launch: crawlers that execute
  // JavaScript DO scroll. 24 of the first 27 engaged sessions came from user
  // agents that call themselves bots, and 2 from headless browsers. A browser
  // that declares itself automated (navigator.webdriver) or a bot (BOT_UA)
  // is never counted as a person; the daily view applies the same rule.
  const ENGAGED_KEY = 'cfl_engaged';
  function watchEngagement() {
    try {
      if (navigator.webdriver || BOT_UA.test(navigator.userAgent || '')) return;
      if (sessionStorage.getItem(ENGAGED_KEY)) return;
    } catch (e) { return; }
    const t0 = Date.now();
    const evs = ['pointerdown', 'keydown', 'touchstart', 'scroll'];
    function onAct(e) {
      try {
        if (document.visibilityState && document.visibilityState !== 'visible') return;
        if (Date.now() - t0 < 2000) return;
        if (e.type === 'scroll' && (window.scrollY || 0) < 200) return;
        if (sessionStorage.getItem(ENGAGED_KEY)) return stop();
        sessionStorage.setItem(ENGAGED_KEY, '1');
        stop();
        cfl.track('engaged_session', {
          via: e.type === 'pointerdown' ? 'pointer' : e.type === 'touchstart' ? 'touch' : e.type === 'keydown' ? 'key' : 'scroll',
          secs: Math.round((Date.now() - t0) / 1000)
        });
      } catch (err) { stop(); }
    }
    function stop() { evs.forEach(n => window.removeEventListener(n, onAct, { passive: true, capture: true })); }
    evs.forEach(n => window.addEventListener(n, onAct, { passive: true, capture: true }));
  }

  cfl.trackSessionStart = function () {
    // Every page, not only the first: a visitor who lands, reads, and only
    // interacts on the second page is still a person. Once per session either way.
    watchEngagement();
    try {
      const sid = sessionId();
      const started = 'cfl_started_' + sid;
      if (sessionStorage.getItem(started)) return;   // already counted
      sessionStorage.setItem(started, '1');

      let ref = '';
      try { ref = document.referrer ? new URL(document.referrer).hostname : ''; }
      catch (e) { ref = ''; }
      const sameSite = ref === location.hostname;

      cfl.track('landing_view', {
        // utm_source only — never the full query string, which can carry
        // anything a link-builder put in it.
        utm_source: cfl.getQueryParam('utm_source') || '',
        referrer_host: sameSite ? '' : ref,
        // Two automation flags, both booleans, neither identifying: the
        // browser's own "I am driven by a script" flag, and a user-agent that
        // names itself a crawler or headless browser. Absent means false.
        webdriver: navigator.webdriver === true || undefined,
        ua_bot: BOT_UA.test(navigator.userAgent || '') || undefined
      });

      const prev = Number(localStorage.getItem(LAST_SEEN_KEY) || 0);
      const now = Date.now();
      if (prev) {
        const days = Math.round((now - prev) / 86400000);
        if (days >= 0 && days <= 30) {
          cfl.track('return_visit', {
            days_since: days,
            // A fight week is the seven days before a card. Within a week of
            // the last visit is the question the retention side actually asks.
            same_fight_week: days <= 7
          });
        }
      }
      localStorage.setItem(LAST_SEEN_KEY, String(now));
    } catch (e) { /* never block */ }
  };

  window.cfl = cfl;
})();
