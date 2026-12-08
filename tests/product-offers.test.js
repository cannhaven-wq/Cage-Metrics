/* ==========================================================================
   tests/product-offers.test.js — the offers mean the same thing everywhere.

   PLAIN ENGLISH: there are four things CFL may sell. Which products each one
   unlocks is written in three places — the browser config, the database, and
   the checkout function — because none can import from the others. This test
   fails if they disagree, and it pins the promises that matter most:

     - the single-event brief is ONE payment and can never become a subscription
     - checkout stays switched off, on the server first
     - the migration is a draft that cannot be applied by accident
     - nothing shipped to the live site is the simulated preview

   Run: node tests/product-offers.test.js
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

const E = require(root('entitlements.js'));
const A = require(root('access.js'));
const B = require(root('billing-lifecycle.js'));
const SQL = read('research/commercial/product_access.DRAFT.sql');
const CHECKOUT = read('supabase/functions/stripe-checkout/index.ts');
const WEBHOOK = read('supabase/functions/stripe-webhook/index.ts');
const PORTAL = read('supabase/functions/stripe-portal/index.ts');

console.log('\nthe offers');

t('the two products and the 14-day trial are the same in the config and the access rule', () => {
  eq(E.PRODUCT_KEYS.slice().sort(), A.PRODUCTS.slice().sort(), 'products');
  eq(E.TRIAL.days, A.TRIAL_DAYS, 'trial length');
  eq(E.TRIAL.days, 14, 'trial length');
  eq(E.TRIAL.card_required, false, 'the trial asks for a card');
  eq(E.TRIAL.per_account, 1, 'trials per account');
  eq(E.TRIAL.grants.slice().sort(), ['fight', 'market'], 'the trial is All Access');
  ok(/interval '14 days'/.test(SQL), 'the database trial is not 14 days');
});

t('each offer unlocks what the owner described', () => {
  eq(E.offer('market_monthly').grants, ['market'], 'Market Intelligence');
  eq(E.offer('fight_monthly').grants, ['fight'], 'Fight Intelligence');
  eq(E.offer('all_access_monthly').grants.slice().sort(), ['fight', 'market'], 'All Access');
  eq(E.offer('event_brief').grants, [], 'a single-event brief unlocks no product');
  eq(E.offer('event_brief').grants_event_brief, true, 'a single-event brief unlocks its brief');
});

t('the database maps each offer to the same products', () => {
  const fn = SQL.slice(SQL.indexOf('FUNCTION public.cfl_offer_products'));
  const body = fn.slice(0, fn.indexOf('$$;'));
  E.OFFERS.filter(o => o.kind === 'recurring').forEach(o => {
    const m = body.match(new RegExp("WHEN '" + o.id + "'\\s+THEN ARRAY\\[([^\\]]*)\\]"));
    ok(m, 'the database does not know the offer ' + o.id);
    eq((m[1].match(/'(\w+)'/g) || []).map(s => s.replace(/'/g, '')).sort(), o.grants.slice().sort(), o.id + ' in SQL');
  });
  ok(!/WHEN 'event_brief'/.test(body), 'the database treats the single-event brief as a subscription offer');
});

t('the checkout function sells the same offers, each from its own price secret', () => {
  E.OFFERS.forEach(o => {
    const m = CHECKOUT.match(new RegExp(o.id + ":\\s*\\{\\s*mode:\\s*'(\\w+)',\\s*grants:\\s*\\[([^\\]]*)\\],\\s*secrets:\\s*\\['(\\w+)'"));
    ok(m, 'stripe-checkout does not know the offer ' + o.id);
    eq(m[1], o.kind === 'one_time' ? 'payment' : 'subscription', o.id + ' checkout mode');
    eq((m[2].match(/\w+/g) || []).sort(), o.grants.slice().sort(), o.id + ' grants in checkout');
    eq(m[3], o.stripe_price_secret, o.id + ' price secret');
    if (o.kind === 'recurring') ok(WEBHOOK.indexOf(o.stripe_price_secret) !== -1, 'stripe-webhook cannot recognise the price for ' + o.id);
  });
  const secrets = E.OFFERS.map(o => o.stripe_price_secret);
  eq(new Set(secrets).size, secrets.length, 'two offers share a price secret');
});

console.log('\none payment is one payment');

t('the single-event brief is charged once and creates no subscription', () => {
  eq(E.offer('event_brief').kind, 'one_time', 'kind');
  eq(B.EVENT_BRIEF_OFFER, 'event_brief', 'lifecycle offer id');
  // The payment branch of checkout: mode=payment and not one subscription field.
  const a = CHECKOUT.indexOf("form.set('mode', 'payment')");
  ok(a !== -1, 'stripe-checkout has no one-time payment mode');
  const branch = CHECKOUT.slice(CHECKOUT.lastIndexOf('if (', a), CHECKOUT.indexOf('} else {', a));
  ok(!/subscription_data|recurring|trial_period/.test(branch), 'the one-time branch sets a subscription field');
  ok(/cfl_event_id/.test(branch), 'the one-time payment does not say which event it is for');
});

t('a paid one-time checkout is a purchase, and never an entitlement to a product', () => {
  const ev = { id: 'evt_1', type: 'checkout.session.completed', created: 1765000000, data: { object: {
    id: 'cs_1', mode: 'payment', payment_status: 'paid', client_reference_id: 'u1', customer: 'cus_1',
    payment_intent: 'pi_1', amount_total: 500, currency: 'usd', metadata: { cfl_offer: 'event_brief', cfl_event_id: '77' } } } };
  const d = B.decide(ev, Date.now(), {});
  eq(d.action, 'purchase', 'action');
  eq(d.eventBriefId, 77, 'which event');
  eq(d.sessionId, 'cs_1', 'session');
  ok(!d.offerId && !d.accessUntil && !d.subscriptionId && !d.tier, 'a one-time purchase carries subscription fields');
  const unpaid = JSON.parse(JSON.stringify(ev)); unpaid.data.object.payment_status = 'unpaid';
  ok(B.decide(unpaid, Date.now(), {}).action !== 'purchase', 'an unpaid checkout was recorded as a purchase');
  const stranger = JSON.parse(JSON.stringify(ev)); stranger.data.object.metadata = {};
  ok(B.decide(stranger, Date.now(), {}).action !== 'purchase', 'a payment for nothing we sell was recorded as a purchase');
});

t('a subscription for a price CFL does not sell grants nothing', () => {
  const sub = { id: 'evt_2', type: 'customer.subscription.updated', created: 1765000000, data: { object: {
    id: 'sub_1', customer: 'cus_1', status: 'active', current_period_end: 1767600000, cancel_at_period_end: false,
    metadata: { cfl_user_id: 'u1' }, items: { data: [{ price: { id: 'price_unknown' } }] } } } };
  const map = { price_market: 'market_monthly' };
  ok(B.decide(sub, Date.now(), map).action !== 'apply', 'an unknown price was applied');
  sub.data.object.items.data[0].price.id = 'price_market';
  const d = B.decide(sub, Date.now(), map);
  eq(d.action, 'apply', 'action'); eq(d.offerId, 'market_monthly', 'offer');
  ok(d.accessUntil, 'an active subscription has no access-until');
});

t('a full refund takes the brief back; cancelling keeps what was paid for', () => {
  const refund = { id: 'evt_3', type: 'charge.refunded', created: 1765000000, data: { object: {
    id: 'ch_1', payment_intent: 'pi_1', refunded: true, amount: 500, amount_refunded: 500 } } };
  const d = B.decide(refund, Date.now(), {});
  eq(d.action, 'refund', 'action'); eq(d.paymentIntentId, 'pi_1', 'payment');
  const end = 1767600000;
  const cancelled = { id: 'evt_4', type: 'customer.subscription.updated', created: 1765000000, data: { object: {
    id: 'sub_1', customer: 'cus_1', status: 'active', current_period_end: end, cancel_at_period_end: true,
    metadata: { cfl_user_id: 'u1' }, items: { data: [{ price: { id: 'p' } }] } } } };
  const c = B.decide(cancelled, (end - 86400) * 1000, { p: 'fight_monthly' });
  eq(c.action, 'apply', 'action');
  eq(Date.parse(c.accessUntil), end * 1000, 'access runs to the end of the paid period');
});

console.log('\nthe locks');

t('checkout is still switched off, and the server refuses first', () => {
  eq(E.checkoutMayBeEnabled(), false, 'checkoutMayBeEnabled');
  ok(E.CHECKOUT_BLOCKERS.length >= 2, 'a legal blocker was removed');
  const gate = CHECKOUT.indexOf('checkout_disabled');
  ok(gate !== -1, 'stripe-checkout no longer refuses');
  ['Authorization', 'Deno.env.get(\'STRIPE_SECRET_KEY\')', 'req.json()'].forEach(s => {
    const i = CHECKOUT.indexOf(s, CHECKOUT.indexOf('Deno.serve'));
    ok(i === -1 || i > gate, 'stripe-checkout touches ' + s + ' before it refuses');
  });
});

t('the webhook hands entitlement to the database functions and nothing else', () => {
  ok(/rpc\('billing_apply_subscription'/.test(WEBHOOK), 'no subscription writer');
  ok(/rpc\('billing_record_event_purchase'/.test(WEBHOOK), 'no purchase writer');
  ok(/rpc\('billing_refund_event_purchase'/.test(WEBHOOK), 'no refund writer');
  ok(!/from\('product_subscriptions'\)\s*\.\s*(insert|update|upsert)/.test(WEBHOOK), 'the webhook writes subscriptions directly');
  ok(/constructEvent|verifySignature|stripe-signature/i.test(WEBHOOK), 'the webhook does not check the signature');
});

t('a retried event whose first attempt failed is processed, not dropped', () => {
  // Stripe retries after a 500. The event id is already stored, so a naive
  // "seen it" check would throw the retry away and the member would never
  // get what they paid for.
  ok(/23505/.test(WEBHOOK), 'no duplicate handling');
  ok(/outcome\s*(===|!==)\s*'received'/.test(WEBHOOK), 'a duplicate is ignored even when the first attempt never finished');
});

t('the billing portal refuses without configuration and reads the customer from the member\'s own row', () => {
  ok(/not_configured/.test(PORTAL) && /503/.test(PORTAL), 'stripe-portal does not fail closed');
  ok(/auth\.getUser\(/.test(PORTAL), 'stripe-portal does not authenticate the caller');
  ok(!/body\.customer|json\(\)\)\.customer/.test(PORTAL), 'stripe-portal takes the customer id from the request');
});

t('the migration is a draft: outside the applied set, and guarded', () => {
  ok(fs.existsSync(root('research/commercial/product_access.DRAFT.sql')), 'draft missing');
  ok(!fs.readdirSync(root('.')).some(f => /product_access.*\.sql$/.test(f)), 'the draft was moved to the repo root, where migrations are applied from');
  ok(/cfl\.product_access_apply/.test(SQL) && /RAISE EXCEPTION/.test(SQL), 'the draft has no apply guard');
});

t('every table the migration adds is closed to the browser', () => {
  ['product_trials', 'product_subscriptions', 'event_purchases', 'event_briefs'].forEach(tb => {
    ok(new RegExp('ALTER TABLE public\\.' + tb + '\\s+ENABLE ROW LEVEL SECURITY').test(SQL), tb + ' has no row-level security');
    ok(new RegExp('REVOKE ALL ON (TABLE )?public\\.' + tb + '\\s+FROM[^;]*anon[^;]*authenticated').test(SQL), tb + ' is not revoked from both browser roles');
    ok(!new RegExp('GRANT[^;]*(INSERT|UPDATE|DELETE|ALL)[^;]*ON (TABLE )?public\\.' + tb + '\\s+TO[^;]*(anon|authenticated)').test(SQL), tb + ' can be written from the browser');
  });
});

t('nothing served on the live site is the simulated preview', () => {
  fs.readdirSync(root('.')).filter(f => /\.html$/.test(f)).forEach(f => {
    ok(!/tools\/preview|preview-sim|sim-backend/.test(read(f)), f + ' loads the preview simulator');
  });
  ['pricing.html', 'account.html', 'brief.html'].forEach(f => {
    const s = read(f);
    ['entitlements.js', 'access.js', 'membership-ui.js'].forEach(js => ok(s.indexOf(js) !== -1, f + ' does not load ' + js));
    const at = js => s.indexOf('src="' + js);
    ok(at('entitlements.js') < at('access.js') && at('access.js') < at('membership-ui.js'), f + ' loads them out of order');
  });
  ok(/noindex/.test(read('brief.html')), 'brief.html is indexable before a single brief exists');
});

console.log('\n  ' + pass + ' passed' + (fail ? ', ' + fail + ' FAILED' : '') + ' — four offers, one meaning.\n');
process.exit(fail ? 1 : 0);
