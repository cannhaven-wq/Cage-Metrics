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
    factor: { id: 'factor', name: 'CFL Factor Lab',
      what: 'CFL\'s own tests of which statistics have gone with winning, scored fight by fight.' }
  };

  R.LIMITATIONS = [
    'Prices are the last ones CFL captured, not live quotes. Check the sportsbook before acting on anything here.',
    'Movement is measured from CFL\'s first broad capture of a fight, across the sportsbooks quoting at both ends. CFL has never seen a sportsbook\'s opening line and does not claim to.',
    'Statistics describe fights that already happened. A measurable advantage is not a forecast, and nothing here is added up into one.',
    'This brief does not name a winner and is not betting advice.',
    'A fighter with no UFC fights on record has no UFC statistics. Where that is the case the brief says so instead of filling the gap.',
    'Storylines are written by a person and are opinion. Where none has been written, none is shown.'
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
  R.measuredFighter = function (f) {
    const out = [];
    if (!f) return out;
    const rec = ufcRecord(f);
    if (!rec || rec.fights === 0) {
      out.push(fact(f.name + ' has no UFC fights on record, so there are no UFC statistics to show.', 'ufcstats'));
      return out;
    }
    const n = { sample: rec.fights + ' UFC fight' + (rec.fights === 1 ? '' : 's') };
    out.push(fact(f.name + ': ' + rec.text + ' in the UFC.', 'ufcstats', n));
    if (num(f.age) !== null) out.push(fact(f.name + ' is ' + num(f.age) + '.', 'ufcstats'));
    if (num(f.reach_in) !== null) out.push(fact(f.name + '\'s reach is ' + num(f.reach_in) + ' inches.', 'ufcstats'));
    if (f.stance) out.push(fact(f.name + ' fights ' + String(f.stance).toLowerCase() + '.', 'ufcstats'));
    if (num(f.slpm) !== null) out.push(fact(f.name + ' lands ' + num(f.slpm).toFixed(1) + ' significant strikes a minute.', 'ufcstats', n));
    if (num(f.sapm) !== null) out.push(fact(f.name + ' absorbs ' + num(f.sapm).toFixed(1) + ' significant strikes a minute.', 'ufcstats', n));
    if (num(f.td_avg) !== null) out.push(fact(f.name + ' averages ' + num(f.td_avg).toFixed(1) + ' takedowns per 15 minutes.', 'ufcstats', n));
    if (num(f.td_def) !== null) out.push(fact(f.name + ' stops ' + Math.round(num(f.td_def)) + '% of takedowns attempted on them.', 'ufcstats', n));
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
      out.push(fact('CFL has not captured a two-sided price for this fight yet.', 'odds'));
      return out;
    }
    const books = num(m.book_count);
    const as = R.stampUtc(m.last_updated);
    const cap = { as_of: m.last_updated || null };
    const favA = pA >= 0.5;
    const fav = favA ? fight.fighter_a_name : fight.fighter_b_name;
    out.push(fact('Across ' + (books === null ? 'the' : books) + ' sportsbook' + (books === 1 ? '' : 's') +
      ', with the bookmaker\'s margin removed, the market puts ' + fav + ' at ' + pct(favA ? pA : 1 - pA) +
      (as ? ' (captured ' + as + ').' : '.'), 'odds', cap));
    [['a', fight.fighter_a_name], ['b', fight.fighter_b_name]].forEach(function (side) {
      const price = american(m['best_american_' + side[0]]), book = m['best_book_' + side[0]];
      if (price && book) out.push(fact('Best captured price on ' + side[1] + ': ' + price + ' at ' + book + '.', 'odds', cap));
    });
    const move = num(m.movement_pts_a), matched = num(m.matched_book_count);
    if (move === null) {
      out.push(fact('No movement figure: fewer than three sportsbooks have quoted this fight at both ends of the comparison.', 'odds', cap));
    } else if (Math.abs(move) < 0.5) {
      out.push(fact('The market has barely moved since CFL\'s first broad capture (' + matched + ' sportsbooks compared).', 'odds', cap));
    } else {
      out.push(fact('The market has moved ' + Math.abs(move).toFixed(1) + ' points toward ' +
        (move > 0 ? fight.fighter_a_name : fight.fighter_b_name) + ' since CFL\'s first broad capture (' +
        matched + ' sportsbooks compared).', 'odds', cap));
    }
    const spread = num(m.book_spread_pts);
    if (spread !== null && books !== null && books >= 2) {
      out.push(fact('Sportsbooks disagree by ' + spread.toFixed(1) + ' points on this fight.', 'odds', cap));
    }
    return out;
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
    const fights = (input.fights || []).slice().sort(function (x, y) {
      return (y.is_main_event ? 1 : 0) - (x.is_main_event ? 1 : 0) || x.id - y.id;
    });
    let latest = null;
    const sections = fights.map(function (f) {
      const a = fighters[f.fighter_a_id] || { name: f.fighter_a_name };
      const b = fighters[f.fighter_b_id] || { name: f.fighter_b_name };
      const m = market[f.id] || null;
      if (m && m.last_updated && (latest === null || Date.parse(m.last_updated) > Date.parse(latest))) latest = m.last_updated;
      const story = storylines[f.id];
      return {
        id: 'fight-' + f.id,
        fight_id: f.id,
        title: f.fighter_a_name + ' vs ' + f.fighter_b_name,
        billing: [f.weight_class, f.is_title_fight ? 'Title fight' : (f.is_main_event ? 'Main event' : null)]
          .filter(Boolean).join(' · '),
        measured: R.measuredFighter(a).concat(R.measuredFighter(b), R.measuredMarket(f, m)),
        reading: (readings[f.id] || []).map(function (r) {
          return { text: r.text, basis: r.basis || 'Built from the measured lines above.' };
        }),
        storyline: (story && story.text && story.author && story.written_at)
          ? { text: story.text, author: story.author, written_at: story.written_at } : null
      };
    });
    const used = {};
    sections.forEach(function (s) { s.measured.forEach(function (x) { used[x.source] = true; }); });
    if (sections.some(function (s) { return s.reading.length; })) used.factor = true;
    const now = input.now || new Date().toISOString();
    return {
      event_id: ev.id,
      title: ev.name + ' — Fight Intelligence brief',
      data_as_of: latest || now,
      sample: sections[0] || null,
      body: { sections: sections },
      sources: Object.keys(R.SOURCES).filter(function (k) { return used[k]; }).map(function (k) { return R.SOURCES[k]; }),
      limitations: R.LIMITATIONS.slice()
    };
  };

  /* ----------------------------------------------------------------------
     validate — the gate a brief passes before it can be published.
     Returns a list of problems; empty means publishable.
     ---------------------------------------------------------------------- */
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
    brief.body.sections.forEach(function (s) {
      if (!s.measured || !s.measured.length) problems.push(s.title + ': no measured lines');
      (s.measured || []).forEach(function (m) {
        if (!m.source) problems.push(s.title + ': a measured line has no source — "' + m.text + '"');
        else if (!named[m.source]) problems.push(s.title + ': source "' + m.source + '" is used but not listed');
      });
      (s.reading || []).forEach(function (r) {
        if (!r.basis) problems.push(s.title + ': a reading does not say what it is based on');
      });
      if (s.storyline && (!s.storyline.author || !s.storyline.written_at)) {
        problems.push(s.title + ': a storyline is unsigned or undated');
      }
      const all = (s.measured || []).concat(s.reading || []).map(function (x) { return x.text; })
        .concat(s.storyline ? [s.storyline.text] : []).join(' \n ');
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
