/* ==========================================================================
   brief.js — what a Fight Intelligence brief is, and what may go in one.

   PLAIN ENGLISH: a brief is one page per card that a commentator or a serious
   fan can read before the event. For every fight it has two clearly separate
   parts:

     MEASURED   numbers somebody else recorded, each one named with its source
                (UFCStats for the fighters, CFL's own captures of sportsbook
                prices for the market) and its sample size or capture time.
     READING    what CFL makes of those numbers. Interpretation. Labelled as
                such, and built only from the measured part above it.

   and, when a person has written one, a STORYLINE — a human note, signed and
   dated. This file never writes a storyline. If nobody wrote one, the brief
   says so.

   THE RULES THIS FILE HOLDS
     1. Nothing is invented. compose() only arranges rows it is handed; a
        missing number is left out, never estimated.
     2. Every measured line names its source. validate() refuses one that
        does not.
     3. A brief always carries its sources and its limitations, and they are
        public — a reader sees them BEFORE paying.
     4. No pick, no predicted winner, no "edge", no claim about profit.
        validate() refuses the words.
     5. The market baseline is CFL's first broad capture. It is never called
        an opening line: CFL has never observed one (D-012).
     6. The SAMPLE is one whole section, not a teaser sentence. Free readers
        get real research.
     7. Every line carries one of four labels (R.LABELS): a statistic taken
        as published, a figure CFL calculated (with the method), CFL's
        reading, or somebody else's report. There is a fifth kind of line, a
        prediction, and a brief contains none.
     8. A talking point is a plain restatement of a figure already in the
        section. It points at the block it came from, every number in it must
        be in that block, and validate() refuses forecast or quality words.

   Pure: no network, no database, no clock (compose takes `now`). Shared by
   brief.html and build/publish-brief.js.
   ========================================================================== */
(function () {
  'use strict';

  const R = {};

  R.SOURCES = {
    ufcstats: { id: 'ufcstats', name: 'UFCStats',
      what: 'Fighter records and career statistics, as published by UFCStats and collected by CFL\'s scraper.' },
    odds: { id: 'odds', name: 'Sportsbook prices (The Odds API)',
      what: 'Prices CFL captured from sportsbooks on its own schedule. Captures, not live quotes.' },
    ufc: { id: 'ufc', name: 'UFC.com event page',
      what: 'The official bout list: who is fighting whom, at what weight, on which part of the card.' },
    reports: { id: 'reports', name: 'Published reports',
      what: 'News outlets and Wikipedia, named and linked on each line. CFL did not witness these and repeats them as reported.' },
    factor: { id: 'factor', name: 'CFL Factor Lab',
      what: 'CFL\'s own tests of which statistics have gone with winning, scored fight by fight.' }
  };

  R.LIMITATIONS = [
    'Prices are the last ones CFL captured, not live quotes. Check the sportsbook before acting on anything here.',
    'Movement is measured from CFL\'s first broad capture of a fight, across the sportsbooks quoting at both ends. CFL has never seen a sportsbook\'s opening line and does not claim to.',
    'Statistics describe fights that already happened. A measurable advantage is not a forecast, and nothing here is added up into one.',
    'This brief does not name a winner and is not betting advice.',
    'A fighter with no UFC fights on record has no UFC statistics. Where that is the case the brief says so instead of filling the gap.',
    'Fighter records are counted from the fight results CFL holds from UFC events, which can include Dana White\'s Contender Series. They are not a fighter\'s whole professional record.',
    'Career rates (strikes a minute, takedowns, takedown defence) are refreshed on CFL\'s schedule, not after every fight. Each one carries the date it was last refreshed, and they are left out for a fighter with fewer than three fights on record.',
    'Developments are things other people reported. Each names who reported it and links to it. CFL has not confirmed them independently, and a card can change after this brief was written.',
    'Storylines are written by a person and are opinion. Where none has been written, none is shown.'
  ];

  // Added when a brief carries the fight-history blocks.
  R.HISTORY_LIMITATIONS = [
    'Recent form, opposition records, round data and late-round figures count only the fights CFL holds from UFC events. A fighter\'s bouts elsewhere are not in them.',
    'Round-by-round figures come from small numbers of rounds. Each one shows how many rounds or fights are behind it, and is left out when there are too few.',
    'An opponent\'s record going into a fight is a count of wins and losses. It does not measure how good that opponent was.',
    'Talking points restate figures printed in the same section. They are not reasons to expect a result.'
  ];

  // Words a brief may not contain, anywhere. "edge" is refused as a betting
  // claim ("an edge", "betting edge"), not as the plain word for a physical
  // difference: the public matchup notes say "a raw reach edge does not
  // survive controlling for the betting line", which is the opposite claim. Same spirit as
  // tests/no-model-on-public-surfaces.test.js and COPY_STYLE.md.
  R.BANNED = [/\bpicks?\b/i, /\blocks?\b/i, /\bbest bets?\b/i, /\b(an|betting|value|market|model|our|your) edge\b/i, /\bedge of \d/i, /\bvalue (bet|play|alert)\b/i,
              /\bwill win\b/i, /\bguaranteed?\b/i, /\bsharp money\b/i, /\bfade\b/i, /\bopening line\b/i,
              /\bsince open\b/i, /\bprofit\b/i, /\bunits?\b/i, /\bour model\b/i];

  function num(v) { return (v === null || v === undefined || v === '' || !isFinite(+v)) ? null : +v; }
  function pct(p) { return Math.round(p * 100) + '%'; }
  function american(a) { const n = num(a); return n === null ? null : (n > 0 ? '+' + n : String(n)); }
  function fact(text, source, extra) { return Object.assign({ text: text, source: source }, extra || {}); }
  // The two kinds of measured line. `verified` is a figure taken as its source
  // published it; `calculated` is CFL arithmetic on source figures, and always
  // says how it was done.
  function verified(text, source, extra) { return fact(text, source, Object.assign({ kind: 'verified' }, extra || {})); }
  function calculated(text, source, method, extra) { return fact(text, source, Object.assign({ kind: 'calculated', method: method }, extra || {})); }

  R.FORMAT = 2;
  R.LABELS = {
    verified: { id: 'verified', name: 'VERIFIED STATISTIC', what: 'A figure taken as its source published it. CFL did not change it.' },
    calculated: { id: 'calculated', name: 'CALCULATED METRIC', what: 'CFL arithmetic on source figures: a count, a rate, a gap. The method is stated beside it.' },
    reading: { id: 'reading', name: 'EDITORIAL READING', what: 'What CFL makes of the figures. Neutral interpretation, built only from numbers printed in the same section.' },
    reported: { id: 'reported', name: 'REPORTED BY OTHERS', what: 'Something another outlet reported, named and linked. CFL has not confirmed it.' }
  };
  R.NO_PREDICTIONS = 'There is a fifth kind of line, a PREDICTION. This brief contains none: no winner is named, no chance of winning is given by CFL, and nothing here is betting advice.';

  R.METHODS = {
    record: 'Counted by CFL from the completed fights it holds from UFC events dated before this card. Not a whole professional record.',
    layoff: 'Days between the date of the last fight on record and the date of this card.',
    age: 'Worked out from the date of birth UFCStats publishes.',
    absent: 'A count of zero: CFL holds no completed fight for this fighter at a UFC event dated before this card.',
    thin: 'A rule, not a figure: under ' + 3 + ' fights on record, rates are not printed.',
    consensus: 'For each sportsbook CFL removes the bookmaker\'s margin from its two prices, then takes the middle value across the sportsbooks.',
    movement: 'The change in that middle value between CFL\'s first broad capture and its latest one, using only the sportsbooks that quoted at both.',
    spread: 'The gap between the highest and the lowest sportsbook, after the margin is removed from each.',
    refused: 'A rule, not a figure: CFL does not print a movement number it cannot stand behind.'
  };

  R.stampUtc = function (iso) {
    const t = Date.parse(iso);
    if (!isFinite(t)) return null;
    return new Date(t).toISOString().replace('T', ' ').slice(0, 16) + ' UTC';
  };

  function ufcRecord(f) {
    const w = num(f.ufc_wins), l = num(f.ufc_losses), d = num(f.ufc_draws);
    if (w === null || l === null) return null;
    return { fights: w + l + (d || 0), text: w + '-' + l + (d ? '-' + d : '') };
  }

  /* ----------------------------------------------------------------------
     measuredFighter — the UFCStats lines for one corner. Only what is there.
     ---------------------------------------------------------------------- */
  R.MIN_FIGHTS_FOR_RATES = 3;

  function dayUtc(v) { const t = Date.parse(v); return isFinite(t) ? new Date(t).toISOString().slice(0, 10) : null; }
  function daysBetween(a, b) { return Math.round((Date.parse(b) - Date.parse(a)) / 86400000); }

  // `eventDate` is the card's date. With it, the last-fight line says how long
  // the fighter has been out; without it, the line is left out rather than
  // measured against today.
  R.measuredFighter = function (f, eventDate) {
    const out = [];
    if (!f) return out;
    const rec = ufcRecord(f);
    const last = f.last_fight && dayUtc(f.last_fight.date) ? f.last_fight : null;
    if (!rec || rec.fights === 0) {
      out.push(calculated('CFL has no completed fight on record for ' + f.name + ' at a UFC event, so there are no UFC statistics to show.', 'ufcstats', R.METHODS.absent));
      return out;
    }
    const n = { sample: rec.fights + ' fight' + (rec.fights === 1 ? '' : 's') + ' on record' };
    const noWinner = num(f.ufc_no_winner);
    out.push(calculated(f.name + ' is ' + rec.text + ' in the fights CFL has on record from UFC events' +
      (noWinner ? ', plus ' + noWinner + ' with no winner recorded.' : '.'), 'ufcstats', R.METHODS.record, n));
    if (last) {
      const gap = eventDate && dayUtc(eventDate) ? daysBetween(dayUtc(last.date), dayUtc(eventDate)) : null;
      out.push(calculated(f.name + ' last fought on ' + dayUtc(last.date) +
        (last.opponent ? (last.result === 'won' ? ': a win over ' : last.result === 'lost' ? ': a loss to ' : ': no winner recorded, against ') + last.opponent : '') +
        (last.method ? ' (' + last.method + (num(last.round) !== null ? ', round ' + num(last.round) : '') + ')' : '') +
        (gap !== null && gap >= 0 ? '. That is ' + gap + ' days before this card.' : '.'), 'ufcstats', R.METHODS.layoff,
        gap !== null ? { days_out: gap } : null));
    }
    if (num(f.age) !== null) out.push(calculated(f.name + ' is ' + num(f.age) + '.', 'ufcstats', R.METHODS.age));
    if (num(f.reach_in) !== null) out.push(verified(f.name + '\'s reach is ' + num(f.reach_in) + ' inches.', 'ufcstats'));
    if (f.stance) out.push(verified(f.name + ' fights ' + String(f.stance).toLowerCase() + '.', 'ufcstats'));
    if (rec.fights < R.MIN_FIGHTS_FOR_RATES) {
      out.push(calculated('Career rates are left out for ' + f.name + ': fewer than ' + R.MIN_FIGHTS_FOR_RATES +
        ' fights on record is too little to rest a rate on.', 'ufcstats', R.METHODS.thin, n));
      return out;
    }
    const asOf = dayUtc(f.stats_as_of);
    const stale = asOf && last && Date.parse(dayUtc(last.date)) > Date.parse(asOf);
    const r = { sample: 'career rate' + (asOf ? ', last refreshed ' + asOf + (stale ? ' (before the last fight above)' : '') : '') };
    if (num(f.slpm) !== null) out.push(verified(f.name + ' lands ' + num(f.slpm).toFixed(1) + ' significant strikes a minute.', 'ufcstats', r));
    if (num(f.sapm) !== null) out.push(verified(f.name + ' absorbs ' + num(f.sapm).toFixed(1) + ' significant strikes a minute.', 'ufcstats', r));
    if (num(f.td_avg) !== null) out.push(verified(f.name + ' averages ' + num(f.td_avg).toFixed(1) + ' takedowns per 15 minutes.', 'ufcstats', r));
    if (num(f.td_def) !== null) out.push(verified(f.name + ' stops ' + Math.round(num(f.td_def)) + '% of takedowns attempted on them.', 'ufcstats', r));
    return out;
  };

  /* ----------------------------------------------------------------------
     measuredMarket — the market lines for one fight, from one row of
     v_fight_market_movement. A refusal is stated, never papered over.
     ---------------------------------------------------------------------- */
  R.measuredMarket = function (fight, m) {
    const out = [];
    const pA = m ? num(m.market_p_a) : null;
    if (pA === null) {
      out.push(calculated('CFL has not captured a two-sided price for this fight yet.', 'odds', 'A count of zero: no capture holds a price on both fighters.'));
      return out;
    }
    const books = num(m.book_count);
    const as = R.stampUtc(m.last_updated);
    const cap = { as_of: m.last_updated || null };
    const favA = pA >= 0.5;
    const fav = favA ? fight.fighter_a_name : fight.fighter_b_name;
    out.push(calculated('Across ' + (books === null ? 'the' : books) + ' sportsbook' + (books === 1 ? '' : 's') +
      ', with the bookmaker\'s margin removed, the market puts ' + fav + ' at ' + pct(favA ? pA : 1 - pA) +
      (as ? ' (captured ' + as + ').' : '.'), 'odds', R.METHODS.consensus, cap));
    [['a', fight.fighter_a_name], ['b', fight.fighter_b_name]].forEach(function (side) {
      const price = american(m['best_american_' + side[0]]), book = m['best_book_' + side[0]];
      if (price && book) out.push(verified('Best captured price on ' + side[1] + ': ' + price + ' at ' + book + '.', 'odds', cap));
    });
    const move = num(m.movement_pts_a), matched = num(m.matched_book_count);
    const base = dayUtc(m.baseline_at);
    const since = 'CFL\'s first broad capture' + (base ? ' on ' + base : '');
    const sameCapture = m.baseline_at && m.last_updated && Date.parse(m.baseline_at) === Date.parse(m.last_updated);
    if (m.movement_withheld) {
      // A figure CFL does not trust is not printed. The reason is.
      out.push(calculated(String(m.movement_withheld), 'odds', R.METHODS.refused, cap));
    } else if (sameCapture) {
      out.push(calculated('No movement figure yet: CFL first captured this fight across three sportsbooks' +
        (base ? ' on ' + base : '') + ', and there is no later capture to compare it with.', 'odds', R.METHODS.refused, cap));
    } else if (move === null) {
      out.push(calculated('No movement figure: fewer than three sportsbooks have quoted this fight at both ends of the comparison.', 'odds', R.METHODS.refused, cap));
    } else if (Math.abs(move) < 0.5) {
      out.push(calculated('The market has barely moved since ' + since + ' (' + matched + ' sportsbooks compared).', 'odds', R.METHODS.movement, cap));
    } else {
      out.push(calculated('The market has moved ' + Math.abs(move).toFixed(1) + ' points toward ' +
        (move > 0 ? fight.fighter_a_name : fight.fighter_b_name) + ' since ' + since + ' (' +
        matched + ' sportsbooks compared).', 'odds', R.METHODS.movement, cap));
    }
    const spread = num(m.book_spread_pts);
    if (spread !== null && books !== null && books >= 2) {
      out.push(calculated('Sportsbooks disagree by ' + spread.toFixed(1) + ' points on this fight.', 'odds', R.METHODS.spread, cap));
    }
    return out;
  };

  /* ======================================================================
     THE FIGHT-HISTORY BLOCKS

     Everything below is worked out from three lists of rows the caller read
     BEFORE the card: `history` (completed fights of the card's fighters),
     `rounds` (round-by-round totals for those fights) and `oppHistory`
     (completed fights of their recent opponents). profile() does the
     arithmetic and returns plain numbers; blocksFor() turns them into the
     tables and sentences a reader sees. Nothing here estimates: a figure with
     too little behind it is replaced by a sentence that says so.
     ====================================================================== */
  R.LAST_N = 5;               // "recent" means the last five fights on record
  R.MIN_R3_FIGHTS = 3;        // late-round pace needs three fights that got there
  R.MIN_ROUND_SECONDS = 60;   // a round under a minute is too short to rate
  R.NOT_ENOUGH = 'Not enough fights on record';

  function clockSeconds(t) {
    const m = /^(\d+):(\d\d)$/.exec(String(t || ''));
    return m ? (+m[1]) * 60 + (+m[2]) : null;
  }
  // How long each round of a fight really lasted. Every round before the last
  // went the full five minutes; the last one ended at the recorded time.
  R.roundSeconds = function (fight, roundNumber) {
    const end = num(fight.end_round), last = clockSeconds(fight.end_time);
    if (end === null || last === null || roundNumber > end) return null;
    return roundNumber < end ? 300 : last;
  };
  function methodGroup(method) {
    const m = String(method || '');
    if (/^(KO\/TKO|TKO)/i.test(m)) return 'ko';
    if (/^Submission/i.test(m)) return 'sub';
    if (/^Decision/i.test(m)) return 'dec';
    return 'other';
  }
  function resultOf(h, id) { return h.winner_id == null ? 'none' : (h.winner_id === id ? 'won' : 'lost'); }
  const RESULT_WORD = { won: 'Win', lost: 'Loss', none: 'No winner recorded' };
  function byDateDesc(x, y) { return Date.parse(y.event_date) - Date.parse(x.event_date) || y.id - x.id; }
  function round2(v) { return Math.round(v * 100) / 100; }
  function monthsBefore(day, months) {
    const d = new Date(day + 'T00:00:00Z');
    d.setUTCMonth(d.getUTCMonth() - months);
    return d.getTime();
  }

  // A fighter's wins and losses in the fights on record dated before `before`.
  R.recordBefore = function (fighterId, allFights, before) {
    const cut = Date.parse(before), seen = {};
    let w = 0, l = 0, nw = 0;
    (allFights || []).forEach(function (h) {
      if (seen[h.id] || !h.method || !(Date.parse(h.event_date) < cut)) return;
      if (h.fighter_a_id !== fighterId && h.fighter_b_id !== fighterId) return;
      seen[h.id] = true;
      const r = resultOf(h, fighterId);
      if (r === 'won') w++; else if (r === 'lost') l++; else nw++;
    });
    return { wins: w, losses: l, no_winner: nw, text: w + '-' + l + (nw ? ' (' + nw + ' with no winner)' : '') };
  };

  /* ----------------------------------------------------------------------
     profile — the numbers for one fighter. `data` is { history, rounds,
     oppHistory }; only fights dated before `eventDate` are used, whatever
     the caller passed.
     ---------------------------------------------------------------------- */
  R.profile = function (fighterId, data, eventDate) {
    const cut = Date.parse(dayUtc(eventDate));
    const mine = (data.history || []).filter(function (h) {
      return (h.fighter_a_id === fighterId || h.fighter_b_id === fighterId) && h.method && Date.parse(h.event_date) < cut;
    }).sort(byDateDesc);
    const all = (data.history || []).concat(data.oppHistory || []);
    const roundsBy = {};
    (data.rounds || []).forEach(function (r) { (roundsBy[r.fight_id] = roundsBy[r.fight_id] || []).push(r); });
    const p = { fighter_id: fighterId, fights: mine.length };
    if (!mine.length) return p;

    // 1. Recent form.
    p.last = mine.slice(0, R.LAST_N).map(function (h) {
      const isA = h.fighter_a_id === fighterId, oppId = isA ? h.fighter_b_id : h.fighter_a_id;
      return { fight_id: h.id, date: dayUtc(h.event_date), opponent: isA ? h.fighter_b_name : h.fighter_a_name, opponent_id: oppId,
               result: resultOf(h, fighterId), method: h.method, round: num(h.end_round), time: h.end_time || null,
               opp_record: oppId ? R.recordBefore(oppId, all, h.event_date) : null };
    });
    const first = resultOf(mine[0], fighterId);
    let run = 0;
    for (let i = 0; i < mine.length && resultOf(mine[i], fighterId) === first; i++) run++;
    p.streak = { result: first, n: run };
    p.days_out = daysBetween(dayUtc(mine[0].event_date), dayUtc(eventDate));
    const since = monthsBefore(dayUtc(eventDate), 24);
    p.fights_24m = mine.filter(function (h) { return Date.parse(h.event_date) >= since; }).length;
    // The gap before each recent fight, to say whether this layoff is the longest of them.
    p.prior_gaps = [];
    for (let i = 0; i < Math.min(R.LAST_N, mine.length - 1); i++) {
      p.prior_gaps.push(daysBetween(dayUtc(mine[i + 1].event_date), dayUtc(mine[i].event_date)));
    }

    // 2. Strength of opposition: the recent opponents' records going in, added up.
    p.opposition = { opponents: p.last.length, wins: 0, losses: 0, debuts: 0 };
    p.last.forEach(function (r) {
      if (!r.opp_record) return;
      p.opposition.wins += r.opp_record.wins; p.opposition.losses += r.opp_record.losses;
      if (r.opp_record.wins + r.opp_record.losses + r.opp_record.no_winner === 0) p.opposition.debuts++;
    });

    // 3 to 5 need round rows. Each row is read from this fighter's side.
    function side(h, r) {
      const isA = h.fighter_a_id === fighterId;
      return { landed: num(r[isA ? 'a_sig_str_landed' : 'b_sig_str_landed']) || 0, absorbed: num(r[isA ? 'b_sig_str_landed' : 'a_sig_str_landed']) || 0,
               td: num(r[isA ? 'a_td_landed' : 'b_td_landed']) || 0, ctrl: num(r[isA ? 'a_ctrl_seconds' : 'b_ctrl_seconds']) || 0,
               ctrl_against: num(r[isA ? 'b_ctrl_seconds' : 'a_ctrl_seconds']) || 0 };
    }
    function complete(h) {     // every round of the fight is on file, with a clock
      const rs = roundsBy[h.id] || [], end = num(h.end_round);
      if (end === null || clockSeconds(h.end_time) === null || rs.length !== end) return false;
      for (let n = 1; n <= end; n++) if (!rs.some(function (r) { return r.round_number === n; })) return false;
      return true;
    }
    p.fights_with_rounds = mine.filter(complete).length;

    // 3. Tendencies over the last N fights.
    const recent = mine.slice(0, R.LAST_N).filter(complete);
    if (mine.length >= R.MIN_FIGHTS_FOR_RATES && recent.length >= R.MIN_FIGHTS_FOR_RATES) {
      const t = { landed: 0, absorbed: 0, td: 0, ctrl: 0, ctrl_against: 0, seconds: 0 };
      recent.forEach(function (h) {
        roundsBy[h.id].forEach(function (r) {
          const x = side(h, r);
          t.landed += x.landed; t.absorbed += x.absorbed; t.td += x.td; t.ctrl += x.ctrl; t.ctrl_against += x.ctrl_against;
          t.seconds += R.roundSeconds(h, r.round_number);
        });
      });
      if (t.seconds > 0) {
        p.tendencies = { fights: recent.length, minutes: Math.round(t.seconds / 6) / 10,
          landed_per_min: round2(t.landed / (t.seconds / 60)), absorbed_per_min: round2(t.absorbed / (t.seconds / 60)),
          td_per_15: Math.round(t.td / (t.seconds / 900) * 10) / 10,
          control_share_pct: Math.round(t.ctrl / t.seconds * 100), controlled_share_pct: Math.round(t.ctrl_against / t.seconds * 100),
          totals: { landed: t.landed, absorbed: t.absorbed, takedowns: t.td, control_seconds: t.ctrl, controlled_seconds: t.ctrl_against, seconds: t.seconds } };
      }
    }

    // 4. Round by round, over every fight on record with its rounds on file.
    const withRounds = mine.filter(complete);
    if (mine.length >= R.MIN_FIGHTS_FOR_RATES && withRounds.length >= R.MIN_FIGHTS_FOR_RATES) {
      const bucket = function () { return { rounds: 0, landed: 0, absorbed: 0 }; };
      const b = { r1: bucket(), r2: bucket(), r3: bucket() };
      withRounds.forEach(function (h) {
        roundsBy[h.id].forEach(function (r) {
          const k = r.round_number === 1 ? 'r1' : r.round_number === 2 ? 'r2' : 'r3', x = side(h, r);
          b[k].rounds++; b[k].landed += x.landed; b[k].absorbed += x.absorbed;
        });
      });
      p.by_round = { fights: withRounds.length };
      ['r1', 'r2', 'r3'].forEach(function (k) {
        p.by_round[k] = b[k].rounds ? { rounds: b[k].rounds, landed_avg: Math.round(b[k].landed / b[k].rounds * 10) / 10,
                                         absorbed_avg: Math.round(b[k].absorbed / b[k].rounds * 10) / 10 } : { rounds: 0 };
      });
    }

    // 5. Late rounds and durability.
    p.reached_r3 = mine.filter(function (h) { return num(h.end_round) !== null && num(h.end_round) >= 3; }).length;
    const long = withRounds.filter(function (h) {
      return num(h.end_round) >= 3 && R.roundSeconds(h, 3) >= R.MIN_ROUND_SECONDS && R.roundSeconds(h, 1) >= R.MIN_ROUND_SECONDS;
    });
    if (long.length >= R.MIN_R3_FIGHTS) {
      let l1 = 0, s1 = 0, l3 = 0, s3 = 0;
      long.forEach(function (h) {
        roundsBy[h.id].forEach(function (r) {
          if (r.round_number === 1) { l1 += side(h, r).landed; s1 += R.roundSeconds(h, 1); }
          if (r.round_number === 3) { l3 += side(h, r).landed; s3 += R.roundSeconds(h, 3); }
        });
      });
      const r1 = l1 / (s1 / 60), r3 = l3 / (s3 / 60);
      p.late = { fights: long.length, r1_per_min: round2(r1), r3_per_min: round2(r3), r3_vs_r1_pct: r1 > 0 ? Math.round(r3 / r1 * 100) : null };
    }
    const lost = mine.filter(function (h) { return resultOf(h, fighterId) === 'lost'; });
    const won = mine.filter(function (h) { return resultOf(h, fighterId) === 'won'; });
    const split = function (list) {
      const o = { ko: 0, sub: 0, dec: 0, other: 0 };
      list.forEach(function (h) { o[methodGroup(h.method)]++; });
      return o;
    };
    p.losses = Object.assign({ total: lost.length }, split(lost));
    p.losses.stopped = p.losses.ko + p.losses.sub;
    p.wins = Object.assign({ total: won.length }, split(won));
    p.no_winner = mine.length - won.length - lost.length;
    const kdRows = mine.filter(function (h) { return num(h.a_kd) !== null && num(h.b_kd) !== null; });
    if (kdRows.length === mine.length) {
      p.knockdowns = { scored: 0, absorbed: 0, fights: mine.length };
      mine.forEach(function (h) {
        const isA = h.fighter_a_id === fighterId;
        p.knockdowns.scored += num(isA ? h.a_kd : h.b_kd); p.knockdowns.absorbed += num(isA ? h.b_kd : h.a_kd);
      });
    }
    return p;
  };

  function plural(n, word) { return n + ' ' + word + (n === 1 ? '' : (/s$/.test(word) ? 'es' : 's')); }
  function fights(n) { return plural(n, 'fight'); }

  R.BLOCK_METHODS = {
    form_calc: 'Counted by CFL from the fights it holds from UFC events dated before this card. A run counts back from the most recent fight until the result changes. "The last 24 months" runs back from the date of this card.',
    opposition: 'For each of the last five opponents, CFL counts that opponent\'s wins and losses in the fights it holds from UFC events dated before the day the two fought. An opponent with no earlier fight on record counts as 0-0. The combined figure adds those records together. It counts fights at UFC events only, not a whole professional record, and it says nothing about how good any opponent was on the night.',
    tendencies: 'Added up by CFL from UFCStats round totals over the last five fights on record (fewer if fewer are on record). Minutes are real fight time: a round that ended early counts for the time it lasted, taken from the recorded round and time of the finish. Control share is control time divided by fight time.',
    rounds: 'Averages by CFL from UFCStats round totals over every fight on record. Only rounds that were fought are counted, and the number of rounds behind each average is shown. A round that ended early still counts as one round, so a short round pulls an average down.',
    late: 'Counted by CFL from results and UFCStats round totals. "Reached round 3" means the fight was still going when round 3 began. Round 3 pace against round 1 pace uses only fights that reached round 3, compares significant strikes landed a minute in each, and leaves out any round under a minute. It needs three such fights.',
    unusual: 'Worked out by CFL by comparing the figures printed in this brief across the whole card.'
  };
  R.CARDIO_NOTE = 'This describes what happened in past fights. It is not a prediction. In CFL\'s own testing, cardio does not predict winners: late-round pace has gone with how long fights last, not with who wins them.';

  /* ----------------------------------------------------------------------
     blocksFor — the tables and sentences for one fight, from two profiles.
     Returns [] when no fight history was handed in at all.
     ---------------------------------------------------------------------- */
  R.blocksFor = function (fight, a, b, pa, pb) {
    const out = [];
    const corners = [[a, pa], [b, pb]];
    const need = R.MIN_FIGHTS_FOR_RATES;
    const thin = function (f, p, what) {
      return what + ' for ' + f.name + ': ' + R.NOT_ENOUGH.toLowerCase() + ' (' + (p.fights || 0) + '; this needs ' + need + ').';
    };

    corners.forEach(function (c) {
      const f = c[0], p = c[1];
      if (!p.fights) {
        out.push({ id: 'form-' + p.fighter_id, title: 'Recent form: ' + f.name, kind: 'calculated', source: 'ufcstats', method: R.METHODS.absent,
          sample: '0 fights on record', lines: [f.name + ': ' + R.NOT_ENOUGH.toLowerCase() + '. CFL holds no completed fight for ' + f.name + ' at a UFC event before this card, so there is no recent form, no opposition record and no round data to show.'] });
        return;
      }
      out.push({ id: 'form-' + p.fighter_id, title: 'Recent form: ' + f.name, kind: 'verified', source: 'ufcstats',
        sample: (p.last.length < R.LAST_N ? 'all ' + fights(p.fights) : 'last ' + p.last.length + ' of ' + fights(p.fights)) + ' on record' +
          (p.no_winner ? ' (' + p.no_winner + ' of them with no winner recorded)' : '') + ', most recent first',
        table: { columns: ['Date', 'Opponent', 'Result', 'Method', 'Round'],
          rows: p.last.map(function (r) { return [r.date, r.opponent || 'Not recorded', RESULT_WORD[r.result], r.method, r.round === null ? 'Not recorded' : String(r.round)]; }) } });
      const lines = [];
      if (p.streak.result === 'none') lines.push(f.name + '\'s most recent fight on record has no winner recorded.');
      else lines.push(f.name + ' has ' + (p.streak.result === 'won' ? 'won' : 'lost') + ' ' + (p.streak.n === 1 ? 'the most recent fight on record' : p.streak.n + ' fights in a row') + '.');
      lines.push(f.name + ' has fought ' + plural(p.fights_24m, 'time') + ' in the 24 months before this card.');
      lines.push(f.name + ' comes in ' + p.days_out + ' days after the last fight on record.' +
        (p.prior_gaps.length ? ' The gaps before the last ' + plural(p.prior_gaps.length, 'fight') + ' on record, most recent first: ' + p.prior_gaps.join(', ') + ' days.' : ''));
      out.push({ id: 'run-' + p.fighter_id, title: 'Run and activity: ' + f.name, kind: 'calculated', source: 'ufcstats', method: R.BLOCK_METHODS.form_calc,
        sample: fights(p.fights) + ' on record', lines: lines });
      out.push({ id: 'opp-' + p.fighter_id, title: 'Strength of opposition: ' + f.name, kind: 'calculated', source: 'ufcstats', method: R.BLOCK_METHODS.opposition,
        sample: 'the opponents in the last ' + fights(p.last.length) + ' on record',
        table: { columns: ['Opponent', 'Fought on', 'Opponent\'s record going in'],
          rows: p.last.map(function (r) { return [r.opponent || 'Not recorded', r.date, r.opp_record ? r.opp_record.text : 'Not recorded']; }) },
        lines: [f.name + '\'s last ' + plural(p.opposition.opponents, 'opponent') + ' had a combined ' + p.opposition.wins + '-' + p.opposition.losses +
          ' record at UFC events going into those fights' + (p.opposition.debuts ? ', and ' + p.opposition.debuts + ' of them had no earlier fight on record.' : '.')] });
    });

    const anyHistory = corners.some(function (c) { return c[1].fights > 0; });
    if (!anyHistory) return out;

    // Striking and grappling, last five fights.
    const tend = { id: 'tendencies', title: 'Striking and grappling: last five fights', kind: 'calculated', source: 'ufcstats', method: R.BLOCK_METHODS.tendencies,
      table: { columns: ['Fighter', 'Fights', 'Minutes', 'Sig. strikes landed / min', 'Sig. strikes absorbed / min', 'Takedowns / 15 min', 'Time in control', 'Time being controlled'], rows: [] }, lines: [] };
    corners.forEach(function (c) {
      const f = c[0], t = c[1].tendencies;
      if (!t) { tend.lines.push(thin(f, c[1], 'Striking and grappling rates are left out')); return; }
      tend.table.rows.push([f.name, String(t.fights), t.minutes.toFixed(1), t.landed_per_min.toFixed(2), t.absorbed_per_min.toFixed(2), t.td_per_15.toFixed(1),
        t.control_share_pct + '%', t.controlled_share_pct + '%']);
    });
    tend.sample = corners.filter(function (c) { return c[1].tendencies; }).map(function (c) { return c[0].name + ': ' + fights(c[1].tendencies.fights) + ', ' + c[1].tendencies.minutes.toFixed(1) + ' minutes'; }).join('; ') || 'no fighter with enough fights';
    if (!tend.table.rows.length) delete tend.table;
    out.push(tend);

    // Round by round.
    const rb = { id: 'rounds', title: 'Round by round: significant strikes', kind: 'calculated', source: 'ufcstats', method: R.BLOCK_METHODS.rounds,
      table: { columns: ['Fighter', 'Round', 'Rounds fought', 'Landed per round', 'Absorbed per round'], rows: [] }, lines: [] };
    corners.forEach(function (c) {
      const f = c[0], r = c[1].by_round;
      if (!r) { rb.lines.push(thin(f, c[1], 'Round-by-round averages are left out')); return; }
      [['r1', 'Round 1'], ['r2', 'Round 2'], ['r3', 'Round 3 and later']].forEach(function (k) {
        const x = r[k[0]];
        rb.table.rows.push(x.rounds ? [f.name, k[1], String(x.rounds), x.landed_avg.toFixed(1), x.absorbed_avg.toFixed(1)]
                                    : [f.name, k[1], '0', 'No round fought', 'No round fought']);
      });
    });
    rb.sample = corners.filter(function (c) { return c[1].by_round; }).map(function (c) { return c[0].name + ': ' + fights(c[1].by_round.fights); }).join('; ') || 'no fighter with enough fights';
    if (!rb.table.rows.length) delete rb.table;
    out.push(rb);

    // Late rounds and durability.
    const late = { id: 'late', title: 'Late rounds and how losses came', kind: 'calculated', source: 'ufcstats', method: R.BLOCK_METHODS.late, note: R.CARDIO_NOTE, lines: [] };
    corners.forEach(function (c) {
      const f = c[0], p = c[1];
      if (!p.fights) return;
      late.lines.push(p.reached_r3 + ' of ' + f.name + '\'s ' + fights(p.fights) + ' on record reached round 3.');
      if (p.late && p.late.r3_vs_r1_pct !== null) {
        late.lines.push('In the ' + fights(p.late.fights) + ' where round 3 lasted at least a minute, ' + f.name + ' landed ' + p.late.r1_per_min.toFixed(2) +
          ' significant strikes a minute in round 1 and ' + p.late.r3_per_min.toFixed(2) + ' in round 3. Round 3 was ' + p.late.r3_vs_r1_pct + '% of the round 1 pace.');
      } else {
        late.lines.push('Round 3 pace against round 1 pace is left out for ' + f.name + ': fewer than ' + R.MIN_R3_FIGHTS + ' fights on record reached round 3 with round data.');
      }
      const L = p.losses;
      if (!L.total) late.lines.push(f.name + ' has no loss in the ' + fights(p.fights) + ' on record.');
      else late.lines.push(f.name + '\'s ' + plural(L.total, 'loss') + ' on record: ' + L.ko + ' by knockout or technical knockout (doctor stoppages included), ' +
        L.sub + ' by submission, ' + L.dec + ' by decision' + (L.other ? ', ' + L.other + ' another way' : '') + '. Stopped ' + plural(L.stopped, 'time') + '.');
      if (p.knockdowns) late.lines.push(f.name + ' has scored ' + plural(p.knockdowns.scored, 'knockdown') + ' and been knocked down ' + plural(p.knockdowns.absorbed, 'time') + ' in those ' + fights(p.fights) + '.');
    });
    late.sample = corners.filter(function (c) { return c[1].fights; }).map(function (c) { return c[0].name + ': ' + fights(c[1].fights); }).join('; ');
    out.push(late);
    return out;
  };

  /* ----------------------------------------------------------------------
     talkingPoints — up to five one-sentence lines for one fight. Each is a
     restatement of a figure in a named block (or in the measured lines), in
     a fixed order, with no word of judgement. A fight with little data gets
     fewer lines rather than padded ones.
     ---------------------------------------------------------------------- */
  R.MAX_TALKING_POINTS = 5;
  R.talkingPoints = function (fight, a, b, pa, pb, m) {
    const pts = [];
    const add = function (text, refs, kind) { pts.push({ text: text, refs: refs, kind: kind || 'calculated' }); };
    const corners = [[a, pa], [b, pb]];
    corners.forEach(function (c) {
      if (!c[1].fights) add('CFL has no completed fight on record for ' + c[0].name + ' at a UFC event before this card.', ['form-' + c[1].fighter_id]);
    });
    // The longer layoff of the two, and whether it is the longest of the recent ones.
    const out = corners.filter(function (c) { return c[1].fights; }).sort(function (x, y) { return y[1].days_out - x[1].days_out; })[0];
    if (out) {
      const p = out[1], longest = p.prior_gaps.length >= 2 && p.prior_gaps.every(function (g) { return p.days_out > g; });
      add(out[0].name + ' has not fought in ' + p.days_out + ' days' +
        (longest ? ', longer than the gap before any of the last ' + plural(p.prior_gaps.length, 'fight') + ' on record.' : '.'), ['run-' + p.fighter_id]);
    }
    corners.forEach(function (c) {
      const p = c[1];
      if (p.fights && p.streak.n >= 2 && p.streak.result !== 'none') {
        add(c[0].name + ' has ' + (p.streak.result === 'won' ? 'won' : 'lost') + ' ' + p.streak.n + ' fights in a row at UFC events.', ['run-' + p.fighter_id]);
      }
    });
    if (pa.fights && pb.fights) {
      add(a.name + '\'s last ' + plural(pa.opposition.opponents, 'opponent') + ' were a combined ' + pa.opposition.wins + '-' + pa.opposition.losses +
        ' at UFC events going in. ' + b.name + '\'s last ' + plural(pb.opposition.opponents, 'opponent') + ' were ' + pb.opposition.wins + '-' + pb.opposition.losses + '.',
        ['opp-' + pa.fighter_id, 'opp-' + pb.fighter_id]);
    }
    if (pa.tendencies && pb.tendencies) {
      add('Over the last five fights, ' + a.name + ' landed ' + pa.tendencies.landed_per_min.toFixed(2) + ' significant strikes a minute and ' +
        b.name + ' landed ' + pb.tendencies.landed_per_min.toFixed(2) + '.', ['tendencies']);
    }
    corners.forEach(function (c) {
      const p = c[1];
      if (!p.fights || !p.losses.total) return;
      add(c[0].name + ' has been stopped ' + plural(p.losses.stopped, 'time') + ' in ' + plural(p.losses.total, 'loss') + ' on record.', ['late']);
    });
    corners.forEach(function (c) {
      const p = c[1];
      if (p.fights >= R.MIN_FIGHTS_FOR_RATES) add(p.reached_r3 + ' of ' + c[0].name + '\'s ' + fights(p.fights) + ' on record reached round 3.', ['late']);
    });
    const spread = m ? num(m.book_spread_pts) : null, books = m ? num(m.book_count) : null;
    if (spread !== null && books !== null && books >= 2) add('Sportsbooks disagree by ' + spread.toFixed(1) + ' points on this fight.', ['measured']);
    if (num(a.age) !== null && num(b.age) !== null && num(a.age) !== num(b.age)) {
      const older = num(a.age) > num(b.age) ? a : b, younger = older === a ? b : a;
      add(older.name + ' is ' + num(older.age) + ' and ' + younger.name + ' is ' + num(younger.age) + '.', ['measured']);
    }
    return pts.slice(0, R.MAX_TALKING_POINTS);
  };

  /* ----------------------------------------------------------------------
     unusual — the extremes across the card, each with its number, its
     source and how many fighters or fights it was picked from.
     ---------------------------------------------------------------------- */
  R.unusual = function (rowsIn) {
    // rowsIn: [{ fight, a, b, pa, pb, m }]
    const out = [];
    const line = function (text, source, sample) { out.push({ text: text, kind: 'calculated', source: source, method: R.BLOCK_METHODS.unusual, sample: sample }); };
    const corners = [];
    rowsIn.forEach(function (r) { corners.push({ f: r.a, p: r.pa, fight: r.fight }); corners.push({ f: r.b, p: r.pb, fight: r.fight }); });
    const total = corners.length, withFights = corners.filter(function (c) { return c.p && c.p.fights > 0; });
    const names = function (list) { return list.map(function (c) { return c.f.name; }).join(' and '); };
    const top = function (list, val) {
      if (!list.length) return null;
      const best = Math.max.apply(null, list.map(val));
      return { value: best, who: list.filter(function (c) { return val(c) === best; }) };
    };
    const ofFighters = withFights.length + ' of ' + total + ' fighters have a fight on record';
    if (withFights.length) {
      const lay = top(withFights, function (c) { return c.p.days_out; });
      line('Longest layoff on the card: ' + names(lay.who) + ', ' + lay.value + ' days since the last fight on record.', 'ufcstats', ofFighters);
      const most = top(withFights, function (c) { return c.p.fights; });
      line('Most UFC fights on record: ' + names(most.who) + ', ' + most.value + '.', 'ufcstats', ofFighters);
      const least = top(withFights, function (c) { return -c.p.fights; });
      line('Fewest UFC fights on record among fighters who have any: ' + names(least.who) + ', ' + (-least.value) + '.', 'ufcstats', ofFighters);
      const runs = withFights.filter(function (c) { return c.p.streak.result === 'won'; });
      const run = top(runs, function (c) { return c.p.streak.n; });
      if (run && run.value >= 2) line('Longest winning run coming in: ' + names(run.who) + ', ' + run.value + ' fights in a row.', 'ufcstats', ofFighters);
    }
    const debut = corners.filter(function (c) { return !c.p || !c.p.fights; });
    line(debut.length ? plural(debut.length, 'fighter') + ' on the card ' + (debut.length === 1 ? 'has' : 'have') + ' no completed fight on record at a UFC event, so no UFC statistics: ' +
        debut.map(function (c) { return c.f.name; }).join(', ') + '.'
      : 'Every fighter on the card has at least one completed fight on record at a UFC event.', 'ufcstats', total + ' fighters on the card');
    const gap = function (key) {
      const list = rowsIn.filter(function (r) { return num(r.a[key]) !== null && num(r.b[key]) !== null; });
      if (!list.length) return null;
      const best = Math.max.apply(null, list.map(function (r) { return Math.abs(num(r.a[key]) - num(r.b[key])); }));
      return { value: best, n: list.length, fights: list.filter(function (r) { return Math.abs(num(r.a[key]) - num(r.b[key])) === best; }) };
    };
    const title = function (r) { return r.a.name + ' (' + '%A' + ') vs ' + r.b.name + ' (' + '%B' + ')'; };
    const withVals = function (r, key, unit) { return title(r).replace('%A', num(r.a[key]) + unit).replace('%B', num(r.b[key]) + unit); };
    const age = gap('age');
    if (age) line('Biggest age gap: ' + age.value + ' years, ' + age.fights.map(function (r) { return withVals(r, 'age', ''); }).join('; ') + '.', 'ufcstats', age.n + ' of ' + rowsIn.length + ' fights with both ages on file');
    const reach = gap('reach_in');
    if (reach) line('Biggest reach gap: ' + reach.value + ' inches, ' + reach.fights.map(function (r) { return withVals(r, 'reach_in', '"'); }).join('; ') + '.', 'ufcstats', reach.n + ' of ' + rowsIn.length + ' fights with both reaches on file');
    const priced = rowsIn.filter(function (r) { return r.m && num(r.m.market_p_a) !== null; });
    const spreads = priced.filter(function (r) { return num(r.m.book_spread_pts) !== null && num(r.m.book_count) >= 2; });
    if (spreads.length) {
      const best = Math.max.apply(null, spreads.map(function (r) { return num(r.m.book_spread_pts); }));
      line('Largest disagreement between sportsbooks: ' + best.toFixed(1) + ' points, on ' +
        spreads.filter(function (r) { return num(r.m.book_spread_pts) === best; }).map(function (r) { return r.a.name + ' vs ' + r.b.name; }).join(' and ') + '.', 'odds',
        spreads.length + ' of ' + rowsIn.length + ' fights with prices from two or more sportsbooks');
    }
    const movable = priced.filter(function (r) { return R.movementPublishable(r.m); });
    if (movable.length) {
      const best = Math.max.apply(null, movable.map(function (r) { return Math.abs(num(r.m.movement_pts_a)); }));
      const hit = movable.filter(function (r) { return Math.abs(num(r.m.movement_pts_a)) === best; });
      line(best < 0.5 ? 'No fight with a movement figure has moved by as much as half a point since CFL\'s first broad capture.'
        : 'Largest market move since CFL\'s first broad capture: ' + best.toFixed(1) + ' points, ' + hit.map(function (r) {
            return 'toward ' + (num(r.m.movement_pts_a) > 0 ? r.a.name : r.b.name) + ' in ' + r.a.name + ' vs ' + r.b.name; }).join(' and ') + '.', 'odds',
        movable.length + ' of ' + rowsIn.length + ' fights have a movement figure CFL will print');
    } else {
      line('No fight on the card has a movement figure CFL will print.', 'odds', '0 of ' + rowsIn.length + ' fights');
    }
    return out;
  };

  // Is there a movement number for this fight that the brief prints?
  R.movementPublishable = function (m) {
    if (!m || m.movement_withheld || num(m.movement_pts_a) === null) return false;
    if (m.baseline_at && m.last_updated && Date.parse(m.baseline_at) === Date.parse(m.last_updated)) return false;
    return true;
  };

  /* ----------------------------------------------------------------------
     overview — the public front of a brief: what the card is, how much of it
     has data behind it, the four labels, and what kind of edition this is.
     ---------------------------------------------------------------------- */
  R.overview = function (ev, rowsIn, edition, now, hasHistory) {
    const lines = [];
    lines.push(verified(ev.name + ', ' + dayUtc(ev.event_date) + (ev.location ? ', ' + ev.location + ' (the location as UFCStats lists it).' : '.'), 'ufcstats'));
    const listed = rowsIn.filter(function (r) { return r.fight.card_source; });
    lines.push(calculated(plural(rowsIn.length, 'bout') + ' in this brief' + (listed.length === rowsIn.length && rowsIn.length
      ? ', each one checked against the official bout list' + (rowsIn[0].fight.card_checked_on ? ' on ' + rowsIn[0].fight.card_checked_on : '') + '.' : '.'),
      listed.length ? 'ufc' : 'ufcstats', 'A count of the fight sections below.'));
    const priced = rowsIn.filter(function (r) { return r.m && num(r.m.market_p_a) !== null; }).length;
    lines.push(calculated(priced + ' of ' + plural(rowsIn.length, 'bout') + ' ' + (priced === 1 ? 'has' : 'have') + ' sportsbook prices that CFL captured.', 'odds', 'A count of the fights with a price on both fighters.'));
    if (hasHistory) {
      const debut = [];
      rowsIn.forEach(function (r) { if (!r.pa.fights) debut.push(r.a.name); if (!r.pb.fights) debut.push(r.b.name); });
      lines.push(calculated(debut.length + ' of ' + (rowsIn.length * 2) + ' fighters have no completed fight on record at a UFC event' +
        (debut.length ? ': ' + debut.join(', ') + '. Their sections say so instead of showing statistics.' : '.'), 'ufcstats', R.METHODS.absent));
    }
    const ed = edition && edition.kind === 'historical_demonstration' ? edition : null;
    const since = ed
      ? 'This is a historical demonstration. The card took place on ' + dayUtc(ev.event_date) + '. This sample was assembled on ' + ed.assembled_on +
        ' from data frozen on ' + ed.data_frozen_on + ' plus fight history from before the card. Results are deliberately left out: nothing that happened on or after ' +
        dayUtc(ev.event_date) + ' is in it, so it reads as it would have before the first bout.'
      : 'Nothing has been added to this brief since it was built. A card can change after a brief is written: check the bout list before relying on it.';
    return {
      lines: lines,
      labels: Object.keys(R.LABELS).map(function (k) { return R.LABELS[k]; }),
      no_predictions: R.NO_PREDICTIONS,
      edition: ed ? { kind: ed.kind, name: 'Historical demonstration', assembled_on: ed.assembled_on, data_frozen_on: ed.data_frozen_on } : { kind: 'pre_event', name: 'Pre-event brief' },
      since_written: since,
      built_at: now
    };
  };

  /* ----------------------------------------------------------------------
     compose — arrange what we were handed into a brief. Invents nothing.

     input: { event, fights[], fighters{id:row}, market{fight_id:row},
              readings{fight_id:[{text, basis}]}, storylines{fight_id:{text,
              author, written_at}}, now }
     `readings` come from fight-insights.js::buildMatchupNotes — the caller
     passes them in so this file stays free of that dependency in the browser.
     ---------------------------------------------------------------------- */
  R.compose = function (input) {
    const ev = input.event, fighters = input.fighters || {}, market = input.market || {};
    const readings = input.readings || {}, storylines = input.storylines || {};
    const devs = input.developments || {};
    // Fight history is optional. Without it a brief still stands, on the
    // measured lines alone; with it every section gains its history blocks.
    const hasHistory = Array.isArray(input.history);
    const data = { history: input.history || [], rounds: input.rounds || [], oppHistory: input.oppHistory || [] };
    const cleanDevs = function (list) {
      return (list || []).map(function (d) {
        return { text: d.text, source_name: d.source_name, source_url: d.source_url, reported_on: d.reported_on || null };
      });
    };
    // Main event first, then the card's own running order where it is known.
    const fights = (input.fights || []).slice().sort(function (x, y) {
      return (y.is_main_event ? 1 : 0) - (x.is_main_event ? 1 : 0) ||
        (num(x.order) === null ? 1e9 : num(x.order)) - (num(y.order) === null ? 1e9 : num(y.order)) || x.id - y.id;
    });
    let latest = null;
    const card = [];
    const sections = fights.map(function (f) {
      const a = fighters[f.fighter_a_id] || { name: f.fighter_a_name };
      const b = fighters[f.fighter_b_id] || { name: f.fighter_b_name };
      const m = market[f.id] || null;
      if (m && m.last_updated && (latest === null || Date.parse(m.last_updated) > Date.parse(latest))) latest = m.last_updated;
      const story = storylines[f.id];
      const pa = hasHistory ? R.profile(f.fighter_a_id, data, ev.event_date) : { fighter_id: f.fighter_a_id, fights: null };
      const pb = hasHistory ? R.profile(f.fighter_b_id, data, ev.event_date) : { fighter_id: f.fighter_b_id, fights: null };
      card.push({ fight: f, a: a, b: b, pa: pa, pb: pb, m: m });
      const section = {
        id: 'fight-' + f.id,
        fight_id: f.id,
        title: f.fighter_a_name + ' vs ' + f.fighter_b_name,
        billing: [f.weight_class, f.is_title_fight ? 'Title fight' : (f.is_main_event ? 'Main event' : null), f.card_part]
          .filter(Boolean).join(' · '),
        measured: (f.card_source ? [verified(f.fighter_a_name + ' vs ' + f.fighter_b_name + ' is on the official bout list' +
            (f.weight_class ? ' as a ' + String(f.weight_class).toLowerCase() + ' bout' : '') +
            (f.card_checked_on ? ' (checked ' + f.card_checked_on + ').' : '.'), f.card_source)] : [])
          .concat(R.measuredFighter(a, ev.event_date), R.measuredFighter(b, ev.event_date), R.measuredMarket(f, m)),
        developments: cleanDevs(devs[f.id]),
        reading: (readings[f.id] || []).map(function (r) {
          return { text: r.text, basis: r.basis || 'Built from the measured lines above.' };
        }),
        storyline: (story && story.text && story.author && story.written_at)
          ? { text: story.text, author: story.author, written_at: story.written_at } : null
      };
      if (hasHistory) {
        section.blocks = R.blocksFor(f, a, b, pa, pb);
        section.talking_points = R.talkingPoints(f, a, b, pa, pb, m);
      }
      return section;
    });
    const used = {};
    sections.forEach(function (s) { s.measured.forEach(function (x) { used[x.source] = true; }); });
    const cardNotes = cleanDevs(devs.card);
    if (cardNotes.length || sections.some(function (s) { return s.developments.length; })) used.reports = true;
    if (sections.some(function (s) { return s.reading.length; })) used.factor = true;
    const now = input.now || new Date().toISOString();
    const overview = R.overview(ev, card, input.edition, now, hasHistory);
    overview.lines.forEach(function (x) { used[x.source] = true; });
    overview.reported = cardNotes;
    const body = { card_notes: cardNotes, sections: sections };
    if (hasHistory) body.unusual = R.unusual(card);
    return {
      format: R.FORMAT,
      event_id: ev.id,
      title: ev.name + ' — Fight Intelligence brief',
      data_as_of: latest || now,
      overview: overview,
      sample: sections[0] || null,
      body: body,
      sources: Object.keys(R.SOURCES).filter(function (k) { return used[k]; }).map(function (k) { return R.SOURCES[k]; }),
      limitations: R.LIMITATIONS.slice().concat(hasHistory ? R.HISTORY_LIMITATIONS : [])
    };
  };

  /* ----------------------------------------------------------------------
     validate — the gate a brief passes before it can be published.
     Returns a list of problems; empty means publishable.
     ---------------------------------------------------------------------- */
  /* ----------------------------------------------------------------------
     The format-2 checks: labels, methods, blocks and talking points.
     A brief written before the labels existed (no `format`) is still checked
     by everything else in validate().
     ---------------------------------------------------------------------- */
  // Words a TALKING POINT may not use, on top of R.BANNED. A talking point is
  // the line most likely to be read aloud, so it is held to the plainest
  // standard: no forecast, no cause, no judgement of quality, and nothing
  // about a fighter's health, preparation or state of mind.
  R.TALKING_BANNED = [
    /\b(should|shall|will|would|could|might|may|must|ought)\b/i, /\b(likely|unlikely|probably|surely|certainly|expect\w*|predict\w*|forecast\w*|project\w*)\b/i,
    /\b(going to|bound to|poised|primed|destined|set to|look for|watch for|needs? to|has to)\b/i,
    /\bfavou?r(s|ed|ite|ites)?\b/i, /\b(underdog|dog|bet|bets|betting|wager\w*|parlay\w*|odds-on)\b/i,
    /\b(because|due to|thanks to|as a result|explains?|which is why|so he|so she)\b/i,
    /\b(injur\w*|hurt|healthy|camp|coach\w*|training|motivat\w*|hungry|desperate|confiden\w*|momentum|ring rust|rust)\b/i,
    /\b(better|best|worse|worst|superior|inferior|elite|dominant|dominat\w*|impressive|dangerous|great|poor|weak|strong|stronger|tough|tougher|advantage|edge|struggl\w*|proven|vulnerable|durable|chin)\b/i
  ];

  R.blockText = function (blocks) {
    const out = [];
    (blocks || []).forEach(function (b) {
      out.push(b.title || '');
      (b.lines || []).forEach(function (l) { out.push(l); });
      if (b.table) (b.table.rows || []).forEach(function (r) { out.push(r.join(' | ')); });
    });
    return out;
  };

  function numbersIn(text) { return (String(text).match(/\d+(\.\d+)?/g) || []).map(function (n) { return String(+n); }); }

  R.checkLine = function (x, where, named, problems) {
    if (x.kind !== 'verified' && x.kind !== 'calculated') problems.push(where + ': a line is not labelled as verified or calculated: "' + x.text + '"');
    if (x.kind === 'calculated' && !x.method) problems.push(where + ': a calculated line does not say how it was worked out: "' + x.text + '"');
    if (!x.source) problems.push(where + ': a line has no source: "' + x.text + '"');
    else if (!named[x.source]) problems.push(where + ': source "' + x.source + '" is used but not listed');
  };

  R.checkFrontV2 = function (brief, named, problems) {
    const o = brief.overview;
    if (!o || !Array.isArray(o.lines) || !o.lines.length) { problems.push('no event overview'); return; }
    if (!o.no_predictions || !/contains none/.test(o.no_predictions)) problems.push('the brief does not state that it contains no predictions');
    const ids = (o.labels || []).map(function (l) { return l.id; }).sort().join(',');
    if (ids !== 'calculated,reading,reported,verified') problems.push('the four labels are not all explained');
    if (!o.since_written) problems.push('no note on what changed since the brief was written');
    o.lines.forEach(function (x) { R.checkLine(x, 'overview', named, problems); });
    (o.reported || []).forEach(function (d) { R.checkDevelopment(d, 'overview', problems); });
    (brief.body.unusual || []).forEach(function (x) {
      R.checkLine(x, 'unusual findings', named, problems);
      if (!x.sample) problems.push('unusual findings: a line does not say what it was picked from: "' + x.text + '"');
    });
    const front = o.lines.concat(brief.body.unusual || []).map(function (x) { return x.text; }).join(' \n ');
    R.BANNED.forEach(function (re) { const hit = front.match(re); if (hit) problems.push('overview or unusual findings: contains "' + hit[0] + '", which a brief may not say'); });
  };

  R.checkSectionV2 = function (s, named, problems) {
    (s.measured || []).forEach(function (m) { if (m.source) R.checkLine(m, s.title, named, problems); });
    const byId = {};
    (s.blocks || []).forEach(function (b) {
      byId[b.id] = b;
      const where = s.title + ', "' + (b.title || b.id) + '"';
      if (b.kind !== 'verified' && b.kind !== 'calculated') problems.push(where + ': the block is not labelled as verified or calculated');
      if (b.kind === 'calculated' && !b.method) problems.push(where + ': a calculated block does not say how it was worked out');
      if (!b.source) problems.push(where + ': the block has no source');
      else if (!named[b.source]) problems.push(where + ': source "' + b.source + '" is used but not listed');
      if (!b.sample) problems.push(where + ': the block does not say how many fights are behind it');
      if (!(b.lines && b.lines.length) && !(b.table && b.table.rows && b.table.rows.length)) problems.push(where + ': the block is empty');
    });
    const pts = s.talking_points || [];
    if (pts.length > R.MAX_TALKING_POINTS) problems.push(s.title + ': more than ' + R.MAX_TALKING_POINTS + ' talking points');
    pts.forEach(function (t) {
      const where = s.title + ': the talking point "' + t.text + '"';
      if (t.kind !== 'verified' && t.kind !== 'calculated') problems.push(where + ' is not labelled as verified or calculated');
      if (!Array.isArray(t.refs) || !t.refs.length) { problems.push(where + ' does not point at the figure it restates'); return; }
      let pool = [];
      t.refs.forEach(function (ref) {
        if (ref === 'measured') pool = pool.concat((s.measured || []).map(function (m) { return m.text; }));
        else if (byId[ref]) pool = pool.concat(R.blockText([byId[ref]]));
        else problems.push(where + ' points at "' + ref + '", which is not in this section');
      });
      const have = {};
      numbersIn(pool.join(' ')).forEach(function (n) { have[n] = true; });
      numbersIn(t.text).forEach(function (n) {
        if (!have[n]) problems.push(where + ' uses the number ' + n + ', which is not in the figures it points at');
      });
      if (!/[.]$/.test(t.text) || /[.!?].+[.!?].+[.!?]/.test(t.text.replace(/\d\.\d/g, '0'))) problems.push(where + ' is not one or two plain sentences');
      R.TALKING_BANNED.forEach(function (re) {
        const hit = t.text.match(re);
        if (hit) problems.push(where + ' contains "' + hit[0] + '": a talking point restates a figure and may not forecast, explain or judge');
      });
    });
  };

  // A development is something somebody else reported. It is publishable only
  // with who said it and a link a reader can follow.
  R.checkDevelopment = function (d, where, problems) {
    if (!d || !d.text) { problems.push(where + ': an empty development'); return; }
    if (!d.source_name) problems.push(where + ': a development does not say who reported it — "' + d.text + '"');
    if (!d.source_url || !/^https:\/\//.test(d.source_url)) problems.push(where + ': a development has no link to its source — "' + d.text + '"');
  };

  R.validate = function (brief) {
    const problems = [];
    if (!brief || !brief.body || !Array.isArray(brief.body.sections) || !brief.body.sections.length) {
      return ['the brief has no sections'];
    }
    if (!Array.isArray(brief.sources) || !brief.sources.length) problems.push('no sources are named');
    if (!Array.isArray(brief.limitations) || !brief.limitations.length) problems.push('no limitations are stated');
    if (!brief.data_as_of || !isFinite(Date.parse(brief.data_as_of))) problems.push('no data-as-of time');
    if (!brief.sample) problems.push('no free sample section');
    const named = {};
    (brief.sources || []).forEach(function (s) { named[s.id] = true; });
    const v2 = num(brief.format) !== null && num(brief.format) >= 2;
    if (v2) R.checkFrontV2(brief, named, problems);
    ((brief.body && brief.body.card_notes) || []).forEach(function (d) { R.checkDevelopment(d, 'card notes', problems); });
    const anyDev = ((brief.body && brief.body.card_notes) || []).length || brief.body.sections.some(function (s) { return (s.developments || []).length; });
    if (anyDev && !named.reports) problems.push('developments are shown but "Published reports" is not listed as a source');
    brief.body.sections.forEach(function (s) {
      if (!s.measured || !s.measured.length) problems.push(s.title + ': no measured lines');
      (s.measured || []).forEach(function (m) {
        if (!m.source) problems.push(s.title + ': a measured line has no source — "' + m.text + '"');
        else if (!named[m.source]) problems.push(s.title + ': source "' + m.source + '" is used but not listed');
      });
      (s.reading || []).forEach(function (r) {
        if (!r.basis) problems.push(s.title + ': a reading does not say what it is based on');
      });
      (s.developments || []).forEach(function (d) { R.checkDevelopment(d, s.title, problems); });
      if (s.storyline && (!s.storyline.author || !s.storyline.written_at)) {
        problems.push(s.title + ': a storyline is unsigned or undated');
      }
      if (v2) R.checkSectionV2(s, named, problems);
      const all = (s.measured || []).concat(s.reading || [], s.developments || [], s.talking_points || []).map(function (x) { return x.text; })
        .concat(s.storyline ? [s.storyline.text] : []).concat(R.blockText(s.blocks)).join(' \n ');
      R.BANNED.forEach(function (re) {
        const hit = all.match(re);
        if (hit) problems.push(s.title + ': contains "' + hit[0] + '", which a brief may not say');
      });
    });
    return problems;
  };

  const api = R;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else if (typeof window !== 'undefined') window.cflBrief = api;
})();
