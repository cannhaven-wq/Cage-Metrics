// T-092: a failed read of v_fight_market_movement is retried once, and if it
// still fails the page is TOLD, so it can say "prices didn't load" instead of
// "no sportsbook price captured" — a dash must carry its true reason.
//
//   node tests/market-load-retry.test.js
'use strict';
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const SRC = fs.readFileSync(path.join(__dirname, '..', 'market.js'), 'utf8');

function load(responses) {
  const calls = [], filters = [];
  const sb = {
    from(view) {
      const q = {
        select() { return q; }, eq(c, v) { filters.push([view, c, v]); return q; },
        in(c, v) { filters.push([view, c, v]); return q; }, limit() { return q; },
        then(res, rej) {
          calls.push(view);
          const r = responses.shift();
          return Promise.resolve(r instanceof Error ? Promise.reject(r) : r).then(res, rej);
        },
      };
      return q;
    },
  };
  const window = { cflSupabase: sb, cfl: { escapeHtml: s => s } };
  const ctx = { window, console: { warn() {}, log() {} }, setTimeout, Promise, Date, Math };
  vm.runInNewContext(SRC, ctx);
  window.cflMarket.MOVEMENT_RETRY_MS = 1;
  return { M: window.cflMarket, calls, filters };
}

const ROW = { fight_id: 7, event_id: 1 };
const TIMEOUT = { data: null, error: { message: 'canceling statement due to statement timeout' } };

(async () => {
  {
    const { M, calls } = load([TIMEOUT, { data: [ROW], error: null }, { data: [], error: null }]);
    const out = await M.loadCardMovement(1);
    assert.deepStrictEqual(Object.keys(out), ['7'], 'a retry that succeeds returns the rows');
    assert.strictEqual(out.loadFailed, false);
    assert.strictEqual(calls.filter(c => c === 'v_fight_market_movement').length, 2, 'exactly one retry');
  }
  {
    const { M, calls } = load([TIMEOUT, TIMEOUT]);
    const out = await M.loadCardMovement(1);
    assert.strictEqual(out.loadFailed, true, 'two failures are reported, not hidden');
    assert.deepStrictEqual(Object.keys(out), [], 'loadFailed is not enumerable');
    assert.strictEqual(calls.length, 2, 'no third attempt');
  }
  {
    const { M } = load([{ data: [], error: null }]);
    const out = await M.loadCardMovement(1);
    assert.strictEqual(out.loadFailed, false, 'an empty card is "no prices yet", not a failure');
  }
  {
    let failed = false;
    const { M } = load([new Error('network'), TIMEOUT]);
    const row = await M.loadFightMovement(7, { onFailed: () => { failed = true; } });
    assert.strictEqual(row, null);
    assert.strictEqual(failed, true, 'Fight Lab is told the read failed');
  }
  {
    let failed = false;
    const { M } = load([{ data: [], error: null }]);
    const row = await M.loadFightMovement(7, { onFailed: () => { failed = true; } });
    assert.strictEqual(row, null);
    assert.strictEqual(failed, false, 'a fight with no price is not a failure');
  }
  {
    const { M } = load([{ data: [ROW], error: null }, { data: [], error: null }]);
    assert.deepStrictEqual(await M.loadFightMovement(7), ROW, 'no opts still works');
  }
  // Per-book prices. An event filter on this view reads every stored quote and
  // timed out in production (2026-12-29); a fight filter does not.
  const BOOKS = 'v_fight_odds_latest_by_book';
  const LOW = { fight_id: 7, american_odds_a: -120 }, HIGH = { fight_id: 7, american_odds_a: 110 };
  {
    const { M, filters } = load([{ data: [{ id: 7 }, { id: 8 }], error: null }, { data: [LOW, HIGH], error: null }]);
    const out = await M.loadByBook('event_id', 1);
    assert.strictEqual(JSON.stringify(filters), JSON.stringify([['fights', 'event_id', [1]], [BOOKS, 'fight_id', [7, 8]]]),
      'an event is turned into fight ids; the view is never filtered by event');
    assert.strictEqual(out[0].american_odds_a, 110, 'best price first');
    assert.strictEqual(out.loadFailed, false);
  }
  {
    const { M, filters } = load([TIMEOUT, { data: [LOW], error: null }]);
    const out = await M.loadByBook('fight_id', 7);
    assert.strictEqual(JSON.stringify(filters[0]), JSON.stringify([BOOKS, 'fight_id', [7]]));
    assert.strictEqual(out.length, 1, 'one failure is retried');
    assert.strictEqual(out.loadFailed, false);
  }
  {
    const { M } = load([TIMEOUT, TIMEOUT]);
    const out = await M.loadByBook('fight_id', [7, 8]);
    assert.strictEqual(out.length, 0);
    assert.strictEqual(out.loadFailed, true, 'two failures are reported, not shown as "no prices"');
  }
  {
    const { M, calls } = load([TIMEOUT, TIMEOUT]);
    const out = await M.loadByBook('event_id', 1);
    assert.strictEqual(out.loadFailed, true, 'a failed fight list is a failure too');
    assert.ok(!calls.includes(BOOKS));
  }
  {
    const { M, calls } = load([]);
    const out = await M.loadByBook('fight_id', []);
    assert.strictEqual(out.loadFailed, false);
    assert.strictEqual(calls.length, 0, 'no fights, no read');
  }
  // The best price is a current one. The view's own figure has no age limit.
  const NOW = '2026-12-29T12:00:00Z', OLD = '2026-12-21T12:00:00Z';
  const Q = (book_name, a, b, captured_at) => ({ fight_id: 7, book_name, american_odds_a: a, american_odds_b: b, captured_at });
  const VIEW = () => ({ fight_id: 7, best_american_a: 124, best_book_a: 'X', best_american_b: -109, best_book_b: 'Old', worst_american_a: -109, worst_american_b: -145 });
  const BOOKROWS = () => [Q('X', 124, -145, NOW), Q('Y', 114, -135, NOW), Q('Old', -109, -109, OLD)];
  {
    const { M } = load([{ data: [VIEW()], error: null }, { data: BOOKROWS(), error: null }]);
    const r = (await M.loadCardMovement(1))[7];
    assert.deepStrictEqual([r.best_american_b, r.best_book_b, r.worst_american_b, r.best_american_a, r.worst_american_a], [-135, 'Y', -145, 124, 114]);
  }
  {
    const { M } = load([{ data: [VIEW()], error: null }, TIMEOUT, TIMEOUT]);
    assert.strictEqual((await M.loadFightMovement(7)).best_american_b, -109, 'per-book read failed: the row is left alone');
  }
  {
    const { M } = load([{ data: BOOKROWS(), error: null }]);
    const rows = await M.loadByBook('fight_id', 7);
    assert.strictEqual(rows.length, 3, 'an old price is still listed');
    assert.strictEqual(rows.find(r => r.book_name === 'Old').is_current, false);
    assert.strictEqual(JSON.stringify(M.bestCurrent(rows)), JSON.stringify({ a: 124, b: -135 }));
  }
  for (const f of ['market.html', 'fight.html', 'parlay.html', 'mybook.html']) {
    const src = fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
    assert.ok(/is_current/.test(src) && !/Math\.max\.apply\(null, \w+\.map\(r => \+r\.american_odds/.test(src), f + ' marks an old price as best');
  }
  // The Fight Card has no table of its own: its best prices come through market.js.
  assert.ok(/loadCardMovement\(/.test(fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8')), 'the Fight Card does not read best prices through market.js');
  assert.ok(/useCurrentBest/.test(fs.readFileSync(path.join(__dirname, '..', 'watchlist.html'), 'utf8')), 'the watchlist shows an old best price');
  console.log('market-load-retry: all checks passed');
})().catch(e => { console.error(e); process.exit(1); });
