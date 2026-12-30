/* Paid sportsbook links: off until the CFL Owner turns one on, always labelled,
   and never able to change which price is best (T-118).
   Run with: node tests/paid-links.test.js */
'use strict';
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');

function load(withPaid) {
  const window = {};
  const ctx = { window, document: { addEventListener() {} }, console, setTimeout, Date, URL };
  vm.createContext(ctx);
  if (withPaid) vm.runInContext(read('paid-links.js'), ctx);
  vm.runInContext(read('market.js'), ctx);
  return window;
}

// As shipped, every sportsbook link is the same plain link it was without this file.
const shipped = load(true), plain = load(false);
const anyOn = Object.keys(shipped.cflPaidLinks.LINKS).some(k => shipped.cflPaidLinks.LINKS[k].on);
if (!anyOn) ['DraftKings', 'FanDuel', 'BetMGM', 'BetRivers', 'Bovada'].forEach(b =>
  assert.strictEqual(shipped.cflMarket.bookHtml(b), plain.cflMarket.bookHtml(b), b + ' changed while paid links are off'));

// Turned on: right address, "Paid link" beside it, only for that sportsbook.
const w = load(true), L = w.cflPaidLinks.LINKS, M = w.cflMarket;
Object.keys(L).forEach(k => { L[k] = { url: '', on: false }; });
L.draftkings = { url: 'https://example.com/go?a=1&b=2', on: true };
const h = M.bookHtml('DraftKings');
assert.ok(h.includes('href="https://example.com/go?a=1&amp;b=2"') && /rel="[^"]*sponsored/.test(h), h);
assert.ok(/<\/a> <span class="paid-tag"[^>]*>Paid link<\/span>$/.test(h), 'no label beside the paid link');
assert.ok(!M.bookHtml('FanDuel').includes('Paid link'), 'an unpaid link says it is paid');

// Half a change falls back to the plain link.
[{ url: '', on: true }, { url: 'https://example.com/x', on: false }, { url: 'javascript:alert(1)', on: true },
  { url: 'https://x.com/"onclick="', on: true }].forEach(l => {
  L.draftkings = l;
  assert.strictEqual(M.bookHtml('DraftKings'), plain.cflMarket.bookHtml('DraftKings'), JSON.stringify(l));
});

// Being paid never moves a price.
const at = new Date().toISOString();
const rows = [{ book_name: 'DraftKings', american_odds_a: 120, captured_at: at }, { book_name: 'FanDuel', american_odds_a: 130, captured_at: at }];
L.draftkings = { url: 'https://example.com/x', on: true };
assert.strictEqual(M.whereToBet(rows, 'a').best.book, 'FanDuel');

// Every page that prints a sportsbook link loads this file before market.js.
fs.readdirSync(path.join(__dirname, '..')).filter(f => f.endsWith('.html')).forEach(f => {
  const s = read(f);
  if (!/\.bookHtml\(/.test(s)) return;
  const p = s.indexOf('<script src="paid-links.js'), m = s.indexOf('<script src="market.js');
  assert.ok(p > -1 && p < m, f + ' prints sportsbook links without paid-links.js first');
});

// The site may not deny being paid while it is, or claim it while it is not.
const DENIALS = { 'disclaimer.html': /no affiliate links|pays us anything/, 'privacy.html': /carries no affiliate links/,
  'about.html': /take no money from sportsbooks/, 'market-movement.js': /takes no payment from any sportsbook/ };
Object.keys(DENIALS).forEach(f => assert.strictEqual(DENIALS[f].test(read(f)), !anyOn,
  f + (anyOn ? ' still says no sportsbook pays us' : ' stopped saying no sportsbook pays us, but no paid link is on')));

console.log('paid-links: all checks passed');
