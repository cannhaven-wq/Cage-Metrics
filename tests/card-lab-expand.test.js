/* ==========================================================================
   tests/card-lab-expand.test.js — the Fight Card's rows and the way around
   the site (T-116, D-038). The file keeps its old name; rows no longer expand.

   PLAIN ENGLISH: one tap on a fight opens that fight's own page. Back returns
   to the same place on the list. The fight page has Prev, Next and four tabs.
   The menu is the same four links everywhere.

   Run:  node tests/card-lab-expand.test.js
   ========================================================================== */
'use strict';
const fs = require('fs');
const path = require('path');
const read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const PAGE = read('index.html'), FIGHT = read('fight.html'), SHARED = read('_shared.js'), PARLAY = read('parlay.html');
let passed = 0; const failures = [];
function t(name, fn) { try { fn(); passed += 1; } catch (err) { failures.push(name + '\n      ' + err.message); } }
function ok(c, what) { if (!c) throw new Error(what || 'expected truthy'); }
const build = PAGE.slice(PAGE.indexOf('function buildFightCard'), PAGE.indexOf('return { order: idx'));
const code = s => s.replace(/^\s*\/\/.*$/gm, ' ');

t('the whole row is one link to the fight page, and nothing expands', () => {
  ok(/<a class="cl-toggle" href="' \+ cfl\.fightUrl\(fight\.id, 'odds'\)/.test(build), 'the row does not open the fight page');
  ok(!/aria-expanded/.test(build) && !/setFightOpen|hydrateFight/.test(PAGE), 'a row still expands in place');
  ok(!/<a |<button/.test(build.slice(build.indexOf('cl-toggle"') + 10, build.indexOf("'</a>' + starHtml"))), 'a link or button inside the row link');
});
t('the row carries position, both flags, names, records and best prices', () => {
  ok(/'<span class="cl-no">' \+ \(idx \+ 1\)/.test(build), 'card position missing');
  ok(/const corner = \(f, side\) => [^\n]*miniFlag\(f\)/.test(build), 'a flag is missing');
  ok(/rowName\(f\)/.test(build) && /rowRecord\(f\)/.test(build), 'a name or record is missing');
  ok(/corner\(a, 'a'\) \+ odds\(readA, a, 'a'\)/.test(build) && /odds\(readB, b, 'b'\) \+ corner\(b, 'b'\)/.test(build), 'both corners are not drawn and priced');
  ok(/bestAmerican/.test(build) && /bestBook/.test(build) && /bookCount/.test(build) && /fresh\.when/.test(build), 'a price lost its sportsbook, count or age');
  ok(/No odds on this fight yet/.test(build), 'a dash has no reason');
});
t('only the main event is named, and the prelim filter stays off without a source', () => {
  ok(/fight\.is_main_event \? 'Main event · '/.test(build), 'main event not labelled');
  ok(!/co-?main/i.test(code(build)), 'a co-main label appears');
  ok(/disabled aria-disabled="true"[^>]*>Prelims</.test(PAGE), 'prelim filter is live without a source');
});
t('old #fight-N links reach the fight page, and Back keeps the place', () => {
  ok(/\^#fight-\(\\d\+\)\$/.test(PAGE), 'old shared links are not redirected');
  ok(/cfl_card_place/.test(PAGE) && /back_forward/.test(PAGE), 'the list does not remember its place');
  ok(!/class="all" href="index\.html#/.test(FIGHT), 'the "All fights" link jumps past the saved place');
});
t('no model number and no opener wording reaches the row', () => {
  ['model_picks', 'model_predictions', 'pre_fight_snapshots', 'win_model_locks'].forEach(n => ok(!PAGE.includes("from('" + n + "')"), 'reads ' + n));
  ok(!/\bpick\b|opening (line|price|odds)|since open|opened at/i.test(code(build)), 'the row reads as a pick or an opener');
  ok(/not the first price ' \+\s*'ever posted/.test(read('market.js')), 'the chart note no longer says we do not see the first price');
});
t('the fight page has Prev, Next, All fights and four tabs', () => {
  ok(/id="flStep"/.test(FIGHT) && /id="flNext"/.test(FIGHT) && /id="flSide"/.test(FIGHT), 'a way to the other fights is missing');
  ['odds', 'compare', 'past', 'last5'].forEach(k => ok(FIGHT.includes('data-tab="' + k + '"'), 'tab missing: ' + k));
});
t('Add to parlay and the Parlay page share one saved list', () => {
  ok(/cfl_parlay_v1/.test(SHARED), 'the saved list moved');
  ok(/cfl\.parlay\./.test(FIGHT) && /cfl\.parlay\./.test(PARLAY), 'a page does not use the shared list');
});

if (failures.length) {
  console.error('card-lab-expand: ' + failures.length + ' failed, ' + passed + ' passed');
  failures.forEach(f => console.error('  ✗ ' + f)); process.exit(1);
}
console.log('card-lab-expand: ' + passed + ' passed');
