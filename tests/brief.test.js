/* ==========================================================================
   tests/brief.test.js — a Fight Intelligence brief invents nothing.

   PLAIN ENGLISH: a brief is built only from rows it is handed. This test
   hands it rows and checks that every number in the output was in the input,
   that every measured line names where it came from, that facts and
   interpretation stay in separate boxes, and that a brief cannot be published
   if it contains a pick, a profit claim or an unsourced line.

   The fighters below are FICTITIOUS test fixtures. They are not real people.

   Run: node tests/brief.test.js
   ========================================================================== */
'use strict';
const fs = require('fs');
const path = require('path');
const root = f => path.join(__dirname, '..', f);
const read = f => fs.readFileSync(root(f), 'utf8');

let pass = 0, fail = 0;
function t(name, fn) {
  try { fn(); pass++; console.log('  ✓ ' + name); }
  catch (e) { fail++; console.log('  ✗ ' + name + '\n      ' + e.message); }
}
function ok(c, m) { if (!c) throw new Error(m); }
function eq(a, b, m) { if (JSON.stringify(a) !== JSON.stringify(b)) throw new Error((m || 'value') + ': expected ' + JSON.stringify(b) + ', got ' + JSON.stringify(a)); }

const Brief = require(root('brief.js'));
const { build, withHistory } = require(root('build/publish-brief.js'));
const FIX = require(root('tests/fixtures/brief-rows.json'));
const NOW = '2026-12-07T12:00:00Z';
const clone = o => JSON.parse(JSON.stringify(o));

console.log('\nbuilding a brief');

const brief = build(clone(FIX), NOW, {});

t('a brief built from real-shaped rows passes its own publication checks', () => {
  eq(Brief.validate(brief), [], 'problems');
  eq(brief.body.sections.length, FIX.fights.length, 'one section per fight');
  eq(brief.sample.fight_id, FIX.fights.filter(f => f.is_main_event)[0].id, 'the free sample is the main event');
});

t('every number in a measured line was in the rows it was handed', () => {
  const given = new Set();
  const feed = v => String(v).match(/\d+(\.\d+)?/g) && String(v).match(/\d+(\.\d+)?/g).forEach(n => given.add(String(+n)));
  JSON.stringify(FIX).match(/-?\d+(\.\d+)?/g).forEach(n => { given.add(String(Math.abs(+n))); });
  // Derived only by formatting: a probability as a whole percent, a rate to
  // one decimal, the count of UFC fights, an age from a date of birth.
  FIX.market.forEach(m => { [m.market_p_a, 1 - m.market_p_a].forEach(p => given.add(String(Math.round(p * 100)))); given.add((+Math.abs(m.movement_pts_a || 0)).toFixed(1).replace(/\.0$/, '')); given.add(String(+(+(m.book_spread_pts || 0)).toFixed(1))); });
  FIX.fighters.forEach(f => { given.add(String((f.ufc_wins || 0) + (f.ufc_losses || 0) + (f.ufc_draws || 0)));
    ['slpm', 'sapm', 'td_avg'].forEach(k => f[k] != null && given.add(String(+(+f[k]).toFixed(1))));
    if (f.td_def != null) given.add(String(Math.round(f.td_def)));
    if (f.dob) given.add(String(require(root('build/publish-brief.js')).ageOn(f.dob, NOW))); });
  ['15', '2026', '12', '7', '00'].forEach(n => given.add(String(+n)));   // "per 15 minutes", capture stamps
  brief.body.sections.forEach(s => s.measured.forEach(m => {
    const text = m.text.replace(/\(captured [^)]*\)/, '');
    (text.match(/\d+(\.\d+)?/g) || []).forEach(n =>
      ok(given.has(String(+n)), 'the number ' + n + ' appears in "' + m.text + '" and was not in the input'));
  }));
});

t('every measured line names a source that the brief lists', () => {
  const listed = brief.sources.map(s => s.id);
  brief.body.sections.forEach(s => s.measured.forEach(m => {
    ok(m.source, 'no source: ' + m.text);
    ok(listed.indexOf(m.source) !== -1, m.source + ' is used but not listed');
  }));
  brief.sources.forEach(s => ok(s.name && s.what, 'a source has no description'));
});

t('facts and interpretation are kept apart, and a reading says what it rests on', () => {
  brief.body.sections.forEach(s => {
    ok(Array.isArray(s.measured) && Array.isArray(s.reading), s.title + ' does not separate measured from reading');
    s.reading.forEach(r => { ok(r.basis, 'a reading has no basis'); ok(!('source' in r), 'a reading is dressed as a sourced fact'); });
  });
  const page = read('brief.html');
  ok(/Measured/.test(page) && /CFL’s reading/.test(page) && /interpretation, not a forecast/.test(page), 'brief.html does not label the two parts');
});

t('no storyline is written by the machine', () => {
  brief.body.sections.forEach(s => eq(s.storyline, null, s.title + ' storyline'));
  ok(/No storyline has been written/.test(read('brief.html')), 'the page does not say when there is no storyline');
  const withOne = build(clone(FIX), NOW, { [FIX.fights[0].id]: { text: 'A human note.', author: 'Test Author', written_at: NOW } });
  eq(withOne.body.sections.filter(s => s.storyline).length, 1, 'signed storylines kept');
  const unsigned = build(clone(FIX), NOW, { [FIX.fights[0].id]: { text: 'Anonymous note.' } });
  eq(unsigned.body.sections.filter(s => s.storyline).length, 0, 'an unsigned storyline was published');
});

t('a missing number is left out, never estimated', () => {
  const rows = clone(FIX);
  const debut = rows.fighters[0];
  debut.ufc_wins = 0; debut.ufc_losses = 0; debut.ufc_draws = 0;
  rows.market = [];
  const b = build(rows, NOW, {});
  const s = b.body.sections.filter(x => x.measured.some(m => m.text.indexOf(debut.name) !== -1))[0];
  ok(s.measured.some(m => /no completed fight on record/.test(m.text)), 'a debutant was given statistics');
  ok(!s.measured.some(m => m.text.indexOf(debut.name + ' lands') !== -1), 'a debutant was given a strike rate');
  ok(s.measured.some(m => /has not captured a two-sided price/.test(m.text)), 'a fight with no market was given a price');
  eq(Brief.validate(b), [], 'a brief with gaps is still honest and publishable');
});

t('career rates are left out for a fighter with under three fights, and no reading rests on them', () => {
  const rows = clone(FIX);
  const thin = rows.fighters[0];
  thin.ufc_wins = 1; thin.ufc_losses = 1; thin.ufc_draws = 0;
  const b = build(rows, NOW, {});
  const s = b.body.sections.filter(x => x.measured.some(m => m.text.indexOf(thin.name) !== -1))[0];
  ok(s.measured.some(m => /Career rates are left out/.test(m.text)), 'the page does not say the rates were left out');
  ok(!s.measured.some(m => / lands | absorbs | stops /.test(m.text) && m.text.indexOf(thin.name) === 0), 'a rate was printed on two fights');
  ok(!s.reading.some(r => /Strike volume|Takedown defence|accuracy/i.test(r.text)), 'a reading compared a rate the brief refused to print');
});

t('a record and a layoff are counted from fight results, not taken from a stored total', () => {
  const fighters = [{ id: 1, name: 'A', ufc_wins: 9, ufc_losses: 0 }, { id: 2, name: 'B' }];
  const history = [
    { fighter_a_id: 1, fighter_b_id: 2, winner_id: 1, method: 'KO/TKO', end_round: 2, event_date: '2026-01-10' },
    { fighter_a_id: 2, fighter_b_id: 1, winner_id: 2, method: 'Decision - Unanimous', end_round: 3, event_date: '2026-06-13' },
    { fighter_a_id: 1, fighter_b_id: 2, winner_id: null, method: 'No Contest', end_round: 1, event_date: '2025-03-01' },
    { fighter_a_id: 1, fighter_b_id: 2, winner_id: 1, method: 'KO/TKO', end_round: 1, event_date: '2027-01-01' }
  ];
  const out = withHistory(fighters, history, '2026-12-12');
  eq([out[0].ufc_wins, out[0].ufc_losses, out[0].ufc_no_winner], [1, 1, 1], 'the stored 9-0 survived, or a later fight was counted');
  eq(out[0].last_fight.date, '2026-06-13', 'the last fight is the latest one before the card');
  eq(out[0].last_fight.result, 'lost', 'the last result');
  const b = Brief.measuredFighter(out[0], '2026-12-12');
  ok(b.some(m => /182 days before this card/.test(m.text)), 'the layoff is not the gap between the two dates');
});

t('a development is somebody else\'s report: it needs a named source and a link, and is never a measured line', () => {
  const fid = FIX.fights[0].id;
  const dev = { text: 'Reported as a short-notice replacement.', source_name: 'An Outlet', source_url: 'https://example.com/a', reported_on: '2026-12-01' };
  const b = build(clone(FIX), NOW, {}, { [fid]: [dev], card: [dev] });
  const s = b.body.sections.filter(x => String(x.id).indexOf(String(fid)) !== -1)[0] || b.body.sections[0];
  eq(b.body.sections.filter(x => x.developments.length).length, 1, 'the development landed on one fight');
  eq(b.body.card_notes.length, 1, 'the card note was kept');
  ok(!b.body.sections.some(x => x.measured.some(m => m.text === dev.text)), 'a report was printed as a measurement');
  ok(b.sources.some(x => x.id === 'reports'), 'published reports are not listed as a source');
  eq(Brief.validate(b), [], 'a sourced development blocks publication');
  [{ text: 'No source.' }, { text: 'Bad link.', source_name: 'X', source_url: 'http://example.com' }, { text: 'Take the over, it is a lock.', source_name: 'X', source_url: 'https://example.com' }].forEach(bad => {
    const c = build(clone(FIX), NOW, {}, {});
    c.body.sections[0].developments = [bad];
    ok(Brief.validate(c).length > 0, 'an unsourced or tout-worded development passed: ' + bad.text);
  });
  const page = read('brief.html');
  ok(/Not confirmed by CFL/.test(page) && /Reported developments/.test(page), 'the page does not label developments as reports');
});

t('a movement figure CFL does not trust is withheld in words, and a single capture is not called a move', () => {
  const rows = clone(FIX);
  rows.market[0].movement_withheld = 'CFL\'s movement figure for this fight is withheld: the stored figure does not agree with the captured prices.';
  const b = build(rows, NOW, {});
  const s = b.body.sections.filter(x => x.measured.some(m => /is withheld/.test(m.text)))[0];
  ok(s, 'the withheld reason is not printed');
  ok(!s.measured.some(m => /The market has moved/.test(m.text)), 'a withheld figure was printed anyway');
});

t('the first real draft is a draft, passes every check, and claims nothing it should not', () => {
  const dir = root('research/briefs/drafts');
  const files = fs.readdirSync(dir).filter(f => /\.draft\.json$/.test(f));
  ok(files.length >= 1, 'no draft brief on file');
  files.forEach(f => {
    const d = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'));
    eq(d.status, 'draft', f + ' status'); eq(d.published_at, null, f + ' has a published date');
    eq(Brief.validate(d), [], f + ' fails its own checks');
    eq(d.sample.id, d.body.sections[0].id, f + ': the free sample is not the first section');
    const all = JSON.stringify([d.title, d.sample, d.body]);      // the standing limitations name what CFL does NOT claim
    ok(!/opening line|since open|lock of|best bet|guaranteed|\bpick\b|win probability/i.test(all), f + ' contains a banned phrase');
    ok(!d.body.sections.some(s => s.storyline), f + ' carries a storyline nobody signed off in this repo');
    d.body.sections.forEach(s => (s.developments || []).forEach(x => ok(/^https:\/\//.test(x.source_url) && x.source_name, f + ': unsourced development in ' + s.title)));
  });
});

t('movement below three matched sportsbooks is refused in words, not shown as zero', () => {
  const rows = clone(FIX);
  rows.market[0].movement_pts_a = null; rows.market[0].matched_book_count = 2;
  const b = build(rows, NOW, {});
  const lines = b.body.sections.filter(s => s.fight_id === rows.market[0].fight_id)[0].measured.map(m => m.text).join(' ');
  ok(/No movement figure/.test(lines), 'the refusal is not stated');
});

console.log('\nfight history: counted from rows before the card, never estimated');

// FICTITIOUS rows. Fighter 11 has five fights before the card and one after
// it; fighter 12 has two. Opponents 21 to 25 have histories of their own.
const H = (id, date, a, b, winner, method, endRound, endTime, akd, bkd) => ({ id, event_date: date, event_name: 'Test Night ' + id,
  fighter_a_id: a, fighter_b_id: b, fighter_a_name: 'F' + a, fighter_b_name: 'F' + b, winner_id: winner, method, end_round: endRound, end_time: endTime,
  scheduled_rounds: 3, a_kd: akd || 0, b_kd: bkd || 0 });
const RD = (fight, n, a, b, al, bl, atd, btd, actl, bctl) => ({ fight_id: fight, round_number: n, fighter_a_id: a, fighter_b_id: b,
  a_sig_str_landed: al, b_sig_str_landed: bl, a_td_landed: atd || 0, b_td_landed: btd || 0, a_ctrl_seconds: actl || 0, b_ctrl_seconds: bctl || 0, a_kd: 0, b_kd: 0 });
const HIST = [
  H(1, '2026-10-03', 11, 21, 11, 'Decision - Unanimous', 3, '5:00', 1, 0),
  H(2, '2026-05-02', 22, 11, 11, 'KO/TKO', 1, '2:30', 0, 2),
  H(3, '2025-11-01', 11, 23, 23, 'Submission', 2, '1:00'),
  H(4, '2025-03-01', 11, 24, 11, 'Decision - Split', 3, '5:00'),
  H(5, '2024-06-01', 25, 11, 25, "TKO - Doctor's Stoppage", 3, '0:30', 1, 0),
  H(6, '2026-12-19', 11, 12, 12, 'KO/TKO', 1, '0:40', 0, 1),               // the card itself: must never be read
  H(7, '2026-08-01', 12, 21, 12, 'Decision - Unanimous', 3, '5:00'),
  H(8, '2026-02-01', 12, 22, null, 'Decision - Majority', 3, '5:00')
];
const ROUNDS = [
  RD(1, 1, 11, 21, 20, 10, 1, 0, 60, 0), RD(1, 2, 11, 21, 15, 12), RD(1, 3, 11, 21, 10, 14, 0, 1, 0, 90),
  RD(2, 1, 22, 11, 5, 15),
  RD(3, 1, 11, 23, 8, 6), RD(3, 2, 11, 23, 2, 3, 0, 1, 0, 40),
  RD(4, 1, 11, 24, 30, 20), RD(4, 2, 11, 24, 25, 22), RD(4, 3, 11, 24, 15, 25),
  RD(5, 1, 25, 11, 10, 10), RD(5, 2, 25, 11, 12, 8), RD(5, 3, 25, 11, 4, 1),
  RD(6, 1, 11, 12, 99, 99),
  RD(7, 1, 12, 21, 9, 9), RD(7, 2, 12, 21, 9, 9), RD(7, 3, 12, 21, 9, 9),
  RD(8, 1, 12, 22, 7, 7), RD(8, 2, 12, 22, 7, 7), RD(8, 3, 12, 22, 7, 7)
];
const OPP = [
  { id: 101, event_date: '2026-01-01', fighter_a_id: 21, fighter_b_id: 90, winner_id: 21, method: 'KO/TKO' },
  { id: 102, event_date: '2025-01-01', fighter_a_id: 90, fighter_b_id: 21, winner_id: 90, method: 'Submission' },
  { id: 103, event_date: '2026-11-01', fighter_a_id: 21, fighter_b_id: 91, winner_id: 21, method: 'KO/TKO' },   // after fight 1: not "going in"
  { id: 104, event_date: '2024-01-01', fighter_a_id: 25, fighter_b_id: 92, winner_id: 25, method: 'KO/TKO' }
];
const DATA = { history: HIST, rounds: ROUNDS, oppHistory: OPP };
const CARD = '2026-12-19';
const P = Brief.profile(11, DATA, CARD), Q = Brief.profile(12, DATA, CARD);

t('a round lasts as long as it really lasted, not a flat five minutes', () => {
  eq(Brief.roundSeconds(HIST[1], 1), 150, 'a first-round finish at 2:30');
  eq(Brief.roundSeconds(HIST[4], 2), 300, 'a full round before the finish');
  eq(Brief.roundSeconds(HIST[4], 3), 30, 'the round the fight ended in');
  eq(Brief.roundSeconds(HIST[1], 2), null, 'a round that was never fought');
});

t('recent form, the run and activity are counted from fights before the card only', () => {
  eq(P.fights, 5, 'the fight on the card itself was counted');
  eq(P.last.map(r => r.fight_id), [1, 2, 3, 4, 5], 'most recent first');
  ok(!JSON.stringify(P).includes('"fight_id":6'), 'the card\'s own bout reached the profile');
  eq([P.last[0].result, P.last[2].result, P.last[2].method, P.last[2].round], ['won', 'lost', 'Submission', 2], 'results as recorded');
  eq(P.streak, { result: 'won', n: 2 }, 'the run stops at the first different result');
  eq(P.days_out, 77, 'days since the last fight');
  eq(P.prior_gaps, [154, 182, 245, 273], 'the gaps before the earlier fights');
  eq(P.fights_24m, 4, 'fights in the 24 months before the card (2024-06-01 is outside)');
  eq(Q.streak, { result: 'won', n: 1 }, 'a draw ends a run');
});

t('an opponent\'s record is the one they carried INTO the fight', () => {
  eq(P.last[0].opp_record.text, '1-2', 'fighter 21 going into 2026-10-03 (two earlier losses, one earlier win): a later win was counted');
  eq(P.last[1].opp_record.text, '0-0 (1 with no winner)', 'fighter 22: a draw is neither a win nor a loss');
  eq(P.last[2].opp_record.text, '0-0', 'an opponent with no earlier fight on record');
  eq(P.last[4].opp_record.text, '1-0', 'fighter 25');
  eq([P.opposition.wins, P.opposition.losses, P.opposition.debuts], [2, 2, 2], 'the combined figure is the sum of the five');
});

t('striking and grappling rates use real fight time over the last five fights', () => {
  // seconds: 900 + 150 + 360 + 900 + 630 = 2940 (49 minutes)
  const T = P.tendencies;
  eq(T.totals.seconds, 2940, 'fight time');
  eq(T.totals.landed, 45 + 15 + 10 + 70 + 19, 'landed, from this fighter\'s side in each fight');
  eq(T.totals.absorbed, 36 + 5 + 9 + 67 + 26, 'absorbed');
  eq(T.landed_per_min, Math.round(159 / 49 * 100) / 100, 'landed a minute');
  eq(T.absorbed_per_min, Math.round(143 / 49 * 100) / 100, 'absorbed a minute');
  eq(T.td_per_15, Math.round(1 / (2940 / 900) * 10) / 10, 'takedowns per 15 minutes');
  eq([T.control_share_pct, T.controlled_share_pct], [Math.round(60 / 2940 * 100), Math.round(130 / 2940 * 100)], 'control shares');
  eq(T.fights, 5, 'the number of fights behind it');
});

t('round-by-round averages count only rounds that were fought', () => {
  eq(P.by_round.r1, { rounds: 5, landed_avg: Math.round((20 + 15 + 8 + 30 + 10) / 5 * 10) / 10, absorbed_avg: Math.round((10 + 5 + 6 + 20 + 10) / 5 * 10) / 10 }, 'round 1');
  eq(P.by_round.r2.rounds, 4, 'round 2: one fight ended in round 1');
  eq(P.by_round.r3, { rounds: 3, landed_avg: Math.round((10 + 15 + 1) / 3 * 10) / 10, absorbed_avg: Math.round((14 + 25 + 4) / 3 * 10) / 10 }, 'round 3');
});

t('late-round pace uses only fights that reached round 3, and needs three of them', () => {
  eq(P.reached_r3, 3, 'fights that reached round 3');
  eq(P.late, undefined, 'a 30-second round 3 was rated, or two fights were treated as enough');
  const more = { history: HIST.concat([H(9, '2023-01-01', 11, 24, 11, 'Decision - Unanimous', 3, '5:00')]),
                 rounds: ROUNDS.concat([RD(9, 1, 11, 24, 10, 1), RD(9, 2, 11, 24, 10, 1), RD(9, 3, 11, 24, 5, 1)]), oppHistory: OPP };
  const L = Brief.profile(11, more, CARD).late;
  eq(L.fights, 3, 'three fights with a rateable round 3');
  eq([L.r1_per_min, L.r3_per_min, L.r3_vs_r1_pct], [4, 2, 50], 'round 1 is 60 in 15 minutes, round 3 is 30 in 15 minutes');
});

t('how losses came, and knockdowns, are counted from results', () => {
  eq(P.losses, { total: 2, ko: 1, sub: 1, dec: 0, other: 0, stopped: 2 }, 'a doctor stoppage is a technical knockout');
  eq(P.wins.total, 3, 'wins');
  eq(P.knockdowns, { scored: 3, absorbed: 1, fights: 5 }, 'knockdowns from this fighter\'s side of each fight');
});

const HROWS = clone(FIX);
HROWS.fights = [HROWS.fights[0]];
HROWS.fights[0].fighter_a_id = 11; HROWS.fights[0].fighter_b_id = 12;
HROWS.market = HROWS.market.filter(m => m.fight_id === HROWS.fights[0].id);
HROWS.history = HIST; HROWS.rounds = ROUNDS; HROWS.opp_history = OPP;
const hb = build(clone(HROWS), NOW, {});
const hs = hb.body.sections[0];

t('a brief with fight history passes its checks, and every block says what it is and what is behind it', () => {
  eq(Brief.validate(hb), [], 'problems');
  eq(hb.format, 2, 'format');
  ok(hs.blocks.length >= 8, 'the history blocks are missing');
  hs.blocks.forEach(b => {
    ok(b.kind === 'verified' || b.kind === 'calculated', b.id + ' has no label');
    ok(b.kind !== 'calculated' || b.method, b.id + ' is calculated and does not say how');
    ok(b.source && b.sample, b.id + ' has no source or no sample');
  });
  ok(hs.blocks.filter(b => b.id === 'late')[0].note.indexOf('cardio does not predict winners') !== -1, 'the late-round block does not say cardio does not predict winners');
});

t('too few fights is said in words, not filled with a number', () => {
  const two = hs.blocks.filter(b => b.id === 'tendencies')[0];
  ok(two.table.rows.length === 1 && two.table.rows[0][0] === 'Alex Example', 'a rate was printed for a fighter with two fights');
  ok(two.lines.some(l => /Sam Sample: not enough fights on record \(2; this needs 3\)/.test(l)), 'the gap is not explained: ' + two.lines.join(' '));
  ok(hs.blocks.filter(b => b.id === 'rounds')[0].lines.some(l => /not enough fights on record/.test(l)), 'round averages printed on two fights');
  const none = clone(HROWS); none.history = HIST.filter(h => h.fighter_a_id !== 12 && h.fighter_b_id !== 12);
  const nb = build(none, NOW, {}), form = nb.body.sections[0].blocks.filter(b => b.id === 'form-12')[0];
  ok(/not enough fights on record/.test(form.lines[0]) && !form.table, 'a fighter with no fight on record was given a form table');
  ok(nb.overview.lines.some(l => /1 of 2 fighters have no completed fight on record.*Sam Sample/.test(l.text)), 'the overview does not count the fighter with no history');
  eq(Brief.validate(nb), [], 'a brief with a debutant is still publishable');
});

t('every line wears one of four labels, a calculated one says how, and the brief says it holds no prediction', () => {
  hb.body.sections.forEach(s => s.measured.forEach(m => {
    ok(m.kind === 'verified' || m.kind === 'calculated', 'unlabelled: ' + m.text);
    ok(m.kind !== 'calculated' || m.method, 'no method: ' + m.text);
  }));
  const kinds = k => hs.measured.filter(m => m.kind === k).map(m => m.text).join(' ');
  ok(/reach is/.test(kinds('verified')) && /lands/.test(kinds('verified')) && /Best captured price/.test(kinds('verified')), 'a published figure is not labelled verified');
  ok(/in the fights CFL has on record/.test(kinds('calculated')) && /days before this card/.test(kinds('calculated')) && /margin removed/.test(kinds('calculated')), 'CFL arithmetic is not labelled calculated');
  eq(hb.overview.labels.map(l => l.name), ['VERIFIED STATISTIC', 'CALCULATED METRIC', 'EDITORIAL READING', 'REPORTED BY OTHERS'], 'the four labels');
  ok(/PREDICTION/.test(hb.overview.no_predictions) && /contains none/.test(hb.overview.no_predictions), 'no statement that there is no prediction');
  const a = clone(hb); delete a.body.sections[0].measured[1].kind;
  ok(Brief.validate(a).length > 0, 'an unlabelled line passed');
  const b = clone(hb); delete b.body.sections[0].measured[1].method;
  ok(Brief.validate(b).length > 0, 'a calculated line with no method passed');
  const c = clone(hb); c.overview.no_predictions = '';
  ok(Brief.validate(c).length > 0, 'a brief that does not disclaim predictions passed');
  const d = clone(hb); delete d.overview;
  ok(Brief.validate(d).length > 0, 'a brief with no overview passed');
  const page = read('brief.html');
  ok(/cflBrief\.LABELS/.test(page) && /chip\('reading'\)/.test(page) && /chip\('reported'\)/.test(page) && /noPredictions/.test(page), 'brief.html does not show the labels');
});

console.log('\ntalking points');

t('a talking point restates a figure in the section and points at it', () => {
  ok(hs.talking_points.length >= 3 && hs.talking_points.length <= 5, hs.talking_points.length + ' talking points');
  const ids = hs.blocks.map(b => b.id).concat(['measured']);
  hs.talking_points.forEach(p => {
    ok(p.refs.length && p.refs.every(r => ids.indexOf(r) !== -1), 'a talking point points nowhere: ' + p.text);
    ok(!/\b(should|will|likely|because|better|advantage)\b/i.test(p.text), 'judgement in: ' + p.text);
  });
  ok(hs.talking_points.some(p => p.text === 'Sam Sample has not fought in 140 days.'), 'the layoff line (the longer of the two layoffs) is not the plain restatement: ' + JSON.stringify(hs.talking_points.map(p => p.text)));
  ok(hs.talking_points.some(p => p.text === 'Alex Example has won 2 fights in a row at UFC events.'), 'the run line');
});

t('pick, forecast, cause or quality language in a talking point fails validation', () => {
  ['Alex Example should win this one.', 'Alex Example will take over late.', 'Alex Example is likely to land more.', 'Expect a finish.',
   'Alex Example is the pick.', 'Alex Example is the better striker.', 'Alex Example has the advantage on the feet.', 'Sam Sample lost because of a knee injury.',
   'Alex Example has a new camp.', 'Sam Sample is hungry.', 'Alex Example is the favourite.', 'Bet the over.', 'Alex Example has momentum.',
   'Sam Sample has a weak chin.', 'Look for Alex Example to wrestle.', 'Alex Example is a dangerous finisher.'].forEach(text => {
    const b = clone(hb);
    b.body.sections[0].talking_points = [{ text, refs: ['measured'], kind: 'calculated' }];
    ok(Brief.validate(b).length > 0, 'accepted: "' + text + '"');
  });
});

t('a talking point with a number that is not in its figures, with no reference, or beyond five, fails', () => {
  const b = clone(hb); b.body.sections[0].talking_points = [{ text: 'Alex Example has not fought in 999 days.', refs: ['run-11'], kind: 'calculated' }];
  ok(Brief.validate(b).some(p => /999/.test(p)), 'an invented number passed');
  const c = clone(hb); c.body.sections[0].talking_points = [{ text: 'Alex Example has not fought in 77 days.', refs: [], kind: 'calculated' }];
  ok(Brief.validate(c).length > 0, 'a talking point with no reference passed');
  const d = clone(hb); d.body.sections[0].talking_points = [{ text: 'Alex Example has not fought in 77 days.', refs: ['no-such-block'], kind: 'calculated' }];
  ok(Brief.validate(d).length > 0, 'a talking point pointing at a missing block passed');
  const e = clone(hb); const one = e.body.sections[0].talking_points[0]; e.body.sections[0].talking_points = [one, one, one, one, one, one];
  ok(Brief.validate(e).length > 0, 'six talking points passed');
});

console.log('\nthe card as a whole');

t('unusual findings are extremes of printed figures, each with its source and what it was picked from', () => {
  const u = hb.body.unusual;
  ok(u.length >= 5, 'too few findings');
  u.forEach(x => ok(x.kind === 'calculated' && x.method && x.source && x.sample, 'a finding is missing its label, source or sample: ' + x.text));
  ok(u.some(x => x.text === 'Longest layoff on the card: Sam Sample, 140 days since the last fight on record.'), 'longest layoff: ' + u.map(x => x.text).join(' | '));
  ok(u.some(x => /^Most UFC fights on record: Alex Example, 5\.$/.test(x.text)), 'most experience');
  ok(u.some(x => /^Biggest reach gap: 2 inches/.test(x.text)), 'reach gap');
});

t('a withheld movement figure is never the "largest move", and a refused one is not a zero', () => {
  const rows = clone(HROWS);
  rows.market[0].movement_pts_a = -27; rows.market[0].movement_withheld = 'CFL\'s movement figure for this fight is withheld: it does not agree with the captured prices.';
  const b = build(rows, NOW, {});
  ok(!JSON.stringify(b.body.unusual).includes('27'), 'the withheld figure was printed as a finding');
  ok(b.body.unusual.some(x => /No fight on the card has a movement figure CFL will print/.test(x.text)), 'the absence is not stated');
  ok(!b.body.sections[0].talking_points.some(p => /27/.test(p.text)), 'the withheld figure reached a talking point');
  eq(Brief.movementPublishable({ movement_pts_a: null }), false, 'a refused figure');
  eq(Brief.movementPublishable({ movement_pts_a: 1.2, baseline_at: '2026-12-01T00:00:00Z', last_updated: '2026-12-01T00:00:00Z' }), false, 'a single capture');
});

t('the overview is public: card, counts, labels, edition and what changed since', () => {
  ok(hb.overview.lines.length >= 3 && /1 of 1 bout has sportsbook prices/.test(hb.overview.lines.map(l => l.text).join(' ')), 'counts: ' + hb.overview.lines.map(l => l.text).join(' | '));
  eq(hb.overview.edition.kind, 'pre_event', 'an ordinary brief is a pre-event brief');
  const rows = clone(HROWS); rows.edition = { kind: 'historical_demonstration', assembled_on: '2026-12-21', data_frozen_on: '2026-12-14' };
  const h = build(rows, NOW, {});
  ok(/historical demonstration/.test(h.overview.since_written) && /assembled on 2026-12-21/.test(h.overview.since_written) &&
     /frozen on 2026-12-14/.test(h.overview.since_written) && /Results are deliberately left out/.test(h.overview.since_written), h.overview.since_written);
  ok(/v_event_brief_index AS\s+SELECT[^;]*b\.overview/.test(read('research/commercial/product_access.DRAFT.sql')), 'the public view does not carry the overview');
  ok(!/v_event_brief_index[\s\S]{0,400}unusual/.test(read('research/commercial/product_access.DRAFT.sql')), 'unusual findings leaked into the public view');
  const page = read('brief.html');
  ok(/overviewHtml\(b\.overview\)/.test(page) && /unusualHtml\(full\.unusual\)/.test(page), 'the page does not show the overview to everyone and the findings to members');
});

console.log('\nthe historical demonstration (UFC 335)');

const V1 = JSON.parse(read('research/briefs/drafts/ufc-335-oliveira-vs-lopes.draft.json'));
const V2 = JSON.parse(read('research/briefs/drafts/ufc-335-oliveira-vs-lopes.v2.draft.json'));
const ROWS335 = JSON.parse(read('research/briefs/ufc-335.rows.json'));

t('it is rebuilt by the same pipeline from the rows on file, and comes out identical', () => {
  const again = build(clone(ROWS335), V2.built_at, {}, JSON.parse(read('research/briefs/ufc-335.developments.json')).developments);
  eq(JSON.stringify(again.body), JSON.stringify(V2.body), 'the committed draft is not what the rows produce');
});

t('every line frozen before the card is still there, word for word', () => {
  eq(V2.body.sections.map(s => s.id), V1.body.sections.map(s => s.id), 'the bouts or their order changed');
  V1.body.sections.forEach((s, i) => {
    eq(V2.body.sections[i].measured.map(m => [m.text, m.sample || null]), s.measured.map(m => [m.text, m.sample || null]), s.title + ' measured lines');
    eq(V2.body.sections[i].reading, s.reading, s.title + ' readings');
    eq(V2.body.sections[i].developments, s.developments, s.title + ' developments');
  });
  eq(V2.data_as_of, V1.data_as_of, 'the market capture time moved');
});

t('nothing from the card or after it is in the rows', () => {
  const cut = Date.parse(ROWS335.cutoff);
  eq(ROWS335.cutoff, ROWS335.event.event_date, 'the cutoff is not the card date');
  ROWS335.history.concat(ROWS335.opp_history).forEach(h => ok(Date.parse(h.event_date) < cut, 'fight ' + h.id + ' is dated ' + h.event_date));
  const ids = {}; ROWS335.history.forEach(h => { ids[h.id] = true; });
  ROWS335.rounds.forEach(r => ok(ids[r.fight_id], 'a round from a fight outside the history: ' + r.fight_id));
  ROWS335.fights.forEach(f => { ok(!ids[f.id], 'a card bout is in the history'); ['winner_id', 'method', 'end_round', 'end_time'].forEach(k => ok(!(k in f), 'the card\'s bout rows carry ' + k)); });
  ok(!/"(wins|losses|ufc_wins|updated_at)"/.test(JSON.stringify(ROWS335.fighters)), 'stored fighter totals, which are refreshed after a card, are in the rows');
});

t('it says what it is: a historical demonstration, a draft, with no result and no forecast in it', () => {
  eq(V2.edition, 'historical demonstration', 'the marker field');
  eq(V2.overview.edition.kind, 'historical_demonstration', 'the overview');
  ok(/2026-12-14/.test(V2.overview.since_written) && /2026-12-07/.test(V2.overview.since_written), 'the dates are not stated');
  const all = JSON.stringify(V2);
  ok(!/2026-12-1[2-9]T|defeated|beat |knocked out Charles|won the main event/.test(all.replace(/"built_at":"[^"]*"|"updated_at":"[^"]*"/g, '')), 'something dated on or after the card is in the brief');
  V2.body.sections.forEach(s => ok(s.talking_points.length <= 5 && s.talking_points.length >= 2, s.title + ' has ' + s.talking_points.length + ' talking points'));
});

t('the contradictory movement figure for Pereira vs Pavlovich is withheld in words everywhere', () => {
  const s = V2.body.sections.filter(x => x.fight_id === 53244)[0];
  ok(s.measured.some(m => /movement figure for this fight is withheld/.test(m.text)), 'the refusal is not printed');
  ok(!s.measured.concat(s.talking_points).some(m => /has moved|27/.test(m.text)), 'a movement number is printed for this fight');
  ok(!V2.body.unusual.some(x => /Largest market move/.test(x.text) && /Pereira/.test(x.text)), 'the withheld figure is a card-level finding');
});

t('the market rows read back from a frozen brief print the same lines again', () => {
  const R = require(root('build/brief-rows.js'));
  V1.body.sections.forEach(s => {
    const f = ROWS335.fights.filter(x => x.id === s.fight_id)[0];
    const m = R.marketFromDraft(s, f);
    eq(Brief.measuredMarket(f, m).map(x => x.text), s.measured.filter(x => x.source === 'odds').map(x => x.text), s.title);
  });
});

console.log('\nwhat a brief may not say');

t('a brief with a pick, a profit claim or an opening line cannot be published', () => {
  ['Take the pick here.', 'This is a lock.', 'There is an edge on the favourite.', 'He will win.', 'Guaranteed profit.',
   'It has moved since the opening line.', 'Two units on the underdog.', 'Our model likes her.'].forEach(text => {
    const b = clone(brief);
    b.body.sections[0].reading.push({ text, basis: 'x' });
    ok(Brief.validate(b).length > 0, 'accepted: "' + text + '"');
  });
});

t('a brief without sources, limitations, a sample or a data time cannot be published', () => {
  [['sources', []], ['limitations', []], ['sample', null], ['data_as_of', null]].forEach(([k, v]) => {
    const b = clone(brief); b[k] = v;
    ok(Brief.validate(b).length > 0, 'accepted with no ' + k);
  });
  const b = clone(brief); delete b.body.sections[0].measured[0].source;
  ok(Brief.validate(b).length > 0, 'accepted an unsourced line');
});

t('the standing limitations say what a brief is not', () => {
  const all = Brief.LIMITATIONS.join(' ');
  ok(/not live quotes/.test(all), 'does not say prices are captures');
  ok(/does not name a winner/.test(all) && /not betting advice/.test(all), 'does not say it is not advice');
  ok(/never seen a sportsbook's opening line/.test(all), 'does not disclaim the opener');
});

console.log('\npublishing');

t('publishing is a deliberate act: on no schedule, and drafts by default', () => {
  const src = read('build/publish-brief.js');
  ok(/status: publish \? 'published' : 'draft'/.test(src), 'the publisher does not default to draft');
  ok(/Brief\.validate\(brief\)/.test(src) && /NOT SAVED/.test(src), 'the publisher does not refuse a failing brief');
  fs.readdirSync(root('.github/workflows')).forEach(f =>
    ok(!/publish-brief/.test(read('.github/workflows/' + f)), f + ' publishes briefs unattended'));
});

t('the page shows when a brief was published, updated and how old its data is', () => {
  const page = read('brief.html');
  ['published_at', 'updated_at', 'data_as_of'].forEach(k => ok(page.indexOf(k) !== -1, 'brief.html does not show ' + k));
  ok(/Where the numbers come from/.test(page) && /What this brief cannot tell you/.test(page), 'no sources or limitations block');
  ok(/v_event_brief_full/.test(page), 'the full body is not read from the gated view');
  ok(!/from\('event_briefs'\)/.test(page), 'brief.html reads the table directly');
});

console.log('\n  ' + pass + ' passed' + (fail ? ', ' + fail + ' FAILED' : '') + ' — nothing in a brief was made up.\n');
process.exit(fail ? 1 : 0);
