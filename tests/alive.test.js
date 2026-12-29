/* ==========================================================================
   tests/alive.test.js — the facts, the news list and the file behind the home
   page's moving parts (D-039). Run:  node tests/alive.test.js
   ========================================================================== */
'use strict';
const fs = require('fs');
const path = require('path');
const A = require('../alive.js');
const X = require('../build/home-extras.js');
const read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
let passed = 0; const failures = [];
function t(name, fn) { try { fn(); passed += 1; } catch (e) { failures.push(name + '\n      ' + e.message); } }
function ok(c, what) { if (!c) throw new Error(what || 'expected truthy'); }
function eq(a, b) { if (JSON.stringify(a) !== JSON.stringify(b)) throw new Error('got ' + JSON.stringify(a) + ', wanted ' + JSON.stringify(b)); }

const TODAY = '2026-12-29';
const f = (id, name, o) => Object.assign({ id, name, wins: 10, losses: 3, draws: 0 }, o);
const h = (date, res, o) => Object.assign({ date, res, id: 1, oppId: 99, opp: 'Someone Else', method: 'Decision - Unanimous', round: 3, time: '5:00' }, o);
const texts = l => l.map(x => x.text);

t('surnames: suffixes are skipped and two-part names stay whole', () => {
  eq(['Michael Aswell Jr.', 'Benoit Saint Denis', 'Junior Dos Santos', 'Joshua Van', 'Prince'].map(A.last), ['Aswell', 'Saint Denis', 'Dos Santos', 'Van', 'Prince']);
});
t('two priced fighters with one surname both get full names', () => {
  const say = A.displayNames(['Yair Rodriguez', 'Daniel Rodriguez', 'Steve Garcia']);
  eq([say('Yair Rodriguez'), say('Steve Garcia')], ['Yair Rodriguez', 'Garcia']);
});
t('history: only finished fights before the date, newest first, from each side', () => {
  const rows = [
    { id: 1, fighter_a_id: 1, fighter_b_id: 2, fighter_a_name: 'A', fighter_b_name: 'B', winner_id: 2, method: 'KO/TKO', end_round: 1, end_time: '0:58', events: { event_date: '2025-01-01' } },
    { id: 2, fighter_a_id: 1, fighter_b_id: 3, winner_id: null, method: 'Overturned', events: { event_date: '2025-06-01' } },
    { id: 3, fighter_a_id: 1, fighter_b_id: 3, winner_id: 1, method: null, events: { event_date: '2025-07-01' } },
    { id: 4, fighter_a_id: 1, fighter_b_id: 3, winner_id: 1, method: 'KO/TKO', events: { event_date: TODAY } },
  ];
  const H = A.history(rows, [1, 2], TODAY);
  eq(H[1].map(x => x.res), ['N', 'L']); eq(H[2].map(x => [x.res, x.opp]), [['W', 'A']]);
});
t('a rematch names the winner, how and the year', () => {
  const l = A.facts(f(1, 'Sean Strickland'), f(2, 'Nassourdine Imavov'), [h('2023-01-14', 'W', { oppId: 2 })], [h('2023-01-14', 'L', { oppId: 1 })], TODAY);
  eq(l[0], { kind: 'They have met', text: 'Strickland won their first fight on the judges’ cards in 2023' });
});
t('a debut is never claimed when the past fights did not load', () => {
  ok(!texts(A.facts(f(1, 'A One'), f(2, 'B Two'), null, null, TODAY)).some(x => /First time/.test(x)));
  ok(texts(A.facts(f(1, 'A One'), f(2, 'B Two'), [], [h('2026-10-01', 'W')], TODAY)).includes('First time in the UFC for One'));
});
t('unbeaten needs a known, clean record', () => {
  const none = [h('2026-10-01', 'W')];
  ok(!texts(A.facts(f(1, 'A', { wins: null, losses: null }), f(2, 'B', { wins: 0, losses: 0 }), none, none, TODAY)).some(x => /unbeaten|never lost/.test(x)));
  ok(texts(A.facts(f(1, 'A', { losses: 0 }), f(2, 'B'), none, none, TODAY)).includes('A has never lost: 10-0'));
});
t('fast finish, streaks and shares are counted, not guessed', () => {
  const ko = (d, time) => h(d, 'W', { method: 'KO/TKO', round: 1, time });
  const l = texts(A.facts(f(1, 'Jorge Masvidal'), f(2, 'Mike Perry'), [ko('2026-01-04', '0:05'), ko('2026-01-03', '2:00'), ko('2026-01-02', '2:00'), ko('2026-01-01', '2:00')], [h('2026-01-01', 'L')], TODAY));
  ok(l.includes('Masvidal once beat Someone Else in 5 seconds')); ok(l.includes('Masvidal has won 4 UFC fights in a row')); ok(l.includes('All 4 UFC wins for Masvidal are knockouts'));
});
t('a shared opponent is told the right way round', () => {
  const l = texts(A.facts(f(1, 'Sean Brady'), f(2, 'Gabriel Bonfim'), [h('2024-01-01', 'L', { oppId: 7, opp: 'Belal Muhammad' })], [h('2025-01-01', 'W', { oppId: 7, opp: 'Belal Muhammad' })], TODAY));
  ok(l.includes('Bonfim beat Belal Muhammad. Muhammad beat Brady'), l.join('; '));
});
t('no fact says who will win', () => {
  ok(!/\b(will win|should win|pick|favou?rs|edge|likely to)\b/i.test(read('alive.js').split('// Browser half')[0].replace(/^\s*(\/\/|\*).*$/gm, '').replace(/\/\*[\s\S]*?\*\//g, '')));
});
t('no more than two fights on a card lead with the same kind', () => {
  const l = [{ kind: 'Reach' }, { kind: 'Stance' }];
  eq(A.varyLeads([l, l, l]).map(x => x[0].kind), ['Reach', 'Reach', 'Stance']);
});

const P = (d, p) => ({ t: Date.parse(d + 'T12:00:00Z'), p });
t('a favorite change is dated to the check that crossed the middle', () => {
  const m = A.moveDay([P('2026-12-03', .58), P('2026-12-19', .57), P('2026-12-25', .43), P('2026-12-29', .43)]);
  eq([m.flipped, m.towardA, m.day], [true, false, '2026-12-25']);
});
t('a move with no change of favorite is dated to its biggest step that way', () => {
  const m = A.moveDay([P('2026-11-01', .52), P('2026-11-10', .54), P('2026-11-20', .50), P('2026-12-22', .55), P('2026-12-29', .56)]);
  eq([m.flipped, m.towardA, m.day], [false, true, '2026-12-22']);
  eq(A.moveDay([P('2026-11-01', .52)]), null);
});
t('news: newest first, grouped when a whole card is priced, nothing old or in the future', () => {
  const pr = (firstSeen, eventId) => ({ firstSeen, eventId, eventDate: '2027-01-16', names: ['A', 'B'], href: 'x' });
  const l = A.whatsNew({ today: TODAY, priced: [pr('2026-12-28T12:00:00Z', 1), pr('2026-12-28T12:00:00Z', 1), pr('2026-12-28T12:00:00Z', 1), pr('2026-09-01T12:00:00Z', 2)],
    moves: [{ day: '2026-12-29', flipped: true, up: 'Bonfim', down: 'Brady', href: 'y' }],
    results: [{ date: '2026-12-12', winner: 'Lopes', loser: 'Oliveira', method: 'KO/TKO', round: 1, time: '0:58' }, { date: '2026-12-05', winner: 'Kopylov', loser: 'Adesanya', method: 'Decision - Split', upset: true }] });
  eq(l.map(x => x.text), ['Bonfim passed Brady as the favorite', 'First prices for 3 fights on Jan 16', 'Lopes knocked out Oliveira in 58 seconds', 'Kopylov upset Adesanya on the judges’ cards']);
});
t('today is only said of today', () => {
  eq([A.relDay(TODAY, TODAY), A.relDay('2026-12-28', TODAY), A.relDay('2026-12-20', TODAY)], ['Today', 'Yesterday', 'Dec 20']);
});
t('this day in history looks ahead over New Year and stops at 30 days', () => {
  eq(A.onThisDay({ '01-02': [1] }, TODAY).inDays, 4); eq(A.onThisDay({ '03-02': [1] }, TODAY), null);
});

const q = (book_id, at, fair_a) => ({ book_id, at, fair_a });
t('last card: the chance is the morning price, never one from during the fights, and needs 3 sportsbooks', () => {
  const m = '2026-12-12T02:00:00Z', late = '2026-12-13T03:00:00Z';
  eq(X.chanceBefore([q(1, m, .3), q(2, m, .32), q(3, m, .4), q(3, late, .99), q(4, late, .99)], '2026-12-12'), .32);
  eq(X.chanceBefore([q(1, m, .3), q(2, m, .32), q(3, '2026-11-01T00:00:00Z', .4)], '2026-12-12'), null);
});
t('last card: an upset is a winner the odds had under half; no-contests are left out', () => {
  const m = '2026-12-12T02:00:00Z', fight = (id, w) => ({ id, fighter_a_id: 1, fighter_b_id: 2, fighter_a_name: 'Ann', fighter_b_name: 'Bea', winner_id: w, method: 'KO/TKO', end_round: 1, end_time: '0:58' });
  const books = [q(1, m, .75), q(2, m, .75), q(3, m, .75)];
  const u = X.upsets({ name: 'UFC 335: X vs. Y', event_date: '2026-12-12' }, [fight(1, 2), fight(2, 1), fight(3, null)], { 1: books, 2: books, 3: books });
  eq(u.event, 'UFC 335'); eq(u.winners.map(w => [w.n, w.p, w.u]), [['Ann', 75, 0], ['Bea', 25, 1]]); eq(u.winners[0].how, 'Knockout, 58 seconds');
});
t('history days: feeder-tournament finals are not title fights, and non-UFC cards are left out', () => {
  const r = o => Object.assign({ id: 1, event_name: 'UFC 1', event_date: '2023-12-30', fighter_a_id: 1, fighter_b_id: 2, fighter_a_name: 'A', fighter_b_name: 'B', winner_id: 1, method: 'Submission', end_round: 2, end_time: '1:00', is_title_fight: true, scheduled_rounds: 5 }, o);
  const d = X.historyDays([r({}), r({ id: 2, scheduled_rounds: 3 }), r({ id: 3, event_name: 'Road to UFC 5' })], TODAY);
  eq(d['12-30'].map(x => x.id), [1]); eq(d['12-30'][0].how, 'by tap-out in round 2');
});

t('the pages load it, and the price strip sits under the menu', () => {
  ['index.html', 'market.html', 'fight.html'].forEach(p => {
    const s = read(p);
    ok(s.includes('id="alTape"') && /alive\.js\?v=/.test(s) && /alive\.css\?v=/.test(s), p);
    ok(s.indexOf('market.js?') < s.indexOf('alive.js?'), p + ' loads alive.js before market.js');
  });
});
t('one pause button stops everything, and reduced motion is respected', () => {
  ok(/prefers-reduced-motion/.test(read('alive.css')) && /prefers-reduced-motion/.test(read('alive.js')));
  ok(/if \(still \|\| document\.hidden\) return/.test(read('alive.js')), 'the facts keep rotating while paused');
});
t('home-extras.json is there, has the right shape, and prerender.yml rebuilds it', () => {
  const j = JSON.parse(read('home-extras.json'));
  ok(Object.keys(j.days).length > 5 && Object.keys(j.days).every(k => /^\d\d-\d\d$/.test(k)));
  if (j.upsets) j.upsets.winners.forEach(w => ok(w.n && w.l && w.p > 0 && w.p < 100 && (w.u === 1) === (w.p < 50 && w.u === 1)));
  ok(/run: npm run home-extras/.test(read('.github/workflows/prerender.yml')) && /git add .*home-extras\.json/.test(read('.github/workflows/prerender.yml')));
});

if (failures.length) { console.log('  ' + passed + ' passed, ' + failures.length + ' FAILED'); failures.forEach(x => console.log('  ✗ ' + x)); process.exit(1); }
console.log('  ' + passed + ' passed');
