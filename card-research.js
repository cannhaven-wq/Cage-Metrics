/* ==========================================================================
   Cannon Fight Lab — card-research.js
   Card-level facts shared by Card Lab (index.html), the event page and Fight
   Lab: a fighter's age today, which bookings on a card changed opponent, who
   is making a UFC debut, and — most important — what the order of a card
   actually is. Pure: no network, no DOM, no clock of its own.

   THE ORDER RULE. The real running order lives in the event-flow ledger
   (see runningOrder below), which is built but not yet applied. Without it,
   cfl.orderCard puts the main event first and then sorts by insert id, which
   is the order the bouts were ANNOUNCED, not the order they will be fought.
   So no surface may call that "the running order", "top of the card down" or
   "opener", and the main-card / prelim split and start times are not known
   at all. Only a complete observation of the card makes the order official.
   ========================================================================== */
(function () {
  'use strict';

  // Age on `today` from 'YYYY-MM-DD'. The stored fighters.age is not
  // recomputed as birthdays pass (45 of the 150 fighters on upcoming cards
  // read a year young on 2026-10-15), so pages use this whenever there is a
  // date of birth.
  function ageOn(dob, today) {
    const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(dob || '');
    const t = /^(\d{4})-(\d{2})-(\d{2})/.exec(today || '');
    if (!m || !t) return null;
    let age = (+t[1]) - (+m[1]);
    if ((+t[2]) < (+m[2]) || ((+t[2]) === (+m[2]) && (+t[3]) < (+m[3]))) age -= 1;
    return age >= 15 && age <= 70 ? age : null;
  }

  // Overwrites f.age with the age today when a date of birth is held, and
  // keeps the stored value otherwise. Returns the same array.
  function applyAges(fighters, today) {
    (fighters || []).forEach(f => {
      if (!f) return;
      const a = ageOn(f.dob, today);
      if (a != null) f.age = a;
    });
    return fighters;
  }

  // Bookings on the card that fell off it (is_active = false) and involve one
  // of this bout's fighters. A fact from the card's own history: the scraper
  // retires a booking when it leaves the UFCStats event page.
  function opponentChanges(cardFights, fight) {
    const ids = [fight.fighter_a_id, fight.fighter_b_id];
    return (cardFights || []).filter(x => x && x.is_active === false && x.id !== fight.id &&
      (ids.indexOf(x.fighter_a_id) >= 0 || ids.indexOf(x.fighter_b_id) >= 0))
      .map(x => {
        const aIn = ids.indexOf(x.fighter_a_id) >= 0;
        return {
          fightId: x.id,
          fighterId: aIn ? x.fighter_a_id : x.fighter_b_id,
          fighterName: aIn ? x.fighter_a_name : x.fighter_b_name,
          formerOpponent: aIn ? x.fighter_b_name : x.fighter_a_name,
        };
      });
  }

  // The one physical difference worth a line on the card: the biggest of age,
  // reach and height, measured against the gap where each starts to be
  // noticeable. A fact about two people, never a lean toward one of them.
  // '' when nothing we hold says anything.
  function cardFact(a, b, last) {
    if (!a || !b) return '';
    const L = last || (n => n);
    const num = v => { const x = +v; return v == null || !isFinite(x) || x <= 0 ? null : x; };
    const gap = (k, from, say) => {
      const x = num(a[k]), y = num(b[k]);
      if (x == null || y == null) return null;
      const d = Math.abs(x - y);
      return { size: d / from, text: d ? say(L((x > y ? a : b).name), Math.round(d * 10) / 10) : '' };
    };
    const inches = d => d + (d === 1 ? ' inch' : ' inches');
    const all = [
      gap('age', 5, (n, d) => n + ' is ' + d + (d === 1 ? ' year' : ' years') + ' older'),
      gap('reach_in', 3, (n, d) => n + ' has ' + inches(d) + ' more reach'),
      gap('height_in', 3, (n, d) => n + ' is ' + inches(d) + ' taller'),
    ];
    const top = all.filter(Boolean).sort((x, y) => y.size - x.size)[0];
    if (top && top.size >= 1) return top.text;
    const st = [a.stance, b.stance].sort().join();
    if (st === 'Orthodox,Southpaw') return 'Lefty against righty';
    return all.every(Boolean) ? 'Close in age, height and reach' : '';
  }

  // A UFC debut, from the counted UFC record (ufc-record.js). Unknown when the
  // record could not be loaded — never guessed.
  function isDebut(f) {
    if (!f || f.ufc_record_unavailable || f.ufc_wins == null) return null;
    return (+f.ufc_wins + +f.ufc_losses + +(f.ufc_draws || 0) + +(f.ufc_no_contests || 0)) === 0;
  }

  // ---- running order ------------------------------------------------------
  // The running order comes from ONE place: the event-flow ledger
  // (fight_bout_order, written by cfl_engine/event_flow/ingest_bout_order.py
  // from the UFCStats card page), read through v_card_running_order, which
  // returns the latest COMPLETE card observation. Its numbering is
  // 1 = FIRST BOUT TO WALK OUT; the main event carries the highest number.
  //
  // fights.bout_order is NOT a source: it counts the other way (1 = main
  // event), nothing writes it, and reading it would invert a card silently.
  //
  // The page asks for the view only once it exists. Until the migration is
  // applied a request would 404 on every page load, so the switch below stays
  // false and flips in the same change that ships the view
  // (research/event-card/EVENT_CARD_PLAN_2026-10-15.md).
  const RUNNING_ORDER_LIVE = false;

  // `active` are the card's active bookings; `rows` are view rows
  // { fight_id, bout_order, observed_at }. Returns:
  //   official — every active bout has a position from one observation;
  //   partial  — an observation exists but some active bouts are not in it
  //              (booked after it); those are named, never guessed into place;
  //   none     — no observation.
  function runningOrder(active, rows) {
    const live = (active || []).filter(f => f && f.is_active !== false);
    const pos = {};
    let observedAt = null;
    (rows || []).forEach(r => {
      if (!r || r.bout_order == null) return;
      pos[r.fight_id] = +r.bout_order;
      if (!observedAt || r.observed_at > observedAt) observedAt = r.observed_at;
    });
    const placed = live.filter(f => pos[f.id] != null);
    const missing = live.filter(f => pos[f.id] == null);
    const status = !placed.length ? 'none' : missing.length ? 'partial' : 'official';
    return { status, pos, observedAt, total: live.length, missing: missing.map(f => f.id) };
  }

  // Order a card for display. `dir` 'down' = main event first, 'up' = main
  // event last. With an official order, 'up' is the true walkout order. With
  // anything less, the existing order is kept as given (main event, then the
  // order the bouts were announced) and 'up' simply reverses it.
  function sortCard(fights, ro, dir) {
    const rows = (fights || []).slice();
    if (ro && ro.status === 'official') {
      rows.sort((a, b) => ro.pos[b.id] - ro.pos[a.id]);   // highest walkout number = main event first
    }
    return dir === 'up' ? rows.reverse() : rows;
  }

  // "Bout 7 of 13" — only from an official order.
  function boutLabel(ro, fightId) {
    if (!ro || ro.status !== 'official' || ro.pos[fightId] == null) return null;
    return 'Fight ' + ro.pos[fightId] + ' of ' + ro.total;
  }

  // What the order on screen is, in words. Takes runningOrder()'s result.
  function orderInfo(ro) {
    const official = !!(ro && ro.status === 'official');
    const seen = ro && ro.observedAt ? String(ro.observedAt).slice(0, 10) : null;
    const pending = 'We don’t have the official fight order yet. The main event is first, then fights in the order they were announced.';
    const notes = {
      official: 'Official fight order' + (seen ? ', checked ' + seen : '') + '.',
      partial: 'Some fights were added after we last checked the fight order' +
        (seen ? ' (' + seen + ')' : '') + '. The main event is first, then fights in the order they were announced.',
      none: pending,
    };
    const status = ro ? ro.status : 'none';
    return {
      official,
      status,
      note: notes[status] + ' We don’t have start times or the prelims list yet.',
      noteReversed: official
        ? 'Official fight order, first fight first.' + ' We don’t have start times or the prelims list yet.'
        : 'Reversed: main event last. The official fight order may be different.',
      labels: official ? ['Main event first', 'First fight first'] : ['Main event first', 'Main event last'],
    };
  }

  // Reads the running order for one card. null = not available (switch off,
  // view missing or the read failed) — which the page treats as "none".
  async function loadRunningOrder(sb, eventId) {
    if (!RUNNING_ORDER_LIVE || !sb || eventId == null) return null;
    try {
      const { data, error } = await sb.from('v_card_running_order')
        .select('fight_id, bout_order, observed_at').eq('event_id', eventId);
      return error ? null : (data || []);
    } catch (e) { return null; }
  }

  // ---- search within a card -------------------------------------------------
  // Case- and accent-insensitive; every word typed must appear somewhere in the
  // bout: either fighter's name or nickname, or the weight class. "jas fly"
  // finds Blanchfield vs Jasudavicius at flyweight.
  function norm(s) {
    return String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
  }
  function fightMatches(fight, fmap, query) {
    const words = norm(query).split(' ').filter(Boolean);
    if (!words.length) return true;
    const a = (fmap && fmap[fight.fighter_a_id]) || {}, b = (fmap && fmap[fight.fighter_b_id]) || {};
    const hay = norm([a.name, a.nickname, b.name, b.nickname, fight.fighter_a_name, fight.fighter_b_name, fight.weight_class].join(' '));
    return words.every(w => hay.indexOf(w) >= 0);
  }

  const api = { ageOn, applyAges, opponentChanges, isDebut, cardFact, RUNNING_ORDER_LIVE, runningOrder, sortCard, boutLabel, orderInfo,
                loadRunningOrder, norm, fightMatches };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else window.cflCard = api;
})();
