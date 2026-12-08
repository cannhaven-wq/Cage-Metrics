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
