// =============================================================================
// stripe-checkout — creates a Stripe Checkout Session for one CFL offer.
// =============================================================================
// IT REFUSES TO RUN. That is its current, intended behaviour.
//
// Two compliance items must be resolved before CFL takes a payment:
//
//   T-054  privacy.html does not name Plausible, a third-party analytics
//          processor running on every page
//   T-048  there is no Terms of Service page at all
//
// The owner's instruction was that those must block enabling live checkout
// while NOT blocking this being built and tested. So the whole path exists,
// is deployed and is exercised by tests — and the first thing it does is
// return 503 with the blockers named.
//
// The gate is here, server-side, and not only in entitlements.js. A gate that
// lives in the browser is not a gate: the publishable key is public by design
// and this endpoint is reachable without loading any of our JavaScript.
//
// TO TURN CHECKOUT ON: resolve both items, then remove them from
// CHECKOUT_BLOCKERS below AND from entitlements.js. Two deliberate edits in
// two files, each with a reviewer attached. Not a default that slips through.
// =============================================================================

import 'jsr:@supabase/functions-js/edge-runtime.d.ts';
import { createClient } from 'jsr:@supabase/supabase-js@2';

const CHECKOUT_BLOCKERS = [
  { id: 'T-054', what: 'privacy.html does not disclose Plausible analytics' },
  { id: 'T-048', what: 'no Terms of Service page exists' },
];

// What can be bought. Mirrors entitlements.js::OFFERS; a test keeps the two
// in step. `mode` is the whole difference between a subscription and a single
// purchase: 'payment' can never renew, because Stripe creates no subscription
// for it. The price ids come from this function's own secrets.
const OFFERS: Record<string, { mode: 'subscription' | 'payment'; grants: string[]; secrets: string[] }> = {
  market_monthly:     { mode: 'subscription', grants: ['market'],                   secrets: ['STRIPE_PRICE_MARKET_MONTHLY'] },
  fight_monthly:      { mode: 'subscription', grants: ['fight'],                    secrets: ['STRIPE_PRICE_FIGHT_MONTHLY'] },
  brief_monthly:      { mode: 'subscription', grants: ['brief'],                    secrets: ['STRIPE_PRICE_BRIEF_MONTHLY'] },
  all_access_monthly: { mode: 'subscription', grants: ['market', 'fight', 'brief'], secrets: ['STRIPE_PRICE_ALL_ACCESS_MONTHLY', 'STRIPE_PRICE_ID'] },
  // Carried over from D-034; not in the 2026-12-14 proposal (D-036). Kept
  // working until the owner says keep or drop.
  event_brief:        { mode: 'payment',      grants: [],                           secrets: ['STRIPE_PRICE_EVENT_BRIEF'] },
};

// Offers with nothing built behind them. Mirrors entitlements.js: an offer is
// on sale only when a product it unlocks has something in `available_now`.
// Fight Lab Pro has no paid-only capability today, so it is refused by name
// even with checkout on and a price configured. Remove an entry only in the
// pull request that ships the capability; tests/product-offers.test.js checks
// this list against entitlements.js.
const NOT_ON_SALE = ['fight_monthly'];

const CORS = {
  'Access-Control-Allow-Origin': 'https://cannonfightlab.com',
  'Access-Control-Allow-Headers': 'authorization, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...CORS, 'Content-Type': 'application/json' },
  });
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  if (req.method !== 'POST') return json({ error: 'method_not_allowed' }, 405);

  // ---- GATE 1: the legal blockers. Before anything else, including auth. ---
  if (CHECKOUT_BLOCKERS.length > 0) {
    return json({
      error: 'checkout_disabled',
      message:
        'CFL is not taking payments yet. Checkout is blocked until two ' +
        'compliance items are resolved.',
      blockers: CHECKOUT_BLOCKERS,
    }, 503);
  }

  // ---- which offer -----------------------------------------------------------
  let body: any = {};
  try { body = await req.json(); } catch { body = {}; }
  const offerId = String(body?.offer ?? '');
  const offer = OFFERS[offerId];
  if (!offer) return json({ error: 'unknown_offer' }, 400);
  if (NOT_ON_SALE.includes(offerId)) return json({ error: 'not_on_sale' }, 409);

  // ---- GATE 2: fail closed without configuration --------------------------
  // Everything below is unreachable today. It is written, and tested, so that
  // turning checkout on is a configuration change rather than a build.
  const STRIPE_SECRET_KEY = Deno.env.get('STRIPE_SECRET_KEY');
  const STRIPE_PRICE_ID = offer.secrets.map((n) => Deno.env.get(n)).find((v) => !!v);
  const SITE_URL = Deno.env.get('SITE_URL') ?? 'https://cannonfightlab.com';
  if (!STRIPE_SECRET_KEY || !STRIPE_PRICE_ID) {
    return json({ error: 'not_configured' }, 503);
  }

  // ---- the member must be signed in, proven by their own JWT --------------
  const authHeader = req.headers.get('Authorization') ?? '';
  if (!authHeader.startsWith('Bearer ')) return json({ error: 'unauthenticated' }, 401);

  const supabase = createClient(
    Deno.env.get('SUPABASE_URL')!,
    Deno.env.get('SUPABASE_ANON_KEY')!,
    { global: { headers: { Authorization: authHeader } } },
  );
  const { data: userData, error: userErr } = await supabase.auth.getUser();
  if (userErr || !userData?.user) return json({ error: 'unauthenticated' }, 401);
  const user = userData.user;

  // Reuse an existing Stripe customer so a member does not accumulate them.
  const admin = createClient(
    Deno.env.get('SUPABASE_URL')!,
    Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
  );
  const { data: profile } = await admin
    .from('profiles').select('stripe_customer_id').eq('id', user.id).maybeSingle();

  const form = new URLSearchParams();
  form.set('line_items[0][price]', STRIPE_PRICE_ID);
  form.set('line_items[0][quantity]', '1');
  form.set('cancel_url', `${SITE_URL}/pricing.html?checkout=cancelled`);
  // These carry the member id back to us on the webhook, so the purchase can
  // be matched to an account without guessing from an email.
  form.set('client_reference_id', user.id);
  form.set('metadata[cfl_user_id]', user.id);
  form.set('metadata[cfl_offer]', offerId);
  if (profile?.stripe_customer_id) form.set('customer', profile.stripe_customer_id);
  else if (user.email) form.set('customer_email', user.email);

  let idemScope = offerId;

  if (offer.mode === 'payment') {
    // ---- ONE EVENT'S BRIEF. One payment. It must never renew, so this
    // branch sets mode=payment and sends no subscription field of any kind.
    const eventId = Number(body?.event_id);
    if (!Number.isInteger(eventId) || eventId <= 0) return json({ error: 'event_required' }, 400);
    // Asked as the member, so the database's own rule answers both questions.
    const { data: brief } = await supabase.from('v_event_brief_index')
      .select('event_id, can_read').eq('event_id', eventId).maybeSingle();
    if (!brief) return json({ error: 'no_published_brief' }, 404);
    // Do not sell somebody something they can already read.
    if (brief.can_read) return json({ error: 'already_has_access' }, 409);
    form.set('mode', 'payment');
    form.set('metadata[cfl_event_id]', String(eventId));
    form.set('payment_intent_data[metadata][cfl_user_id]', user.id);
    form.set('payment_intent_data[metadata][cfl_offer]', offerId);
    form.set('payment_intent_data[metadata][cfl_event_id]', String(eventId));
    // A customer record lets the member see the receipt in the billing portal.
    if (!profile?.stripe_customer_id) form.set('customer_creation', 'always');
    form.set('success_url', `${SITE_URL}/brief.html?event=${eventId}&checkout=done`);
    idemScope = `${offerId}_${eventId}`;
  } else {
    // ---- A SUBSCRIPTION. Already paying for everything this offer grants?
    // Do not sell the same thing twice.
    const { data: subs } = await supabase.from('v_my_subscriptions').select('products, access_until');
    const now = Date.now();
    const held = new Set<string>();
    for (const sub of subs ?? []) {
      if (sub.access_until && Date.parse(sub.access_until) > now) for (const p of sub.products ?? []) held.add(p);
    }
    if (offer.grants.every((p) => held.has(p))) return json({ error: 'already_subscribed' }, 409);
    form.set('mode', 'subscription');
    form.set('subscription_data[metadata][cfl_user_id]', user.id);
    form.set('subscription_data[metadata][cfl_offer]', offerId);
    // No Stripe-side trial: the 14-day trial is ours, needs no card, and has
    // already happened or not by the time anyone reaches a checkout.
    form.set('success_url', `${SITE_URL}/account.html?checkout=done`);
  }

  const res = await fetch('https://api.stripe.com/v1/checkout/sessions', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${STRIPE_SECRET_KEY}`,
      'Content-Type': 'application/x-www-form-urlencoded',
      // Stripe idempotency: a double-clicked button must not create two
      // sessions, and therefore cannot create two purchases.
      'Idempotency-Key': `cfl_checkout_${user.id}_${idemScope}_${new Date().toISOString().slice(0, 13)}`,
    },
    body: form.toString(),
  });

  if (!res.ok) {
    console.error('[stripe-checkout] session creation failed', res.status);
    return json({ error: 'stripe_error' }, 502);
  }
  const session = await res.json();
  return json({ url: session.url });
});
