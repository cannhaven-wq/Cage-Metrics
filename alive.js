/* ==========================================================================
   alive.js — the parts of the site that change on their own (D-039).

   PLAIN ENGLISH: the moving price strip, the stories at the top of the home
   page, "What's new", the bars that show each fighter's last five fights, and
   the "Worth knowing" facts on every fight.

   The rules it keeps:
    1. Every line is a stored result or a stored price. No pick, no lean, no
       chance from a CFL model. The only chance shown comes from the
       sportsbooks' odds, read through market.js.
    2. A story or a news line with no data behind it is left out. Nothing is
       filled in to make the page look busy, and "today" is only said of today.
    3. A price is never bare: the strip says how long ago it was checked and
       each price says how many sportsbooks it is the best of.
    4. Movement comes from market.js only, so it needs 3 or more of the same
       sportsbooks at both ends (D-012).
    5. Everything stops for the pause button and for people who asked their
       device for less motion.

   The top half has no page and no database in it, so tests/alive.test.js can
   run it in Node. Depends on (browser half): _shared.js, market.js,
   market-chart.js for the odds line in a story.
   ========================================================================== */
(function (root) {
  'use strict';
  const A = {};

  const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July',
    'August', 'September', 'October', 'November', 'December'];
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
  const num = v => { if (v == null || v === '') return null; const n = +v; return isFinite(n) ? n : null; };

  // ------------------------------------------------------------ names, dates

  const SUFFIX = /^(jr\.?|sr\.?|ii|iii|iv|v)$/i;
  const PARTICLE = /^(saint|st\.?|dos|de|da|du|della|van|von|al)$/i;
  A.last = function (name) {
    const p = String(name || '').trim().split(/\s+/);
    while (p.length > 1 && SUFFIX.test(p[p.length - 1])) p.pop();
    if (p.length > 2 && PARTICLE.test(p[p.length - 2])) return p.slice(-2).join(' ');
    return p[p.length - 1] || '';
  };
  const iso = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  const day = s => new Date(+s.slice(0, 4), +s.slice(5, 7) - 1, +s.slice(8, 10));
  A.localDay = d => iso(d instanceof Date ? d : new Date(d));
  A.daysBetween = (from, to) => Math.round((day(to) - day(from)) / 864e5);
  A.shortDate = s => MONTHS[+s.slice(5, 7) - 1].slice(0, 3) + ' ' + (+s.slice(8, 10));
  A.relDay = function (s, today) {
    const n = A.daysBetween(s, today);
    return n === 0 ? 'Today' : n === 1 ? 'Yesterday' : A.shortDate(s);
  };
  A.ageOn = function (dob, today) {
    if (!/^\d{4}-\d\d-\d\d/.test(dob || '')) return null;
    return +today.slice(0, 4) - +dob.slice(0, 4) - (today.slice(5, 10) < dob.slice(5, 10) ? 1 : 0);
  };

  // ------------------------------------------------------------ past fights

  // K knockout, S tap-out, J judges, N anything else (disqualified, overturned).
  A.how = function (method) {
    const m = String(method || '');
    if (/KO|doctor/i.test(m)) return 'K';
    if (/^sub/i.test(m)) return 'S';
    if (/^dec|decision/i.test(m)) return 'J';
    return 'N';
  };
  const HOW_WORDS = { K: 'by knockout', S: 'by tap-out', J: 'on the judges’ cards', N: '' };
  A.howWords = m => HOW_WORDS[A.how(m)];
  A.secs = function (h) {
    const m = /^(\d+):(\d\d)$/.exec(String(h.time || '').trim());
    return m && h.round ? (h.round - 1) * 300 + +m[1] * 60 + +m[2] : null;
  };
  const clock = s => s < 60 ? s + ' second' + (s === 1 ? '' : 's') : Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
  A.clock = clock;

  // Finished UFC fights per fighter, newest first. `rows` are fights with
  // their event's date on them; only fights before `before` count.
  A.history = function (rows, ids, before) {
    const out = {};
    ids.forEach(id => { out[id] = []; });
    (rows || []).forEach(f => {
      const ev = Array.isArray(f.events) ? f.events[0] : f.events;
      const date = f.event_date || (ev && ev.event_date);
      if (!date || date >= before || (ev && ev.is_upcoming) || f.is_active === false || !String(f.method || '').trim()) return;
      [['a', 'b'], ['b', 'a']].forEach(([me, op]) => {
        const id = f['fighter_' + me + '_id'];
        if (!out[id]) return;
        const res = f.winner_id == null ? (/draw|dec/i.test(f.method) ? 'D' : 'N') : (f.winner_id === id ? 'W' : 'L');
        out[id].push({ date, res, id: f.id, oppId: f['fighter_' + op + '_id'], opp: f['fighter_' + op + '_name'] || 'an opponent',
          method: f.method, round: num(f.end_round), time: f.end_time });
      });
    });
    ids.forEach(id => out[id].sort((x, y) => y.date.localeCompare(x.date) || y.id - x.id));
    return out;
  };

  const streak = (h, res) => { let n = 0; while (n < h.length && h[n].res === res) n += 1; return n; };

  // Every fact worth a line about this matchup, best first: [{ kind, text }].
  // The scores only decide the order. A fact describes; it never says who
  // wins. ha / hb are A.history lists, or null when they could not be read.
  A.facts = function (a, b, ha, hb, today) {
    const nA = A.last(a.name), nB = A.last(b.name), out = [];
    const add = (score, kind, text) => { if (text) out.push({ score, kind, text }); };
    const known = !!(ha && hb);
    ha = ha || []; hb = hb || [];

    const met = ha.filter(h => h.oppId === b.id && (h.res === 'W' || h.res === 'L'));
    if (met.length) {
      const m = met[0];
      add(100, 'They have met', (m.res === 'W' ? nA : nB) + ' won their ' + (met.length > 1 ? 'last' : 'first') + ' fight ' +
        [A.howWords(m.method), 'in ' + m.date.slice(0, 4)].filter(Boolean).join(' '));
    }

    const clean = f => num(f.losses) === 0 && num(f.wins) > 0 && !num(f.draws);
    if (clean(a) && clean(b)) add(95, 'Unbeaten', 'Both are unbeaten: ' + a.wins + '-0 against ' + b.wins + '-0');
    else [[a, nA], [b, nB]].forEach(([f, n]) => { if (clean(f) && f.wins > 4) add(82, 'Unbeaten', n + ' has never lost: ' + f.wins + '-0'); });

    [[nA, ha], [nB, hb]].forEach(([n, h]) => {
      if (!h.length) { if (known) add(60, 'First UFC fight', 'First time in the UFC for ' + n); return; }
      const won = streak(h, 'W'), lost = streak(h, 'L');
      if (won >= 3) add(66 + won * 3, 'On a run', n + ' has won ' + won + ' UFC fights in a row');
      if (lost >= 3) add(64 + lost * 3, 'Needs a win', n + ' has lost ' + lost + ' UFC fights in a row');
      const w = h.filter(x => x.res === 'W'), ko = w.filter(x => A.how(x.method) === 'K'), sub = w.filter(x => A.how(x.method) === 'S');
      const fast = ko.concat(sub).map(x => ({ x, s: A.secs(x) })).filter(q => q.s != null && q.s > 0).sort((p, q) => p.s - q.s)[0];
      if (fast && fast.s <= 60) add(88 - fast.s / 6, 'Fast finish', n + ' once beat ' + fast.x.opp + ' in ' + clock(fast.s));
      const share = (list, word) => (list.length === w.length ? 'All ' + w.length : list.length + ' of ' + w.length) + ' UFC wins for ' + n + ' are ' + word;
      if (w.length >= 4 && ko.length / w.length >= .65) add(76 + ko.length, 'Knockouts', share(ko, 'knockouts'));
      else if (w.length >= 4 && sub.length / w.length >= .6) add(76 + sub.length, 'Tap-outs', share(sub, 'tap-outs'));
      else if (w.length >= 6 && w.every(x => A.how(x.method) === 'J')) add(74, 'Goes the distance', 'All ' + w.length + ' UFC wins for ' + n + ' went to the judges');
      const last = h[0], gap = A.daysBetween(last.date, today);
      if (gap >= 500) add(70 + Math.min(gap / 100, 14), 'Long time away', n + ' last fought in the UFC in ' + MONTHS[+last.date.slice(5, 7) - 1] + ' ' + last.date.slice(0, 4));
      if (last.res === 'L' && A.how(last.method) === 'K' && last.round) add(58, 'Last time out', n + ' lost by knockout in round ' + last.round + ' last time');
      if (last.res === 'W' && /[KS]/.test(A.how(last.method)) && last.round === 1 && A.secs(last) > 0) add(62, 'Last time out', n + ' won in ' + clock(A.secs(last)) + ' last time');
    });

    // Someone they have both fought. The newest meeting on each side counts.
    const seen = {};
    ha.forEach(h => { if (h.oppId != null && h.oppId !== b.id && !(h.oppId in seen)) seen[h.oppId] = h; });
    const done = {};
    hb.forEach(h => {
      const x = seen[h.oppId];
      if (!x || done[h.oppId] || !/[WL]/.test(x.res) || !/[WL]/.test(h.res)) return;
      done[h.oppId] = true;
      if (x.res === h.res) add(72, 'Shared opponent', 'Both ' + (x.res === 'W' ? 'beat ' : 'lost to ') + h.opp);
      else add(84, 'Shared opponent', (x.res === 'W' ? nA : nB) + ' beat ' + h.opp + '. ' + A.last(h.opp) + ' beat ' + (x.res === 'W' ? nB : nA));
    });

    const ageA = A.ageOn(a.dob, today), ageB = A.ageOn(b.dob, today);
    if (ageA != null && ageB != null && Math.abs(ageA - ageB) >= 8) add(56 + Math.abs(ageA - ageB) * 1.6, 'Age gap', (ageA > ageB ? nA : nB) + ' is ' + Math.abs(ageA - ageB) + ' years older');
    const gapOf = k => { const x = num(a[k]), y = num(b[k]); return x > 0 && y > 0 ? x - y : 0; };
    const r = gapOf('reach_in'), t = gapOf('height_in');
    if (Math.abs(r) >= 4) add(54 + Math.abs(r) * 3, 'Reach', (r > 0 ? nA : nB) + ' has ' + Math.abs(r) + ' more inches of reach');
    if (Math.abs(t) >= 4) add(54 + Math.abs(t) * 3, 'Height', (t > 0 ? nA : nB) + ' is ' + Math.abs(t) + ' inches taller');
    if ([a.stance, b.stance].sort().join() === 'Orthodox,Southpaw') add(40, 'Stance', 'A lefty against a righty');

    out.sort((x, y) => y.score - x.score);
    const kinds = {};
    const kept = out.filter(o => (kinds[o.kind] = (kinds[o.kind] || 0) + 1) <= 2).slice(0, 7).map(o => ({ kind: o.kind, text: o.text }));
    return kept.length ? kept : [];
  };

  // Keep a card varied: no more than two fights lead with the same kind of
  // fact. `lists` are A.facts results in card order; the best one still leads
  // unless its kind has been used twice.
  A.varyLeads = function (lists) {
    const used = {};
    return lists.map(list => {
      const l = list.slice();
      const j = l.slice(0, 5).findIndex(f => (used[f.kind] || 0) < 2);
      if (j > 0) l.unshift(l.splice(j, 1)[0]);
      if (l[0]) used[l[0].kind] = (used[l[0].kind] || 0) + 1;
      return l;
    });
  };

  // ------------------------------------------------------------ what's new

  // When did the odds change, and did the favorite change? `points` are
  // market-chart.js points for corner A: [{ t, p }].
  A.moveDay = function (points) {
    if (!points || points.length < 2) return null;
    const first = points[0].p, now = points[points.length - 1].p;
    const flipped = (first - .5) * (now - .5) < 0 && Math.abs(now - .5) >= .01;
    let at = null, big = 0;
    for (let i = 1; i < points.length; i += 1) {
      const step = points[i].p - points[i - 1].p;
      if (flipped) { if ((points[i].p - .5) * (now - .5) > 0 && (points[i - 1].p - .5) * (now - .5) <= 0) at = points[i].t; }
      else if (step * (now - first) > 0 && Math.abs(step) > big) { big = Math.abs(step); at = points[i].t; }
    }
    return at == null ? null : { flipped, towardA: now > first, day: A.localDay(new Date(at)) };
  };

  // items: [{ day, text, href }], newest first, at most n, nothing older than 45 days.
  A.whatsNew = function (o) {
    const out = [], today = o.today, byDay = {};
    (o.priced || []).forEach(p => {
      if (!p.firstSeen) return;
      const d = A.localDay(new Date(p.firstSeen));
      (byDay[d + '|' + p.eventId] = byDay[d + '|' + p.eventId] || []).push(p);
    });
    Object.keys(byDay).forEach(k => {
      const list = byDay[k], d = k.split('|')[0];
      if (list.length > 2) out.push({ day: d, text: 'First prices for ' + list.length + ' fights on ' + A.shortDate(list[0].eventDate), href: list[0].href });
      else list.forEach(p => out.push({ day: d, text: 'First price is in for ' + p.names[0] + ' vs ' + p.names[1], href: p.href }));
    });
    (o.moves || []).forEach(m => out.push({ day: m.day, href: m.href,
      text: m.flipped ? m.up + ' passed ' + m.down + ' as the favorite' : m.up + '’s odds went up against ' + m.down }));
    (o.results || []).forEach(r => {
      const s = A.how(r.method) !== 'J' ? A.secs(r) : null;
      const verb = r.upset ? 'upset' : A.how(r.method) === 'K' ? 'knocked out' : A.how(r.method) === 'S' ? 'tapped out' : 'beat';
      const tail = s && s <= 60 ? ' in ' + clock(s) : r.upset || verb === 'beat' ? ' ' + A.howWords(r.method) : r.round ? ' in round ' + r.round : '';
      out.push({ day: r.date, text: (r.winner + ' ' + verb + ' ' + r.loser + tail).trim(), href: r.href });
    });
    return out.filter(x => x.day <= today && A.daysBetween(x.day, today) <= 45)
      .sort((x, y) => y.day.localeCompare(x.day)).slice(0, o.n || 8);
  };

  // The next date with something on it: { md, inDays, fights }.
  A.onThisDay = function (table, today) {
    for (let i = 0; i <= 30 && table; i += 1) {
      const d = day(today); d.setDate(d.getDate() + i);
      const md = iso(d).slice(5);
      if (table[md] && table[md].length) return { md, inDays: i, fights: table[md] };
    }
    return null;
  };

  // Two fighters on the price strip can share a surname. Then both get
  // their full name.
  A.displayNames = function (names) {
    const n = {};
    names.forEach(x => { const l = A.last(x); (n[l] = n[l] || new Set()).add(x); });
    return name => n[A.last(name)] && n[A.last(name)].size > 1 ? name : A.last(name);
  };

  A.esc = esc;
  if (typeof module !== 'undefined' && module.exports) { module.exports = A; return; }
  root.cflAlive = A;

  // ======================================================================
  // Browser half
  // ======================================================================
  const M = () => window.cflMarket;
  const calm = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const STILL_KEY = 'cfl_still';
  let still = calm;
  try { still = still || localStorage.getItem(STILL_KEY) === '1'; } catch (e) {}
  const watchers = [];
  function paintStill() {
    document.documentElement.classList.toggle('al-still', still);
    document.querySelectorAll('.al-pause').forEach(b => {
      b.setAttribute('aria-label', still ? 'Play the moving parts' : 'Pause the moving parts');
      b.innerHTML = still ? '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 5l12 7-12 7z"/></svg>'
        : '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14M16 5v14"/></svg>';
    });
  }
  function setStill(v) {
    still = v;
    try { localStorage.setItem(STILL_KEY, v ? '1' : '0'); } catch (e) {}
    paintStill(); watchers.forEach(f => f());
  }
  document.addEventListener('click', e => {
    const b = e.target.closest && e.target.closest('.al-pause');
    if (b) setStill(!still);
  });
  A.isStill = () => still;
  A.paintStill = paintStill;

  // One read per visit per 10 minutes, so moving between pages is quick.
  function remembered(key, ms, get) {
    try {
      const c = JSON.parse(sessionStorage.getItem(key) || 'null');
      if (c && Date.now() - c.at < ms) return Promise.resolve(c.v);
    } catch (e) {}
    return get().then(v => {
      if (v) try { sessionStorage.setItem(key, JSON.stringify({ at: Date.now(), v })); } catch (e) {}
      return v;
    });
  }
  const today = () => A.localDay(new Date());

  // The next six cards, their fights in card order, and every price on them.
  let _up = null;
  A.loadUpcoming = function () {
    if (!_up) _up = remembered('cfl_alive_up', 6e5, async () => {
      const sb = window.cflSupabase;
      const { data: events, error } = await sb.from('events').select('id, name, event_date, location')
        .gte('event_date', cfl.eventWindow().fromStr).order('event_date', { ascending: true }).limit(6);
      if (error) throw error;
      if (!events.length) return { events, fights: [], rows: [] };
      const { data: raw, error: e2 } = await sb.from('fights')
        .select('id, event_id, fighter_a_id, fighter_b_id, fighter_a_name, fighter_b_name, weight_class, is_title_fight, is_main_event, is_active, bout_order, winner_id, method')
        .in('event_id', events.map(e => e.id));
      if (e2) throw e2;
      const fights = [];
      events.forEach(ev => cfl.orderCard(raw.filter(f => f.event_id === ev.id), ev.name).forEach(f => fights.push(f)));
      const open = fights.filter(f => !f.method && f.fighter_a_id != null && f.fighter_b_id != null).map(f => f.id);
      // Which fights have a price is a cheap question; how each one moved is
      // not, so it is only asked for those.
      const books = await M().loadByBook('fight_id', open);
      const ids = [...new Set(books.map(b => b.fight_id))];
      const rows = ids.length ? await M().loadMovementFor(ids) : [];
      return { events, fights, rows };
    }).catch(err => { console.warn('[alive] upcoming cards failed', err); _up = null; return null; });
    return _up;
  };

  // Prices read through market.js, ready to print. A check over two days old
  // is not news, so it is left out of the strip and the stories.
  A.pricedFights = function (up) {
    const fights = {}, evs = {};
    up.fights.forEach(f => { fights[f.id] = f; });
    up.events.forEach(e => { evs[e.id] = e; });
    const list = up.rows.map(row => {
      const f = fights[row.fight_id]; if (!f) return null;
      const ev = evs[f.event_id], opts = { isFightDay: M().isFightDay(ev.event_date) };
      const a = M().readSide(row, 'a', opts), b = M().readSide(row, 'b', opts);
      if (!a || !b || a.bestAmerican == null || b.bestAmerican == null) return null;
      if (!(Date.now() - Date.parse(row.last_updated) < 1728e5)) return null;
      return { f, ev, a, b, move: a.moveSinceBaseline, firstSeen: row.first_seen_at, checked: row.last_updated,
        baselineAt: row.baseline_at, href: cfl.fightUrl(f.id, 'odds') };
    }).filter(Boolean);
    const say = A.displayNames(list.flatMap(p => [p.f.fighter_a_name, p.f.fighter_b_name]));
    list.forEach(p => { p.names = [say(p.f.fighter_a_name), say(p.f.fighter_b_name)]; });
    return list;
  };

  const TRI = '<svg viewBox="0 0 10 10" aria-hidden="true"><path d="M5 1l5 8H0z"/></svg>';
  const booksWord = n => n === 1 ? '1 sportsbook' : n + ' sportsbooks';

  // The moving strip under the menu.
  A.mountTape = async function (id) {
    const el = document.getElementById(id || 'alTape');
    if (!el) return;
    const up = await A.loadUpcoming();
    const list = up ? A.pricedFights(up) : [];
    if (!list.length) { el.hidden = true; return; }
    list.sort((x, y) => Math.abs(y.move || 0) - Math.abs(x.move || 0));
    const newest = list.map(p => p.checked).sort().pop();
    const items = tab => '<span class="al-lead">Best prices, checked ' + esc(M().freshness(newest).when) + '</span>' + list.map(p => {
      const up1 = p.move >= 1 ? p.names[0] : p.move <= -1 ? p.names[1] : '';
      return '<a' + tab + ' href="' + p.href + '" title="Best of ' + booksWord(p.a.bookCount || 1) + ', ' + esc(A.shortDate(p.ev.event_date)) + '">' +
        esc(p.names[0]) + ' ' + esc(M().fmtAmerican(p.a.bestAmerican)) + ' <i>vs</i> ' + esc(p.names[1]) + ' ' + esc(M().fmtAmerican(p.b.bestAmerican)) +
        (up1 ? '<b class="al-up">' + TRI + esc(up1) + ' up ' + Math.round(Math.abs(p.move)) + ' point' + (Math.round(Math.abs(p.move)) === 1 ? '' : 's') + '</b>' : '') + '</a>';
    }).join('');
    // Two copies make the loop seamless; the second is for the eye only.
    el.innerHTML = '<div class="al-run" style="animation-duration:' + Math.max(30, list.length * 7) + 's"><span>' + items('') + '</span>' +
      '<span aria-hidden="true">' + items(' tabindex="-1"') + '</span></div><button type="button" class="al-pause"></button>';
    paintStill();
  };

  // Fighters and their UFC fights, for the facts and the bars.
  const HIST = 'id, event_id, fighter_a_id, fighter_b_id, fighter_a_name, fighter_b_name, winner_id, method, end_round, end_time, is_active, events(event_date, is_upcoming)';
  let _people = null;
  A.loadPeople = function (up) {
    if (!_people) _people = remembered('cfl_alive_people', 18e5, async () => {
      const sb = window.cflSupabase;
      const ids = [...new Set(up.fights.flatMap(f => [f.fighter_a_id, f.fighter_b_id]))].filter(x => x != null);
      if (!ids.length) return null;
      const list = ids.join(',');
      const [ftr, rows] = await Promise.all([
        sb.from('fighters').select('id, name, dob, height_in, reach_in, stance, wins, losses, draws, country, country_code').in('id', ids),
        cfl.fetchAll(() => sb.from('fights').select(HIST).not('method', 'is', null)
          .or('fighter_a_id.in.(' + list + '),fighter_b_id.in.(' + list + ')').order('id'))
      ]);
      if (ftr.error) throw ftr.error;
      const fighters = {};
      ftr.data.forEach(f => { fighters[f.id] = f; });
      return { fighters, hist: A.history(rows, ids, today()) };
    }).catch(err => { console.warn('[alive] fighter history failed', err); _people = null; return null; });
    return _people;
  };

  // Facts for every fight, varied within each card: { fightId: [facts] }.
  A.factsFor = function (up, people) {
    const out = {}, t = today();
    up.events.forEach(ev => {
      const fs = up.fights.filter(f => f.event_id === ev.id && people.fighters[f.fighter_a_id] && people.fighters[f.fighter_b_id]);
      const lists = A.varyLeads(fs.map(f => A.facts(people.fighters[f.fighter_a_id], people.fighters[f.fighter_b_id],
        people.hist[f.fighter_a_id], people.hist[f.fighter_b_id], t)));
      fs.forEach((f, i) => { out[f.id] = lists[i]; });
    });
    return out;
  };

  // Last five UFC fights as bars, newest on the right. Filled is a win.
  A.formBars = function (h) {
    const l = (h || []).slice(0, 5);
    if (!l.length) return '';
    const W = { W: 'won', L: 'lost', D: 'draw', N: 'no result' };
    return '<span class="al-form" role="img" aria-label="Last UFC fights, newest first: ' + l.map(x => W[x.res]).join(', ') + '">' +
      l.slice().reverse().map(x => '<i class="' + x.res + '"></i>').join('') + '</span>';
  };
  A.factHtml = f => '<b>' + esc(f.kind) + '</b>' + esc(f.text);

  // ------------------------------------------------------------ stories

  // Both fighters' chance over time, from the same sportsbooks throughout.
  function lines(points, names) {
    const W = innerWidth < 900 ? 340 : 600, H = 150, t0 = points[0].t, t1 = points[points.length - 1].t;
    const all = points.flatMap(p => [p.p, 1 - p.p]), lo = Math.min(...all) - .03, hi = Math.max(...all) + .03;
    const X = t => (6 + (t - t0) / (t1 - t0 || 1) * (W - 12)).toFixed(1), Y = v => (12 + (hi - v) / (hi - lo) * (H - 24)).toFixed(1);
    const last = points[points.length - 1].p, pc = v => Math.round(v * 100);
    // Flat between checks, then a step: a price does not drift between checks.
    const line = (g, c) => '<path class="ln" pathLength="1" stroke="' + c + '" d="' + points.map((p, i) => i ? 'H' + X(p.t) + 'V' + Y(g(p.p)) : 'M' + X(p.t) + ' ' + Y(g(p.p))).join('') + '"/>' +
      '<circle class="end" cx="' + X(t1) + '" cy="' + Y(g(last)) + '" r="7" fill="' + c + '"/>';
    const leg = (n, g, c) => '<span class="' + c + '">' + esc(n) + ' ' + pc(g(points[0].p)) + '% to ' + pc(g(last)) + '%</span>';
    return '<svg class="al-ch" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Chance to win, based on the odds">' +
      '<line x1="0" x2="' + W + '" y1="' + Y(.5) + '" y2="' + Y(.5) + '" stroke="#4a5563" stroke-dasharray="4 6"/>' +
      line(v => v, '#ff4d3d') + line(v => 1 - v, '#2fdccb') + '</svg>' +
      '<div class="al-axis"><span>' + A.shortDate(A.localDay(new Date(t0))) + '</span><span>' + A.shortDate(A.localDay(new Date(t1))) + '</span></div>' +
      '<div class="al-leg">' + leg(names[0], v => v, 'r') + leg(names[1], v => 1 - v, 't') + '</div>';
  }

  const wash = (a, b) => [[a, 'a'], [b, 'b']].map(([f, s]) => f && cfl.hasFlag(f.country_code)
    ? '<span class="al-wash ' + s + '"' + cfl.flagStyle({ country_code: f.country_code }) + ' aria-hidden="true"></span>' : '').join('');
  A.wash = wash;
  const go = (href, text) => '<a class="al-go" href="' + href + '">' + esc(text) + '</a>';
  const plural = (n, w) => n + ' ' + w + (n === 1 ? '' : 's');

  // Returns [{ kind, html, secs }]. Each one is skipped when its data is not there.
  function buildStories(d) {
    const out = [], t = today(), ppl = d.people, F = id => ppl && ppl.fighters[id];
    const vs = p => esc(p.names[0]) + ' vs ' + esc(p.names[1]);
    const used = {};

    const mv = d.moves[0];
    if (mv) {
      used[mv.p.f.id] = 1;
      out.push({ kind: 'move', html: '<p class="al-kick">Biggest change on any card</p><h2>' +
        (mv.flipped ? 'The favorite flipped to ' + esc(mv.up) : esc(mv.up) + '’s odds went up the most') + '</h2>' +
        '<div class="al-vis">' + lines(mv.points, mv.p.names) + '</div>' +
        '<p class="al-dim">Chance to win, based on the odds at ' + booksWord(mv.books) + '. They fight ' + A.shortDate(mv.p.ev.event_date) + '.</p>' +
        go(mv.p.href, 'See ' + mv.p.names.join(' vs ')) });
    }

    const fresh = d.priced.filter(p => p.firstSeen && !used[p.f.id]).sort((x, y) => y.firstSeen.localeCompare(x.firstSeen))[0];
    const fd = fresh && A.localDay(new Date(fresh.firstSeen));
    if (fresh && A.daysBetween(fd, t) <= 14) {
      used[fresh.f.id] = 1;
      const pay = am => am > 0 ? '$100 wins $' + am : '$' + -am + ' wins $100';
      const box = (n, r) => '<div>' + esc(n) + '<b>' + esc(M().fmtAmerican(r.bestAmerican)) + '</b><span class="al-dim">' + pay(r.bestAmerican) + '</span></div>';
      const n = fresh.a.bookCount || 1;
      out.push({ kind: 'price', html: wash(F(fresh.f.fighter_a_id), F(fresh.f.fighter_b_id)) +
        '<p class="al-kick">' + (fd === t ? 'New today' : 'New ' + (A.daysBetween(fd, t) === 1 ? 'yesterday' : A.shortDate(fd))) + '</p>' +
        '<h2>First price is in: ' + vs(fresh) + '</h2><div class="al-vis"><div class="al-duo">' + box(fresh.names[0], fresh.a) + box(fresh.names[1], fresh.b) + '</div></div>' +
        '<p class="al-dim">' + (n === 1 ? 'Only ' + esc(fresh.a.bestBook || 'one sportsbook') + ' has a price so far' : 'Best of ' + booksWord(n)) + ', checked ' + esc(fresh.a.fresh ? fresh.a.fresh.when : '') + '.</p>' +
        go(fresh.href, 'See the fight') });
    }

    const up = d.extras && d.extras.upsets;
    if (up && up.winners && up.winners.length >= 4) {
      const n = up.winners.filter(w => w.u).length, all = up.winners.length;
      if (n) out.push({ kind: 'upsets', html: '<p class="al-kick">Last card, ' + esc(up.event) + '</p><h2>' +
        (n * 2 === all ? 'Half the winners were underdogs' : n === 1 ? 'One underdog won' : n + ' underdogs won') + '</h2>' +
        '<div class="al-vis"><div class="al-dots">' + up.winners.map((w, i) => '<span class="' + (w.u ? 'u' : '') + '" style="--n:' + i + '">' + esc(A.last(w.n)) + '</span>').join('') + '</div></div>' +
        '<p class="al-dim">Teal means the odds had them losing. ' + n + ' of the ' + all + ' winners we had odds for.</p>' + go('#alLast', 'See the upsets') });
    }

    if (ppl) {
      const fastest = [];
      d.up.fights.forEach(f => [f.fighter_a_id, f.fighter_b_id].forEach(id => (ppl.hist[id] || []).forEach(h => {
        const s = A.secs(h);
        if (h.res === 'W' && /[KS]/.test(A.how(h.method)) && s > 0 && s <= 60) fastest.push({ f, id, h, s });
      })));
      fastest.sort((x, y) => x.s - y.s);
      const pool = fastest.filter((x, i) => fastest.findIndex(y => y.id === x.id) === i).slice(0, 7);
      if (pool.length) {
        // A different one each day.
        const x = pool[Math.floor(day(t) / 864e5) % pool.length], a = F(x.f.fighter_a_id), b = F(x.f.fighter_b_id);
        const ev = d.up.events.find(e => e.id === x.f.event_id), n = A.last(ppl.fighters[x.id].name);
        if (a && b) out.push({ kind: 'fast', secs: x.s, html: wash(a, b) + '<p class="al-kick">' + esc(A.last(a.name)) + ' vs ' + esc(A.last(b.name)) + ', ' + A.shortDate(ev.event_date) + '</p>' +
          '<h2>' + esc(n) + ' once won in ' + clock(x.s) + '</h2><div class="al-vis"><div class="al-watch">' + x.s + '</div>' + (x.s > 7 ? '<span class="al-dim">seconds</span>' : '') + '</div>' +
          '<p class="al-dim">Against ' + esc(x.h.opp) + ' in ' + x.h.date.slice(0, 4) + '.' + (x.s <= 7 ? ' This clock runs in real time.' : '') + '</p>' +
          go(cfl.fightUrl(x.f.id, 'last5'), 'See ' + A.last(a.name) + ' vs ' + A.last(b.name)) });
      }

      // The biggest rematch booked: a main event or title fight, else the next one.
      const re = d.up.fights.slice().sort((x, y) => (y.is_main_event || y.is_title_fight ? 1 : 0) - (x.is_main_event || x.is_title_fight ? 1 : 0)).map(f => ({ f, h: (ppl.hist[f.fighter_a_id] || []).find(h => h.oppId === f.fighter_b_id && /[WL]/.test(h.res)) })).find(x => x.h && F(x.f.fighter_a_id) && F(x.f.fighter_b_id));
      if (re) {
        const a = F(re.f.fighter_a_id), b = F(re.f.fighter_b_id), w = re.h.res === 'W' ? a : b, l = w === a ? b : a;
        const ev = d.up.events.find(e => e.id === re.f.event_id);
        const since = (ppl.hist[l.id] || []).filter(h => h.date > re.h.date), wins = since.filter(h => h.res === 'W').length;
        out.push({ kind: 'rematch', html: wash(a, b) + '<p class="al-kick">Rematch, ' + A.shortDate(ev.event_date) + '</p><h2>' + esc(A.last(w.name)) + ' beat ' + esc(A.last(l.name)) + ' once already</h2>' +
          '<div class="al-vis"><div class="al-duo"><div><span class="al-dim">' + MONTHS[+re.h.date.slice(5, 7) - 1] + ' ' + re.h.date.slice(0, 4) + '</span><b class="w">' + esc(A.last(w.name)) + ' won ' + A.howWords(re.h.method) + '</b></div>' +
          '<div><span class="al-dim">Since then</span><b class="w">' + (since.length ? esc(A.last(l.name)) + ' has won ' + wins + ' of ' + plural(since.length, 'fight') : esc(A.last(l.name)) + ' has not fought in the UFC') + '</b></div></div></div>' +
          go(cfl.fightUrl(re.f.id, 'past'), 'See the rematch') });
      }
    }

    // The next main event. First when it is close, otherwise it fills a gap.
    const ev = d.up.events[0], main = ev && d.up.fights.find(f => f.event_id === ev.id && f.is_main_event);
    if (main && A.daysBetween(t, ev.event_date) >= 0) {
      const n = A.daysBetween(t, ev.event_date), a = F(main.fighter_a_id), b = F(main.fighter_b_id), fx = d.facts[main.id] || [];
      const s = { kind: 'next', html: wash(a, b) + '<p class="al-kick">' + (n === 0 ? 'Tonight' : n === 1 ? 'Tomorrow' : 'In ' + n + ' days') + '</p><h2>' + esc(main.fighter_a_name) + ' vs ' + esc(main.fighter_b_name) + '</h2>' +
        '<div class="al-vis">' + (fx.length ? '<div class="al-duo">' + fx.slice(0, 2).map(f => '<div><span class="al-dim">' + esc(f.kind) + '</span><b class="w">' + esc(f.text) + '</b></div>').join('') + '</div>' : '') + '</div>' +
        '<p class="al-dim">' + esc(ev.name) + (ev.location ? ', ' + esc(ev.location.split(',')[0]) : '') + '</p>' + go(cfl.fightUrl(main.id), 'See the fight') };
      if (n <= 2) out.unshift(s); else if (out.length < 5) out.push(s);
    }
    return out;
  }

  // The swipeable box. Moves on by itself every 8 seconds unless paused.
  function runStories(el, stories) {
    if (!stories.length) { el.hidden = true; el.parentNode.classList.add('one'); return; }
    el.innerHTML = '<div class="al-prog">' + stories.map((s, i) => '<button type="button" aria-label="Story ' + (i + 1) + ' of ' + stories.length + '"><i></i></button>').join('') + '</div>' +
      '<button type="button" class="al-pause"></button><div class="al-track">' + stories.map(s => '<article class="al-s" data-kind="' + s.kind + '">' + s.html + '</article>').join('') + '</div>';
    const track = el.querySelector('.al-track'), S = [...track.children], P = [...el.querySelector('.al-prog').children];
    let at = 0, timer, watch, settle;
    function show(i, move) {
      at = (i + S.length) % S.length;
      clearTimeout(timer); clearInterval(watch);
      S.forEach((s, k) => { s.classList.toggle('play', k === at); s.inert = k !== at; });
      P.forEach((p, k) => { p.className = k < at ? 'was' : ''; p.removeAttribute('aria-current'); });
      void P[at].offsetWidth; P[at].className = 'on'; P[at].setAttribute('aria-current', 'true');
      if (move) track.scrollTo({ left: S[at].offsetLeft - S[0].offsetLeft, behavior: calm ? 'auto' : 'smooth' });
      const w = S[at].querySelector('.al-watch'), end = stories[at].secs;
      if (w) {
        const real = end <= 7, show1 = v => { w.textContent = real ? v.toFixed(1) : String(Math.round(v)); };
        show1(end);
        if (!still) {
          const t0 = performance.now(), dur = real ? end : 2.5;
          show1(0);
          watch = setInterval(() => { const q = Math.min(1, (performance.now() - t0) / 1e3 / dur); show1(end * q); if (q >= 1) clearInterval(watch); }, 60);
        }
      }
      if (!still && S.length > 1) timer = setTimeout(function next() {
        // Do not pull a story away from someone reading or tabbing through it.
        if (document.hidden || el.matches(':focus-within') && document.activeElement.matches(':focus-visible')) { timer = setTimeout(next, 2000); return; }
        show(at + 1, true);
      }, 8000);
    }
    P.forEach((p, i) => p.addEventListener('click', () => show(i, true)));
    track.addEventListener('scroll', () => {
      clearTimeout(settle);
      settle = setTimeout(() => { const i = Math.round(track.scrollLeft / track.clientWidth); if (i !== at && S[i]) show(i); }, 120);
    }, { passive: true });
    el.addEventListener('keydown', e => { if (/^Arrow(Left|Right)$/.test(e.key)) show(at + (e.key === 'ArrowRight' ? 1 : -1), true); });
    watchers.push(() => show(at));
    paintStill(); show(0);
  }

  function newsHtml(items) {
    const t = today();
    return '<h2><span class="al-pulse"></span>What’s new</h2><ul class="al-new">' + items.map(x =>
      '<li' + (A.daysBetween(x.day, t) < 2 ? ' class="hot"' : '') + '><a href="' + esc(x.href) + '"><time datetime="' + x.day + '">' + A.relDay(x.day, t) + '</time><span>' + esc(x.text) + '</span></a></li>').join('') + '</ul>';
  }

  // The home page. `results` resolves to the last main events. `onFacts` gets
  // the facts and the past fights once they are in, for the card below.
  A.mountHome = async function (o) {
    const st = document.getElementById('alStories'), news = document.getElementById('alNew');
    const extrasP = fetch('home-extras.json').then(r => r.ok ? r.json() : null).catch(() => null);
    const up = await A.loadUpcoming();
    if (up && o.onEvents) o.onEvents(up.events);
    const [people, extras, results] = await Promise.all([up ? A.loadPeople(up) : null, extrasP, o.results.catch(() => [])]);
    const facts = people ? A.factsFor(up, people) : {};
    if (people && o.onFacts) o.onFacts(facts, people);
    lowerHalf(extras);
    if (!up) { st.parentNode.hidden = true; return; }

    const priced = A.pricedFights(up);
    // When each big move happened, and its line. Three at most: each one is
    // its own read of that fight's price history.
    const movers = priced.filter(p => Math.abs(p.move || 0) >= 3).sort((x, y) => Math.abs(y.move) - Math.abs(x.move)).slice(0, 3);
    const moves = (await Promise.all(movers.map(async p => {
      const s = window.cflChart ? await cflChart.loadPoints(p.f.id) : null;
      const m = s && s.ok ? A.moveDay(s.points) : null;
      if (!m) return null;
      return { p, points: s.points, books: s.cohortBooks, day: m.day, flipped: m.flipped, href: p.href,
        up: p.names[m.towardA ? 0 : 1], down: p.names[m.towardA ? 1 : 0] };
    }))).filter(Boolean);

    const ups = extras && extras.upsets;
    const upset = {};
    if (ups) ups.winners.forEach(w => { if (w.u) upset[w.id] = true; });
    const items = A.whatsNew({ today: today(), moves,
      priced: priced.map(p => ({ firstSeen: p.firstSeen, eventId: p.ev.id, eventDate: p.ev.event_date, names: p.names, href: p.href })),
      results: results.map(r => Object.assign(r, { upset: !!upset[r.id] })) });
    if (items.length) news.innerHTML = newsHtml(items); else news.hidden = true;
    runStories(st, buildStories({ up, people, facts, priced, moves, extras }));
    if (news.hidden) st.parentNode.classList.add('one');
  };

  // Upsets on the last card, and this day in UFC history.
  function lowerHalf(x) {
    const box = document.getElementById('alLast'), dayEl = document.getElementById('alDay');
    const u = x && x.upsets && x.upsets.winners.filter(w => w.u);
    if (box) {
      if (u && u.length) {
        box.innerHTML = '<h2>Upsets on the last card</h2><p class="al-dim">' + esc(x.upsets.event) + ', ' + A.shortDate(x.upsets.date) + '. The odds had ' + (u.length === 1 ? 'this fighter' : 'these fighters') + ' losing.</p>' +
          u.slice().sort((p, q) => p.p - q.p).map(w => '<a class="al-res" href="' + cfl.fightUrl(w.id, 'odds') + '"><span><b>' + esc(w.n) + '</b> beat ' + esc(w.l) +
            '<small>' + esc(w.how) + '</small></span><em>' + w.p + '% chance</em></a>').join('');
        box.hidden = false;
      } else box.hidden = true;
    }
    if (dayEl) {
      const d = A.onThisDay(x && x.days, today());
      if (d) {
        dayEl.innerHTML = '<h2>' + (d.inDays ? 'Coming up in UFC history, ' + A.shortDate('0000-' + d.md) : 'On this day in the UFC') + '</h2>' +
          d.fights.map(f => '<a class="al-res" href="' + cfl.fightUrl(f.id) + '"><span><small class="k">' + esc(f.y) + (f.t ? ', title fight' : '') + '</small><b>' + esc(f.w) + '</b> beat ' + esc(f.l) + ' ' + esc(f.how) + '</span></a>').join('');
        dayEl.hidden = false;
      } else dayEl.hidden = true;
    }
    const pair = box && box.parentNode;
    if (pair) pair.hidden = box.hidden && (!dayEl || dayEl.hidden);
  }

  // One fight at a time swaps to its next fact. `facts()` returns the map.
  A.rotateFacts = function (sel, facts) {
    let turn = 0;
    setInterval(() => {
      if (still || document.hidden) return;
      const map = facts();
      const seen = [...document.querySelectorAll(sel)].filter(el => {
        const r = el.getBoundingClientRect(), l = map[el.dataset.id];
        return l && l.length > 1 && r.top > 60 && r.bottom < innerHeight - 60 && !el.closest('a').matches(':hover, :focus');
      });
      if (!seen.length) return;
      const el = seen[turn++ % seen.length], l = map[el.dataset.id];
      el.dataset.k = (+el.dataset.k + 1) % l.length;
      el.innerHTML = A.factHtml(l[el.dataset.k]);
      el.classList.remove('sw'); void el.offsetWidth; el.classList.add('sw');
    }, 2600);
  };

  // Days, hours, minutes and seconds to the start of fight day. We do not hold
  // a start time, so it counts to the day and says so.
  A.countdown = function (el, date) {
    clearInterval(A._tick);
    if (!el || !date) return;
    const end = day(date), tick = () => {
      if (!el.isConnected) return clearInterval(A._tick);
      const s = Math.floor((end - Date.now()) / 1e3);
      if (s <= 0) { el.innerHTML = ''; return clearInterval(A._tick); }
      const v = [[Math.floor(s / 86400), 'days'], [Math.floor(s / 3600) % 24, 'hours'], [Math.floor(s / 60) % 60, 'min'], [s % 60, 'sec']];
      if (el.children.length !== 5) el.innerHTML = v.map(x => '<span><b></b>' + x[1] + '</span>').join('') + '<em>until fight day</em>';
      v.forEach((x, i) => { const b = el.children[i].firstChild; if (b.textContent !== String(x[0])) b.textContent = x[0]; });
    };
    tick(); A._tick = setInterval(tick, 1000);
  };
})(typeof window !== 'undefined' ? window : globalThis);
