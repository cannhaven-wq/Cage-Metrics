/* ==========================================================================
   tests/product-access.test.js — who holds which product, and until when.

   access.js is the rule the member page draws from. The same rule is written
   in SQL (research/commercial/product_access.DRAFT.sql), which is what really
   withholds data. tests/fixtures/access-cases.json is one list of members run
   through BOTH: here in Node, and on a throwaway Postgres by
   tests/test_product_access_sql.py. A disagreement is a failed test.

   Run:  node tests/product-access.test.js
   ========================================================================== */
'use strict';
const fs = require('fs');
const path = require('path');
const A = require('../access.js');
const E = require('../entitlements.js');
const FX = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures', 'access-cases.json'), 'utf8'));

let passed = 0;
const failures = [];
function t(name, fn) { try { fn(); passed++; } catch (e) { failures.push(name + ' — ' + e.message); } }
function ok(c, m) { if (!c) throw new Error(m); }
function eq(a, b, m) { if (JSON.stringify(a) !== JSON.stringify(b)) throw new Error((m || 'value') + ': expected ' + JSON.stringify(b) + ', got ' + JSON.stringify(a)); }

const NOW = Date.parse('2026-12-07T12:00:00Z');
const DAY = 86400000;
const at = d => new Date(NOW + d * DAY).toISOString();

function stateFor(c) {
  return {
    is_beta: c.is_beta,
    trial: c.trial_started_days_ago === null ? null
      : { started_at: at(-c.trial_started_days_ago), expires_at: A.trialExpiry(at(-c.trial_started_days_ago)) },
    subscriptions: c.subscriptions.map(s => ({
      offer_id: s.offer, products: E.offer(s.offer).grants, status: s.status,
      access_until: s.access_until_days === null ? null : at(s.access_until_days),
      cancel_at_period_end: s.cancel })),
    event_purchases: c.purchases.map(p => ({ event_id: p.event_id, refunded_at: p.refunded ? at(-1) : null }))
  };
}

FX.cases.forEach(c => t('shared case: ' + c.name, () => {
  const s = stateFor(c);
  const got = {
    market: A.hasProduct(s, 'market', NOW),
    fight: A.hasProduct(s, 'fight', NOW),
    brief: A.hasProduct(s, 'brief', NOW),
    brief_1: A.canReadBrief(s, 1, NOW).allowed,
    brief_2: A.canReadBrief(s, 2, NOW).allowed,
    pro: A.PRODUCTS.every(p => A.hasProduct(s, p, NOW)),
    trial_available: A.trialAvailable(s) && s.subscriptions.length === 0
  };
  eq(got, c.expect, c.name);
}));

/* --------------------------------------------------------------- the trial */

t('the trial is exactly 14 days and matches the config', () => {
  eq(A.TRIAL_DAYS, 14, 'access.js');
  eq(E.TRIAL.days, 14, 'entitlements.js');
  eq(E.TRIAL.card_required, false, 'card');
  eq(E.TRIAL.per_account, 1, 'per account');
  eq(E.TRIAL.grants.slice().sort(), A.PRODUCTS.slice().sort(), 'the trial covers every product');
  eq(A.trialExpiry('2026-12-07T12:00:00Z'), '2026-12-21T12:00:00.000Z', 'expiry');
});

t('a trial ends at its instant, not a day late', () => {
  const s = { trial: { started_at: at(-14), expires_at: at(0) } };
  eq(A.hasProduct(s, 'fight', NOW - 1), true, 'one millisecond before');
  eq(A.hasProduct(s, 'fight', NOW), false, 'at the instant');
  eq(A.trialState(s, NOW).status, 'expired', 'state');
});

t('days left rounds up, and the expiry date is shown in UTC', () => {
  const s = { trial: { started_at: at(-13.9), expires_at: at(0.1) } };
  eq(A.trialState(s, NOW).daysLeft, 1, 'two hours left is 1 day, not 0');
  eq(A.formatDay('2026-12-21T00:00:00Z'), 'December 21, 2026', 'a midnight-UTC expiry');
  ok(A.summary(s, NOW).body.indexOf(A.formatDay(at(0.1))) !== -1, 'the summary does not show the expiry date');
});

t('an expired trial reads as a free account, says nothing was charged, and offers no second trial', () => {
  const s = { trial: { started_at: at(-20), expires_at: at(-6) }, subscriptions: [], event_purchases: [] };
  const sum = A.summary(s, NOW);
  eq(sum.kind, 'free', 'kind');
  ok(/Nothing was charged/.test(sum.body), 'does not say nothing was charged');
  eq(A.trialAvailable(s), false, 'a second trial was offered');
});

t('the trial summary says no card is on file and nothing is charged when it ends', () => {
  const s = { trial: { started_at: at(-1), expires_at: at(13) } };
  const sum = A.summary(s, NOW);
  eq(sum.kind, 'trial', 'kind');
  ok(/No card is on file/.test(sum.body) && /goes back to free/.test(sum.body), sum.body);
});

/* -------------------------------------------------------- product by product */

t('a subscription outranks the trial in what the member is told', () => {
  const s = { trial: { started_at: at(-3), expires_at: at(11) },
    subscriptions: [{ offer_id: 'market_monthly', products: ['market'], status: 'active', access_until: at(27) }] };
  eq(A.productAccess(s, 'market', NOW).via, 'subscription', 'market');
  eq(A.productAccess(s, 'fight', NOW).via, 'trial', 'fight');
  eq(A.productAccess(s, 'brief', NOW).via, 'trial', 'brief');
});

t('the brief belongs to the brief product: Fight Lab Pro and Market Lab Pro do not open one', () => {
  const sub = (offer) => ({ subscriptions: [{ offer_id: offer, products: E.offer(offer).grants, status: 'active', access_until: at(20) }] });
  eq(A.canReadBrief(sub('fight_monthly'), 1, NOW).allowed, false, 'Fight Lab Pro opened a brief');
  eq(A.canReadBrief(sub('market_monthly'), 1, NOW).allowed, false, 'Market Lab Pro opened a brief');
  eq(A.canReadBrief(sub('brief_monthly'), 1, NOW), { allowed: true, via: 'subscription', until: at(20) }, 'Intelligence Brief');
  eq(A.hasProduct(sub('brief_monthly'), 'market', NOW), false, 'the brief opened market history');
  eq(A.hasProduct(sub('brief_monthly'), 'fight', NOW), false, 'the brief granted Fight Lab Pro');
  eq(A.canReadBrief(sub('all_access_monthly'), 2, NOW).allowed, true, 'All Access');
});

t('the headline says All Access only when all three products are paid for', () => {
  const three = { subscriptions: ['market_monthly', 'fight_monthly', 'brief_monthly'].map(o =>
    ({ offer_id: o, products: E.offer(o).grants, status: 'active', access_until: at(20) })) };
  eq(A.summary(three, NOW).head, 'All Access', 'three separate subscriptions');
  const two = { subscriptions: three.subscriptions.slice(0, 2) };
  eq(A.summary(two, NOW).head, 'Market Lab Pro + Fight Lab Pro', 'two of three');
  eq(A.productName('brief'), 'Intelligence Brief', 'name');
});

t('cancelling keeps access to the end of the paid period, and says so', () => {
  const s = { subscriptions: [{ offer_id: 'fight_monthly', products: ['fight'], status: 'active',
    access_until: at(9), cancel_at_period_end: true }] };
  const d = A.describeProduct(s, 'fight', NOW);
  eq(d.has, true, 'has'); eq(d.badge, 'Ending', 'badge');
  ok(d.line.indexOf(A.formatDay(at(9))) !== -1 && /paid for it/.test(d.line), d.line);
  eq(A.hasProduct(s, 'fight', NOW + 10 * DAY), false, 'access outlived the paid period');
});

t('an unknown product is never held, even by a beta account', () => {
  eq(A.hasProduct({ is_beta: true }, 'picks', NOW), false, 'unknown product');
  eq(A.hasProduct(null, 'market', NOW), false, 'no state');
});

t('a single-event purchase opens that event only and is not a subscription', () => {
  const s = { event_purchases: [{ event_id: 7, refunded_at: null }] };
  eq(A.canReadBrief(s, 7, NOW), { allowed: true, via: 'event_purchase', until: null }, 'bought');
  eq(A.canReadBrief(s, 8, NOW).allowed, false, 'another event');
  eq(A.hasProduct(s, 'brief', NOW), false, 'it granted the product');
  eq(A.canReadBrief(s, 7, NOW + 3650 * DAY).allowed, true, 'it expired like a subscription');
});

if (failures.length) {
  console.log(`\n  ${passed} passed, ${failures.length} FAILED\n`);
  failures.forEach(f => console.log(`  ✗ ${f}\n`));
  process.exit(1);
}
console.log(`\n  ${passed} passed — access is by product, by date, and the trial ends on time.\n`);
