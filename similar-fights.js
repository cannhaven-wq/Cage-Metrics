/* ==========================================================================
   Cannon Fight Lab — similar-fights.js
   "Similar past fights" on the matchup page (fight.html): past UFC fights at
   the same weight between two fighters built like these two, any earlier
   meeting, how each did against the other's body type, style against style,
   and shared opponents. Pure: no network, no DOM, no clock of its own.

   Rules this file holds (D-036):

   1. IT COUNTS, IT NEVER PICKS. Every number is "this happened in N past
      fights", printed with N. Nothing is turned into a chance to win, set
      beside the odds, or summed into a side.
   2. NEVER ASK "DID CORNER A WIN". The source lists the winner first about
      64% of the time. Each past fighter is matched to one of today's two by
      body, and the count is by body. A past fight that fits both ways round
      says nothing about either side, so it is left out of the side counts.
   3. THE MATCH LOOSENS IN THE OPEN. Dead-on first, then one fixed ladder,
      stopping at the first rung with WIDE_TARGET fights. The rung is chosen
      by how many fights it holds, never by how they turned out, and the page
      prints it.
   4. AGE IS AGE ON FIGHT NIGHT, from date of birth.
   5. STYLE IS WHAT UFC.COM LISTS (D-030), grouped, never calculated. "MMA"
      and "Freestyle" say nothing and are not grouped.
   ========================================================================== */
(function () {
  'use strict';

  const SINCE = '2005-01-01';      // earlier fights rarely have a reach on file
  const WIDE_TARGET = 50;
  const MIN_SIDED = 20;            // under this a wide side count is not shown
  const MIN_STYLE = 30;
  const LIST_N = 5;

  // ht / reach in inches, age in years (null = any), stance = must match.
  const LADDER = [
    { ht: 1, reach: 1, age: 3, stance: true },     // dead-on
    { ht: 1, reach: 1, age: null, stance: true },
    { ht: 1, reach: 1, age: null, stance: false },
    { ht: 1, reach: 2, age: null, stance: false },
    { ht: 2, reach: 2, age: null, stance: false },
    { ht: 2, reach: 3, age: null, stance: false },
    { ht: 3, reach: 4, age: null, stance: false },
  ];

  const STRIKING = ['Striker', 'Muay Thai', 'Kickboxer', 'Boxing', 'Boxer', 'Karate', 'Taekwondo', 'Kung Fu', 'Kung-Fu', 'Brawler'];
  const GRAPPLING = ['Jiu-Jitsu', 'Brazilian Jiu-Jitsu', 'Grappler', 'Wrestler', 'Wrestling', 'Judo', 'Sambo'];
  const styleGroup = s => STRIKING.includes(s) ? 'striker' : GRAPPLING.includes(s) ? 'grappler' : null;

  const n = v => (v == null || v === '' || !Number.isFinite(+v) || +v === 0) ? null : +v;

  function ageOn(dob, date) {
    if (!dob || !date) return null;
    const y = (Date.parse(date) - Date.parse(dob)) / (365.2425 * 86400000);
    return Number.isFinite(y) && y > 0 ? y : null;
  }

  // One fighter's body on one night.
  function body(f, date) {
    if (!f) return null;
    return { id: f.id, name: f.name, ht: n(f.height_in), reach: n(f.reach_in), stance: f.stance || null, age: ageOn(f.dob, date), sex: f.sex || null };
  }

  // The UFC books men and women under the same weight-class names in our data.
  function sexOf(a, b, weightClass) {
    return (a && a.sex) || (b && b.sex) ||
      (/^(lightweight|welterweight|middleweight|light heavyweight|heavyweight)$/i.test(weightClass || '') ? 'M'
        : /^strawweight$/i.test(weightClass || '') ? 'F' : null);
  }

  // Does past body `p` fit today's body `t` on this rung? Something we do not
  // know about TODAY'S fighter is skipped (and the page says so); something we
  // do not know about the PAST fighter is a miss.
  function fits(t, p, rung) {
    if (t.ht == null || p.ht == null || Math.abs(t.ht - p.ht) > rung.ht) return false;
    if (t.reach != null && (p.reach == null || Math.abs(t.reach - p.reach) > rung.reach)) return false;
    if (rung.age != null && t.age != null && (p.age == null || Math.abs(t.age - p.age) > rung.age)) return false;
    if (rung.stance && t.stance && p.stance !== t.stance) return false;
    return true;
  }

  // How far apart two bodies are. Only used to put the list in order.
  function gap(t, p) {
    let d = Math.abs(t.ht - p.ht);
    if (t.reach != null) d += p.reach == null ? 4 : Math.abs(t.reach - p.reach);
    if (t.age != null) d += p.age == null ? 3 : Math.abs(t.age - p.age) / 3;
    if (t.stance && p.stance !== t.stance) d += 1.5;
    return d;
  }

  function kind(method) {
    const m = String(method || '');
    if (/^decision/i.test(m)) return 'dec';
    if (/^(ko|tko)/i.test(m)) return 'ko';
    if (/^submission/i.test(m)) return 'sub';
    return 'other';
  }

  // Past the 2:30 mark of round three: the sportsbook's "over 2.5 rounds".
  function pastTwoAndAHalf(f) {
    const r = +f.end_round;
    if (!r) return null;
    if (r !== 3) return r > 3;
    const m = /^(\d+):(\d\d)$/.exec(String(f.end_time || ''));
    return m ? (+m[1] * 60 + +m[2]) > 150 : kind(f.method) === 'dec' ? true : null;
  }

  // Finished fights with a winner. `rows` are fights with fa / fb / events embedded.
  function pool(rows, today, opts) {
    opts = opts || {};
    return (rows || []).filter(f => f && f.is_active !== false && f.id !== opts.excludeFightId &&
      f.winner_id != null && f.method && f.fa && f.fb && f.events && f.events.event_date &&
      f.events.event_date >= SINCE && f.events.event_date < today &&
      (f.winner_id === f.fa.id || f.winner_id === f.fb.id) &&
      (!opts.sex || (f.fa.sex === opts.sex && f.fb.sex === opts.sex)));
  }

  function tally(list) {
    const out = { n: list.length, ko: 0, sub: 0, dec: 0, over: 0, overN: 0 };
    list.forEach(x => {
      const f = x.f || x, k = kind(f.method), o = pastTwoAndAHalf(f);
      if (out[k] != null) out[k] += 1;
      if (o != null) { out.overN += 1; if (o) out.over += 1; }
    });
    return out;
  }

  // Everything the section shows about bodies. a / b are fighter rows, today's
  // bodies are measured on `fightDate`.
  function match(rows, a, b, o) {
    const sex = sexOf(a, b, o.weightClass);
    const A = body(a, o.fightDate), B = body(b, o.fightDate);
    const all = pool(rows, o.today, { excludeFightId: o.fightId, sex });
    if (!sex || !A || !B || A.ht == null || B.ht == null) return { ok: false, reason: !sex ? 'unknown' : 'no_height', all };

    const cands = [];
    all.forEach(f => {
      const ids = [f.fa.id, f.fb.id];
      if (ids.includes(a.id) && ids.includes(b.id)) return;   // a rematch, shown on its own
      const X = body(f.fa, f.events.event_date), Y = body(f.fb, f.events.event_date);
      if (X.ht == null || Y.ht == null) return;
      // Today's own fighters can only stand in for themselves.
      const can = (p, t, other) => p.id !== other.id && (p.id === t.id || !ids.includes(t.id));
      const ways = [];
      if (can(X, a, b) && can(Y, b, a)) ways.push({ asA: X, asB: Y });
      if (can(Y, a, b) && can(X, b, a)) ways.push({ asA: Y, asB: X });
      if (!ways.length) return;
      ways.forEach(w => { w.gap = gap(A, w.asA) + gap(B, w.asB); });
      ways.sort((p, q) => p.gap - q.gap);
      cands.push({ f, ways, best: ways[0] });
    });

    const at = rung => {
      const hits = [];
      cands.forEach(c => {
        const ok = c.ways.filter(w => fits(A, w.asA, rung) && fits(B, w.asB, rung));
        if (ok.length) hits.push({ f: c.f, gap: ok[0].gap, asA: ok[0].asA, asB: ok[0].asB, sided: ok.length === 1 });
      });
      return hits.sort((p, q) => p.gap - q.gap || String(q.f.events.event_date).localeCompare(p.f.events.event_date) || q.f.id - p.f.id);
    };
    const summary = (hits, rung) => {
      const s = hits.filter(h => h.sided);
      const t = tally(hits);
      t.rung = rung; t.sided = s.length;
      t.aWon = s.filter(h => h.f.winner_id === h.asA.id).length;
      t.bWon = s.length - t.aWon;
      return t;
    };

    const exactHits = at(LADDER[0]);
    let wideHits = exactHits, rung = LADDER[0];
    for (let i = 1; i < LADDER.length && wideHits.length < WIDE_TARGET; i++) { rung = LADDER[i]; wideHits = at(rung); }
    const exactIds = new Set(exactHits.map(h => h.f.id));
    return {
      ok: true, all, A, B,
      exact: summary(exactHits, LADDER[0]),
      wide: summary(wideHits, rung),
      base: tally(all),
      list: exactHits.concat(wideHits.filter(h => !exactIds.has(h.f.id))).slice(0, LIST_N * 2)
        .map(h => Object.assign({ exact: exactIds.has(h.f.id) }, h)),
    };
  }

  // One fighter's own record against people built like today's opponent.
  const TYPE_RUNG = { ht: 1, reach: 2, age: null, stance: true };
  function versusType(all, me, opp, fightDate) {
    const T = body(opp, fightDate);
    if (!T || T.ht == null) return null;
    const hits = [];
    (all || []).forEach(f => {
      const other = f.fa.id === me.id ? f.fb : f.fb.id === me.id ? f.fa : null;
      if (!other || other.id === opp.id) return;
      if (fits(T, body(other, f.events.event_date), TYPE_RUNG)) hits.push({ f, name: other.name, id: other.id, won: f.winner_id === me.id });
    });
    hits.sort((p, q) => q.f.events.event_date.localeCompare(p.f.events.event_date));
    return { w: hits.filter(h => h.won).length, l: hits.filter(h => !h.won).length, hits };
  }

  // Style against style, every weight, same sex. null when either is unlisted.
  function styles(rows, a, b, o) {
    const ga = styleGroup(a.fighting_style), gb = styleGroup(b.fighting_style);
    if (!ga || !gb) return null;
    const want = [ga, gb].sort().join();
    const hits = pool(rows, o.today, { excludeFightId: o.fightId, sex: sexOf(a, b, o.weightClass) })
      .filter(f => [styleGroup(f.fa.fighting_style), styleGroup(f.fb.fighting_style)].sort().join() === want);
    if (hits.length < MIN_STYLE) return null;
    const t = tally(hits);
    t.ga = ga; t.gb = gb;
    t.grapplerWon = ga === gb ? null : hits.filter(f =>
      styleGroup((f.winner_id === f.fa.id ? f.fa : f.fb).fighting_style) === 'grappler').length;
    return t;
  }

  // Earlier meetings and shared opponents, from the two fight lists the page
  // already has (fight-lab.js::completedFights, newest first).
  const otherId = (f, id) => f.fighter_a_id === id ? f.fighter_b_id : f.fighter_a_id;
  function meetings(compA, aId, bId) { return (compA || []).filter(c => otherId(c.f, aId) === bId); }
  function shared(compA, compB, aId, bId) {
    const byOpp = {};
    (compB || []).forEach(c => { const id = otherId(c.f, bId); if (id != null && id !== aId) (byOpp[id] = byOpp[id] || []).push(c); });
    const seen = new Set(), out = [];
    (compA || []).forEach(c => {
      const id = otherId(c.f, aId);
      if (id == null || !byOpp[id] || seen.has(id)) return;
      seen.add(id);
      out.push({ id, name: c.f.fighter_a_id === aId ? c.f.fighter_b_name : c.f.fighter_a_name,
        a: compA.filter(x => otherId(x.f, aId) === id), b: byOpp[id] });
    });
    return out;
  }

  // ---- words ---------------------------------------------------------------
  const inches = v => v + ' inch' + (v === 1 ? '' : 'es');
  function rungWords(r) {
    const size = r.ht === r.reach ? 'within ' + inches(r.ht) + ' in height and reach'
      : 'within ' + inches(r.ht) + ' in height and ' + inches(r.reach) + ' in reach';
    return size + (r.stance ? ', same stances' : ', any stance') + (r.age != null ? ', within ' + r.age + ' years in age' : ', any age');
  }

  // h: { esc, last, date, height, reach, fighterUrl, resultFor, shortMethod }
  function html(x, h) {
    const e = h.esc, la = e(h.last(x.a.name)), lb = e(h.last(x.b.name));
    const link = p => p.id != null ? '<a href="' + h.fighterUrl(p.id) + '">' + e(p.name) + '</a>' : e(p.name);
    const how = f => [h.shortMethod(f.method), f.end_round ? 'Round ' + f.end_round : ''].filter(Boolean).join(', ');
    const WORD = { W: 'Won', L: 'Lost', D: 'Draw', NC: 'No contest' };
    const chip = r => '<span class="chip ' + r + '" aria-label="' + WORD[r] + '">' + r + '</span>';
    const block = (title, sub, inner) => '<section class="sub"><h3>' + title + '</h3>' + (sub ? '<div class="sub-sub">' + sub + '</div>' : '') + inner + '</section>';
    let out = '';

    // Earlier meetings
    if (x.formOk) {
      out += x.meetings.length
        ? block('They have fought before', '', '<div class="sf-box">' + x.meetings.map(c => {
            const r = h.resultFor(c.f, x.a.id);
            const line = r === 'W' ? la + ' beat ' + lb : r === 'L' ? lb + ' beat ' + la : r === 'D' ? 'Draw' : 'No contest';
            return '<div class="sf-row"><div class="sf-t">' + line + '</div><div class="sf-s">' + e(how(c.f)) + ' · ' + e(h.date(c.e.event_date)) + '</div></div>';
          }).join('') + '</div>')
        : '<div class="sf-first">First time these two meet in the UFC.</div>';
    }

    const m = x.match;
    if (!x.poolOk) out += '<div class="empty">Past fights didn’t load. Try refreshing.</div>';
    else if (!m || !m.ok) {
      out += '<div class="empty">' + (m && m.reason === 'no_height'
        ? 'We don’t have a height for both fighters, so we can’t find similar fights.'
        : 'We can’t match past fights at this weight.') + '</div>';
    } else if (!m.wide.n) {
      out += '<div class="empty">No past UFC fight at this weight looks like this one.</div>';
    } else {
      const spec = (p, isWinner, who) => '<div class="sf-f ' + who + '"><div class="sf-like">Built like ' + (who === 'a' ? la : lb) + '</div>' +
        '<div class="sf-n">' + link(p) + (isWinner ? ' <b class="sf-w">Won</b>' : '') + '</div>' +
        '<div class="sf-s">' + e([p.ht ? h.height(p.ht) : '', p.reach ? h.reach(p.reach) + ' reach' : '', p.stance || '', p.age ? 'age ' + Math.floor(p.age) : ''].filter(Boolean).join(' · ')) + '</div></div>';
      const card = c => '<div class="sf-card"><div class="sf-top"><span>' + e(how(c.f)) + ' · ' + e(h.date(c.f.events.event_date)) + '</span>' +
        (c.exact ? '<span class="sf-tag">Dead-on</span>' : '') + '</div><div class="sf-pair">' +
        spec(c.asA, c.f.winner_id === c.asA.id, 'a') + spec(c.asB, c.f.winner_id === c.asB.id, 'b') + '</div></div>';
      const more = m.list.slice(LIST_N);
      out += block('Closest past fights', 'Same weight, closest in height, reach, stance and age. Ages are from fight night.',
        '<div class="sf-list">' + m.list.slice(0, LIST_N).map(card).join('') + '</div>' +
        (more.length ? '<details class="sf-more"><summary>Show ' + more.length + ' more</summary><div class="sf-list">' + more.map(card).join('') + '</div></details>' : ''));

      // Dead-on, wider and everyone at this weight, side by side.
      const E = m.exact, W = m.wide, D = m.base;
      const widened = W.rung !== E.rung;
      const cell = (k, tot, show) => show === false || !tot ? '<td class="na">—</td>'
        : '<td><b>' + (tot < 10 ? k + ' of ' + tot : Math.round(k / tot * 100) + '%') + '</b>' + (tot < 10 ? '' : '<span>' + k + ' of ' + tot + '</span>') + '</td>';
      const row = (lbl, f) => '<tr><th>' + lbl + '</th>' + (E.n ? f(E, 'e') : '') + (widened ? f(W, 'w') : '') + f(D, 'd') + '</tr>';
      const sideOk = (t, w) => w === 'd' ? false : w === 'w' ? t.sided >= MIN_SIDED : t.sided > 0;
      const anySide = sideOk(E, 'e') && E.n > 0 || (widened && sideOk(W, 'w'));
      const cls = e(String(x.weightClass || '').toLowerCase());
      out += block('How those fights went', '',
        '<div class="sf-box"><table class="sf-tab"><thead><tr><th></th>' +
        (E.n ? '<th>Dead-on<span>' + E.n + (E.n === 1 ? ' fight' : ' fights') + '</span></th>' : '') +
        (widened ? '<th>Close<span>' + W.n + ' fights</span></th>' : '') +
        '<th>All ' + cls + 's<span>' + D.n + ' fights</span></th></tr></thead><tbody>' +
        (anySide ? row('Built like ' + la + ' won', (t, w) => cell(t.aWon, t.sided, sideOk(t, w))) +
                   row('Built like ' + lb + ' won', (t, w) => cell(t.bWon, t.sided, sideOk(t, w))) : '') +
        row('Knockout', t => cell(t.ko, t.n)) + row('Submission', t => cell(t.sub, t.n)) + row('Decision', t => cell(t.dec, t.n)) +
        row('Past 2.5 rounds', t => cell(t.over, t.overN)) +
        '</tbody></table></div>' +
        '<div class="foot-note">' + (E.n ? 'Dead-on: ' + rungWords(E.rung) + '. ' : 'No dead-on match on file. ') +
        (widened ? 'Close: ' + rungWords(W.rung) + '. ' : '') +
        (anySide ? 'Fights that fit both ways are left out of the “won” rows. ' : 'These two are built too much alike to say which side won. ') +
        (m.A.reach == null || m.B.reach == null ? 'We don’t have a reach for ' + (m.A.reach == null ? la : lb) + ', so we skipped it. ' : '') +
        'UFC fights since 2005. Small numbers can swing a lot. This is history, not a pick.</div>');
    }

    // Each fighter against the other's body type
    const vt = (v, me, them) => !v || !v.hits.length ? '' :
      '<div class="sf-row"><div class="sf-t">' + me + ' vs fighters built like ' + them + ': ' + v.w + '-' + v.l + '</div>' +
      v.hits.slice(0, 4).map(q => '<div class="sf-line">' + chip(q.won ? 'W' : 'L') + '<span>' + link(q) + ' <i>' + e(how(q.f)) + ', ' + e(q.f.events.event_date.slice(0, 4)) + '</i></span></div>').join('') +
      (v.hits.length > 4 ? '<div class="sf-s">and ' + (v.hits.length - 4) + ' more</div>' : '') + '</div>';
    const vv = vt(x.vsA, la, lb) + vt(x.vsB, lb, la);
    if (vv) out += block('Have they faced this body type?', 'Same stance, within 1 inch in height and 2 inches in reach, at this weight.', '<div class="sf-box">' + vv + '</div>');

    // Style against style
    const s = x.styles;
    if (s) {
      const pct = k => Math.round(k / s.n * 100) + '%';
      const head = s.ga === s.gb ? 'Two ' + s.ga + 's' : 'Striker vs grappler';
      out += block(head, la + ' is listed as ' + e(x.a.fighting_style) + ', ' + lb + ' as ' + e(x.b.fighting_style) + ' on UFC.com.',
        '<div class="sf-box"><div class="sf-row"><div class="sf-t">' +
        (s.grapplerWon != null ? 'Grapplers won ' + s.grapplerWon + ', strikers won ' + (s.n - s.grapplerWon) : s.n + ' past fights') + '</div>' +
        '<div class="sf-s">' + pct(s.ko) + ' ended by knockout, ' + pct(s.sub) + ' by submission, ' + pct(s.dec) + ' by decision. ' +
        'From ' + s.n + ' UFC fights at every weight where UFC.com lists both styles.</div></div></div>');
    }

    // Shared opponents
    if (x.formOk && x.shared.length) {
      const res = (list, id) => list.map(c => { const r = h.resultFor(c.f, id);
        return '<div class="sf-line">' + chip(r) + '<span><i>' + e(how(c.f)) + ', ' + e(c.e.event_date.slice(0, 4)) + '</i></span></div>'; }).join('');
      out += block('Opponents they share', '', '<div class="sf-box">' + x.shared.slice(0, 6).map(o =>
        '<div class="sf-row"><div class="sf-t">' + link(o) + '</div><div class="sf-pair"><div><div class="sf-like">' + la + '</div>' + res(o.a, x.a.id) +
        '</div><div><div class="sf-like">' + lb + '</div>' + res(o.b, x.b.id) + '</div></div></div>').join('') + '</div>');
    }
    return out;
  }

  const api = { SINCE, WIDE_TARGET, MIN_SIDED, LADDER, STRIKING, GRAPPLING, styleGroup, ageOn, body, sexOf, fits, gap, kind,
                pastTwoAndAHalf, pool, match, versusType, styles, meetings, shared, rungWords, html };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else window.cflSimilar = api;
})();
