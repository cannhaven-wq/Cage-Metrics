/* tests/similar-fights.test.js — the counting rules behind "Similar past
   fights" (similar-fights.js) and "Where the best price is" (market.js).
   Run:  node tests/similar-fights.test.js */
'use strict';
const fs = require('fs'), path = require('path');
const S = require('../similar-fights.js');
let passed = 0; const failures = [];
function t(name, fn) { try { fn(); passed++; } catch (e) { failures.push(name + ' — ' + e.message); } }
function eq(a, b, m) { if (JSON.stringify(a) !== JSON.stringify(b)) throw new Error((m || '') + ' got ' + JSON.stringify(a) + ', want ' + JSON.stringify(b)); }
const ok = (c, m) => { if (!c) throw new Error(m || 'expected truthy'); };

let id = 100;
const man = (ht, reach, stance, dob, x) => Object.assign({ id: ++id, name: 'F' + id, sex: 'M', height_in: ht, reach_in: reach, stance, dob }, x);
const bout = (fa, fb, winner, x) => Object.assign({ id: ++id, fa, fb, winner_id: winner.id, method: 'KO/TKO', end_round: 1, end_time: '2:00', is_active: true, events: { event_date: '2020-01-01' } }, x);
const A = man(74, 78, 'Southpaw', '1997-01-01', { id: 1, name: 'Al Long' });
const B = man(70, 71, 'Orthodox', '1990-01-01', { id: 2, name: 'Bo Short' });
const o = { today: '2027-01-01', fightDate: '2027-02-01', fightId: 9, weightClass: 'Lightweight' };
const long = () => man(74, 78, 'Southpaw', '1990-01-01'), short = () => man(70, 71, 'Orthodox', '1983-01-01');

t('counts by body, never by which corner the source wrote first', () => {
  const l1 = long(), s1 = short(), l2 = long(), s2 = short();
  const m = S.match([bout(l1, s1, l1), bout(s2, l2, l2)], A, B, o);
  eq([m.wide.aWon, m.wide.bWon, m.wide.sided], [2, 0, 2]);
});
t('a fight that fits both ways round is not credited to a side', () => {
  const T1 = man(70, 72, 'Orthodox', '1997-01-01', { id: 1 }), T2 = man(70, 72, 'Orthodox', '1997-01-01', { id: 2 });
  const x = man(70, 72, 'Orthodox', '1990-01-01'), y = man(70, 72, 'Orthodox', '1990-01-01');
  const m = S.match([bout(x, y, x)], T1, T2, o);
  eq([m.wide.n, m.wide.sided], [1, 0]);
});
t('age is age on the night of the past fight, not today', () => {
  const l = long(), s = short();
  ok(S.match([bout(l, s, l)], A, B, o).exact.n === 1, 'same age then, should be dead-on');
  const l2 = man(74, 78, 'Southpaw', '1997-01-01'), s2 = man(70, 71, 'Orthodox', '1990-01-01');
  ok(S.match([bout(l2, s2, l2)], A, B, o).exact.n === 0, 'same age today is not the same age then');
});
t('women’s and men’s fights are never mixed, retired bookings and other cards are out', () => {
  const l = long(), s = short(), F = { sex: 'F' };
  const rows = [bout(Object.assign(long(), F), Object.assign(short(), F), l), bout(l, s, l, { is_active: false }),
    bout(l, s, l, { events: { event_date: '2027-01-01' } }), bout(l, s, l, { events: { event_date: '2001-01-01' } }),
    bout(l, s, l, { winner_id: null }), bout(l, s, l, { id: 9 })];
  rows[0].winner_id = rows[0].fa.id;
  eq(S.match(rows, A, B, o).all.length, 0);
});
t('an earlier meeting is not a “similar” fight', () => {
  const m = S.match([bout(A, B, A)], A, B, o);
  eq(m.wide.n, 0);
});
t('today’s fighter only ever stands in for himself', () => {
  const T1 = man(70, 72, 'Orthodox', '1997-01-01', { id: 1 }), T2 = man(70, 72, 'Orthodox', '1997-01-01', { id: 2 });
  const y = man(70, 72, 'Orthodox', '1990-01-01');
  const m = S.match([bout(y, T1, T1)], T1, T2, o);
  eq([m.wide.sided, m.wide.aWon, m.list[0].asA.id], [1, 1, 1]);
});
t('the ladder stops at the first rung with enough fights and says which', () => {
  const rows = []; for (let i = 0; i < 60; i++) { const l = man(74, 78, 'Orthodox', '1970-01-01'), s = short(); rows.push(bout(l, s, i % 2 ? l : s)); }
  const m = S.match(rows, A, B, o);
  eq([m.exact.n, m.wide.n, m.wide.rung, m.wide.aWon], [0, 60, S.LADDER[2], 30]);
  eq(S.rungWords(m.wide.rung), 'within 1 inch in height and reach, any stance, any age');
});
t('every rung is at least as loose as the one before', () => {
  S.LADDER.slice(1).forEach((r, i) => { const p = S.LADDER[i];
    ok(r.ht >= p.ht && r.reach >= p.reach && (r.age == null || (p.age != null && r.age >= p.age)) && (!r.stance || p.stance), 'rung ' + i); });
});
t('over 2.5 rounds is the 2:30 mark of round three', () => {
  const f = (r, tm, m) => S.pastTwoAndAHalf({ end_round: r, end_time: tm, method: m || 'KO/TKO' });
  eq([f(2, '4:59'), f(3, '2:30'), f(3, '2:31'), f(3, '5:00', 'Decision - Split'), f(4, '0:10')], [false, false, true, true, true]);
});
t('style is the UFC’s own label; MMA and Freestyle are not a style', () => {
  eq(['MMA', 'Freestyle', null, 'Boxer', 'Wrestling'].map(S.styleGroup), [null, null, null, 'striker', 'grappler']);
  const mk = (x, y, w) => { const a = man(70, 70, 'Orthodox', '1990-01-01', { fighting_style: x }), b = man(70, 70, 'Orthodox', '1990-01-01', { fighting_style: y }); return bout(a, b, w ? a : b); };
  const rows = []; for (let i = 0; i < 40; i++) rows.push(i % 2 ? mk('Boxer', 'Judo', i < 10) : mk('Judo', 'Boxer', i < 10));
  const g = Object.assign({}, A, { fighting_style: 'Wrestler' }), s = Object.assign({}, B, { fighting_style: 'Striker' });
  const r = S.styles(rows, g, s, o);
  eq([r.n, r.grapplerWon], [40, 5 + 15]);
  eq(S.styles(rows.slice(0, 5), g, s, o), null, 'too few fights');
});
t('no height, no guess', () => {
  eq(S.match([], Object.assign({}, A, { height_in: null }), B, o).reason, 'no_height');
});
t('the section says it is history, prints its counts and escapes names', () => {
  const l = man(74, 78, 'Southpaw', '1990-01-01', { name: '<b>x' }), s = short();
  const m = S.match([bout(l, s, l)], A, B, o);
  const out = S.html({ a: A, b: B, weightClass: 'Lightweight', formOk: true, poolOk: true, match: m, vsA: null, vsB: null, styles: null, meetings: [], shared: [] },
    { esc: v => String(v).replace(/</g, '&lt;'), last: n => n.split(' ').pop(), date: d => d, height: String, reach: String, fighterUrl: i => 'f' + i, resultFor: () => 'W', shortMethod: v => v });
  ok(/not a pick/i.test(out) && /1 of 1/.test(out) && /First time these two meet/.test(out), out);
  ok(!out.includes('<b>x'), 'name not escaped');
  ok(!/likely|should win|favou?red|edge|bet on/i.test(out), 'reads like advice');
});

// market.js is a browser file; give it a window.
const win = {}; new Function('window', 'document', fs.readFileSync(path.join(__dirname, '..', 'market.js'), 'utf8'))(win, {});
t('best price: highest number wins, and an old one is not where we send people', () => {
  const q = (book_name, x, captured_at) => ({ book_name, american_odds_a: x, american_odds_b: x, captured_at });
  const w = win.cflMarket.whereToBet([q('Old', 200, '2026-12-20T00:00:00Z'), q('X', 118, '2026-12-29T10:00:00Z'), q('Y', 124, '2026-12-29T12:00:00Z'), q('Z', 124, '2026-12-29T12:00:00Z')], 'a');
  eq([w.tied.map(r => r.book), w.next.map(r => r.book), w.older.book], [['Y', 'Z'], ['X'], 'Old']);
  eq(win.cflMarket.whereToBet([], 'a'), null);
  eq(win.cflMarket.whereToBet([q('X', -140, '2026-12-29T10:00:00Z'), q('Y', -109, '2026-12-29T10:00:00Z')], 'b').best.book, 'Y');
});

if (failures.length) { console.log('  ' + passed + ' passed, ' + failures.length + ' FAILED'); failures.forEach(f => console.log('  ✗ ' + f)); process.exit(1); }
console.log('  ' + passed + ' passed');
