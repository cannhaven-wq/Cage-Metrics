/* ==========================================================================
   tests/pricing-config.test.js — the page can only say what is true about price.

   Prices are T-067, an owner decision (CRITICAL_GATES item 7), and none is
   approved. The owner PROPOSED four on 2026-12-07 "subject to owner approval
   before live sales", and a new set on 2026-12-14: "These prices and
   entitlements are proposed, not approved for live publication" (D-036). So entitlements.js::OFFERS holds the proposal in
   `proposed_cents`, which only the preview build draws, and null in
   `amount_cents`, which is all a live page reads. These assertions make three
   failures impossible to ship by accident:

     - a page that states a price nobody decided (pricing.html used to say
       "around $10–15 a month" while T-067's own stated preference was a
       different range, and neither was a decision);
     - a price typed into HTML instead of into the config, so the page and the
       Stripe price can disagree;
     - a "price not set" state that renders as a blank, a $0 or a "from".

   Run:  node tests/pricing-config.test.js
   ========================================================================== */
'use strict';
const fs = require('fs');
const path = require('path');

const root = f => path.join(__dirname, '..', f);
const read = f => fs.readFileSync(root(f), 'utf8');
const fresh = () => { delete require.cache[require.resolve('../entitlements.js')]; return require('../entitlements.js'); };

const E = fresh();
const PRICING = read('pricing.html');

let passed = 0;
const failures = [];
function t(name, fn) { try { fn(); passed++; } catch (e) { failures.push(name + ' — ' + e.message); } }
function ok(c, m) { if (!c) throw new Error(m); }
function eq(a, b, m) { if (JSON.stringify(a) !== JSON.stringify(b)) throw new Error((m || 'value') + ': expected ' + JSON.stringify(b) + ', got ' + JSON.stringify(a)); }

const noHtmlComments = s => s.replace(/<!--[\s\S]*?-->/g, ' ');
// Any dollar amount that is not zero: $9, $9.99, $10–15, $ 79.
const NONZERO_DOLLARS = /\$\s*(?!0(?:\.0+)?\b)\d/;

/* ----------------------------------------------------------- the config */

// The owner's proposed prices, 2026-12-14 (D-036), in cents. event_brief is
// carried over from the 2026-12-07 proposal (D-034); it is not in the new one. PROPOSED: they
// live in `proposed_cents`, which no live page reads. Changing a proposal, or
// approving one into `amount_cents`, is a deliberate edit to this table too.
const PROPOSED = { market_monthly: 799, fight_monthly: 999, brief_monthly: 1499, all_access_monthly: 2499, event_brief: 500 };

t('every offer has an id, a name, a kind — and NO approved price', () => {
  ok(Array.isArray(E.OFFERS) && E.OFFERS.length >= 1, 'no OFFERS in entitlements.js');
  const ids = new Set();
  E.OFFERS.forEach(o => {
    ok(o.id && !ids.has(o.id), 'missing or duplicate offer id ' + o.id);
    ids.add(o.id);
    ok(o.name, o.id + ' has no name');
    ok(['recurring', 'one_time'].indexOf(o.kind) !== -1, o.id + ' has kind ' + o.kind);
    if (o.kind === 'recurring') eq(o.interval, 'month', o.id + ' interval');
    else eq(o.interval, null, o.id + ' is one-time but carries a billing interval');
    eq(o.amount_cents, null,
       o.id + ' carries an approved amount. The price is ' + E.PRICE_DECISION + ', an owner decision; ' +
       'if it has genuinely been approved, update this test in the same PR that creates the Stripe price');
  });
  eq(Array.from(ids).sort(), Object.keys(PROPOSED).sort(), 'the offers on sale');
});

t('the proposed prices are the ones the owner proposed, and are only ever a proposal', () => {
  E.OFFERS.forEach(o => {
    eq(o.proposed_cents, PROPOSED[o.id], o.id + ' proposed price');
    ok(/\(proposed\)$/.test(E.proposedPriceLabel(o)), o.id + ': a proposed price is printed without the word "proposed"');
  });
  eq(E.proposedPriceLabel(E.offer('market_monthly')), '$7.99 / month (proposed)', 'market');
  eq(E.proposedPriceLabel(E.offer('fight_monthly')), '$9.99 / month (proposed)', 'fight');
  eq(E.proposedPriceLabel(E.offer('brief_monthly')), '$14.99 / month (proposed)', 'brief');
  eq(E.proposedPriceLabel(E.offer('all_access_monthly')), '$24.99 / month (proposed)', 'all access');
  eq(E.proposedPriceLabel(E.offer('event_brief')), '$5 once (proposed)', 'single event');
  eq(E.proposedPriceLabel({ proposed_cents: null }), 'Price not set', 'no proposal');
});

t('the price decision is named, so nobody mistakes null for an oversight', () => {
  eq(E.PRICE_DECISION, 'T-067', 'PRICE_DECISION');
});

t('an unapproved price reads "Price not set", never blank, zero, a range or the proposal', () => {
  E.OFFERS.forEach(o => {
    eq(E.priceIsSet(o), false, o.id + ' reads as set');
    eq(E.priceLabel(o), 'Price not set', o.id + ' label');
  });
  [{ amount_cents: 0 }, { amount_cents: -100 }, { amount_cents: 9.99 }, { amount_cents: '999' },
   { amount_cents: undefined }, null, undefined].forEach(p =>
    eq(E.priceLabel(p), 'Price not set', 'a malformed amount ' + JSON.stringify(p) + ' was rendered as a price'));
  // What every live page renders from: no window flag, so no proposal shows.
  E.offerRows().forEach(r => { eq(r.price, 'Price not set', r.id); eq(r.set, false, r.id + ' set'); });
});

t('an approved price renders exactly, and says whether it renews', () => {
  // Exercised on COPIES: the shipped config stays null.
  eq(E.priceLabel({ amount_cents: 999, currency: 'usd', kind: 'recurring', interval: 'month' }), '$9.99 / month', 'monthly');
  eq(E.priceLabel({ amount_cents: 700, currency: 'usd', kind: 'recurring', interval: 'month' }), '$7 / month', 'whole dollars');
  eq(E.priceLabel({ amount_cents: 500, currency: 'usd', kind: 'one_time', interval: null }), '$5 once', 'one-time');
  E.offerRows().forEach(r => ok(/renew/i.test(r.billing), r.id + ' does not say whether it renews'));
  ok(/Does not renew/.test(E.offerRows().filter(r => r.id === 'event_brief')[0].billing), 'the single-event brief does not say it does not renew');
});

t('only the preview build can show a proposed price, and no shipped page is the preview', () => {
  // In the preview, the flag is set before entitlements.js loads.
  global.window = { CFL_PREVIEW: true };
  const P = fresh();
  P.offerRows().forEach(r => ok(/\(proposed\)$/.test(r.price), r.id + ' preview price lost the word "proposed": ' + r.price));
  delete global.window;
  fresh();
  // Nothing served from the repo root may set the flag or call the proposal
  // printer. tools/preview/ is the only place that does.
  fs.readdirSync(root('.')).filter(f => /\.(html|js)$/.test(f)).forEach(f => {
    const src = read(f).replace(/\/\*[\s\S]*?\*\//g, ' ').replace(/^\s*\/\/.*$/gm, ' ');
    ok(!/CFL_PREVIEW\s*=[^=]/.test(src), f + ' sets CFL_PREVIEW — a live page would show unapproved prices');
    if (f !== 'entitlements.js') ok(!/proposedPriceLabel|proposed_cents/.test(src), f + ' reads the proposed price directly');
  });
});

/* ------------------------------------------------------------ the page */

const OFFER_PAGES = ['pricing.html', 'account.html', 'brief.html'];

t('pricing.html renders every price line from the config', () => {
  ok(/cflMember\.wireOffers\(/.test(PRICING), 'pricing.html does not render from the offers config');
  ok(/offerRows\(\)/.test(read('membership-ui.js')), 'membership-ui.js does not read entitlements.js::offerRows()');
  E.OFFERS.forEach(o =>
    ok(new RegExp('data-offer-price="' + o.id + '"[^>]*>\\s*Price not set').test(PRICING),
       'the served (no-JS) line for ' + o.id + ' does not say "Price not set"'));
});

t('every buy button is disabled in the served HTML, on every page that has one', () => {
  // Disabled by JS is not enough: JS can fail to run.
  OFFER_PAGES.forEach(f => {
    const tags = read(f).match(/<button[^>]*data-offer=[^>]*>/g) || [];
    ok(tags.length > 0, f + ' has no offer button');
    tags.forEach(tag => ok(/\bdisabled\b/.test(tag), f + ' serves a live buy button: ' + tag));
  });
  ok(/btn\.disabled = !live/.test(read('membership-ui.js')) && /M\.canCheckout\(\)/.test(read('membership-ui.js')),
     'membership-ui.js enables a button without asking whether checkout may be enabled');
});

t('pricing.html says "price not set" in its own words while amounts are null', () => {
  const txt = noHtmlComments(PRICING).replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
  ok(/Price not set/.test(txt), 'the visible page never says the price is not set');
  ok(/no price has been set/i.test(txt), 'the FAQ does not say no price has been set');
  [/expected (starting )?price/i, /around \$/i, /starting at/i, /from \$/i, /founding (rate|price)/i]
    .forEach(re => ok(!re.test(txt), 'pricing.html anticipates a price: ' + re));
});

t('no amount is hardcoded in any page or script that shows an offer', () => {
  // $0 for the free tier is the only dollar figure a page may carry. Meta
  // tags, JSON-LD and inline scripts count: a crawler reads them too.
  OFFER_PAGES.concat(['membership-ui.js', 'access.js', 'brief.js']).forEach(f => {
    const src = noHtmlComments(read(f));
    const hits = (src.match(/\$\s*\d[\d.,]*(?:\s*[–-]\s*\$?\d+)?/g) || [])
      .filter(m => NONZERO_DOLLARS.test(m));
    ok(hits.length === 0, f + ' hardcodes an amount: ' + hits.join(', '));
    ok(!/\b\d+(\.\d{2})?\s*(USD|dollars)\b/i.test(src), f + ' hardcodes an amount in words');
  });
});

t('no member-facing billing page hardcodes a CFL price', () => {
  ['account.html', 'signup.html', 'watchlist.html', 'login.html', 'brief.html'].forEach(f => {
    const src = noHtmlComments(read(f));
    ok(!NONZERO_DOLLARS.test(src), f + ' carries a dollar amount');
  });
  // Elsewhere a dollar figure may describe someone else (about.html describes
  // touts charging one). It must never sit next to CFL Pro.
  fs.readdirSync(root('.')).filter(f => /\.html$/.test(f)).forEach(f => {
    const txt = noHtmlComments(read(f)).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
    const near = /(CFL Pro|Pro plan|Pro tier|subscription)[^.]{0,80}\$\s*[1-9]|\$\s*[1-9][^.]{0,80}(CFL Pro|Pro plan|Pro tier)/i;
    ok(!near.test(txt), f + ' states a price for CFL Pro');
  });
});

if (failures.length) {
  console.log(`\n  ${passed} passed, ${failures.length} FAILED\n`);
  failures.forEach(f => console.log(`  ✗ ${f}\n`));
  process.exit(1);
}
console.log(`\n  ${passed} passed — no price is shown that nobody decided.\n`);
