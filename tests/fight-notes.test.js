/* "What most people miss" (D-040, T-118): the notes belong to the booking,
   carry a But line, use plain words and never pick.
   Run with: node tests/fight-notes.test.js */
'use strict';
const fs = require('fs');
const path = require('path');
const read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const N = require('../fight-notes.js');
const W = require('../fight-workspace.js');
const data = JSON.parse(read('fight-notes.json'));

let passed = 0; const failures = [];
function t(name, fn) { try { fn(); passed++; } catch (e) { failures.push(name + ' — ' + e.message); } }
function ok(c, m) { if (!c) throw new Error(m || 'expected truthy'); }

const f = { id: 1, fighter_a_id: 10, fighter_b_id: 20 }, d = { fights: { 1: { fighters: [20, 10], cards: [{}] } } };
t('notes show for the booking they were written for, either way round', () => ok(N.forFight(d, f).length === 1));
t('a new opponent, a result or a cancelled fight hides them', () => {
  [{ fighter_b_id: 30 }, { method: 'KO/TKO' }, { winner_id: 10 }, { is_active: false }, { id: 2 }].forEach(x =>
    ok(N.forFight(d, Object.assign({}, f, x)).length === 0, JSON.stringify(x)));
  ok(N.forFight(null, f).length === 0);
});
t('every note is whole and has a But line', () => Object.entries(data.fights).forEach(([id, n]) => {
  ok(n.fighters.length === 2 && n.cards.length >= 1, id);
  n.cards.forEach(c => {
    ok(c.title && c.text && c.but && c.see.length, id + ' ' + c.title);
    ok(c.pic && (c.pic.nums || c.pic.dots || c.pic.bars) && N.picture(c.pic), id + ' picture');
  });
}));
t('no pick, no edge, no jargon', () => {
  const words = JSON.stringify(data) + read('fight-notes.js').replace(/\/\*[\s\S]*?\*\//g, '');
  [/will win/i, /should win/i, /\bpick\b/i, /\bedge\b/i, /\block\b/i, /best bet/i, /\bvalue\b/i, /favou?rite/i, /underdog/i, /\bvig\b/i, /consensus/i, /\bmedian\b/i, /sample size/i, /statistical/i, /—/]
    .forEach(re => ok(!re.test(words), String(re)));
});
t('text from the file is escaped', () => ok(!/<img/.test(N.html([{ title: '<img>', text: '<img>', but: '<img>', see: ['<img>'], pic: { nums: [['<img>', '<img>']] } }]))));
t('an upcoming main event is five rounds, whatever the placeholder says', () => {
  ok(W.roundsFor({ is_main_event: true, scheduled_rounds: 3 }) === 5);
  ok(W.roundsFor({ is_main_event: true, scheduled_rounds: 3, method: 'KO/TKO' }) === 3);
  ok(W.roundsFor({ scheduled_rounds: 3 }) === 3);
});

if (failures.length) { console.log('  ' + passed + ' passed, ' + failures.length + ' FAILED'); failures.forEach(x => console.log('  ✗ ' + x)); process.exit(1); }
console.log('  ' + passed + ' passed');
