// =============================================================================
// stripe-webhook — hears back from Stripe and keeps entitlement true.
// =============================================================================
// Thin on purpose. The decision of what an event MEANS lives in
// billing-lifecycle.js, which is a pure function and is tested exhaustively in
// Node without a Stripe account. This file does four things:
//
//   1. verify the signature          (reject anything unsigned or stale)
//   2. dedupe on the Stripe event id (Stripe delivers at least once)
//   3. ask billing-lifecycle what it means
//   4. hand the result to ONE database function, which is what writes
//
// WHAT IT WRITES, SINCE THE PRODUCT SPLIT (2026-12-07)
//   a subscription  -> billing_apply_subscription()     (product_subscriptions)
//   one event brief -> billing_record_event_purchase()  (event_purchases)
//   a full refund   -> billing_refund_event_purchase()
// Those functions are service_role only and are themselves idempotent and
// order-safe, so a repeated or late Stripe message changes nothing. They are
// tested on a real Postgres by tests/test_product_access_sql.py. A ONE-TIME
// PURCHASE NEVER REACHES THE SUBSCRIPTION PATH: it returns before it.
//
// WHY IT ALWAYS RETURNS 200 ON A HANDLED-BUT-UNAPPLIABLE EVENT
// A non-2xx makes Stripe retry, with backoff, for days. That is right for "I
// am broken" and wrong for "I do not know this member yet". So: a bad
// signature is 400, a genuine failure to write is 500 (retry me), and anything
// we understood but could not apply is 200 with the reason recorded in
// billing_events. The row is the audit trail; the status code is flow control.
//
// verify_jwt MUST be false: Stripe does not send a Supabase JWT. The signature
// check below is the authentication, which is why it runs before anything else
// and why the function refuses outright when the secret is missing.
// =============================================================================

import 'jsr:@supabase/functions-js/edge-runtime.d.ts';
import { createClient } from 'jsr:@supabase/supabase-js@2';

// ---------------------------------------------------------------------------
// The lifecycle rules, kept byte-identical to billing-lifecycle.js.
// tests/billing-lifecycle.test.js asserts the two copies agree, because an
// edge function cannot import from the repo root at deploy time.
// ---------------------------------------------------------------------------
const PRO_TIER = 'premium';
const FREE_TIER = 'free';
const STATUS_KEEPS_PERIOD = ['active', 'trialing', 'past_due'];
const STATUS_ENDS_NOW = ['unpaid', 'incomplete', 'incomplete_expired', 'paused'];
const HANDLED = [
  'checkout.session.completed',
  'customer.subscription.created',
  'customer.subscription.updated',
  'customer.subscription.deleted',
  'invoice.paid',
  'invoice.payment_succeeded',
  'invoice.payment_failed',
  'checkout.session.async_payment_succeeded',
  'charge.refunded',
];
const EVENT_BRIEF_OFFER = 'event_brief';

// Which offer a subscription is for: read from the PRICE Stripe says it is
// on, looked up in a map built from our own secrets. A price we do not sell
// maps to null, and null grants nothing.
function priceIdOf(o: any): string | null {
  const items = o && o.items && Array.isArray(o.items.data) ? o.items.data : [];
  const first = items[0];
  if (!first) return null;
  if (first.price) return idOf(first.price);
  if (first.plan) return idOf(first.plan);
  return null;
}
function offerForPrice(priceId: string | null, priceMap: Record<string, string> | null): string | null {
  if (!priceId || !priceMap) return null;
  return Object.prototype.hasOwnProperty.call(priceMap, priceId) ? priceMap[priceId] : null;
}
// What a payment-mode checkout means. Mirrors billing-lifecycle.js::decide.
function purchaseFrom(o: any) {
  const md = o?.metadata ?? {};
  const eventId = Number(md.cfl_event_id);
  if (md.cfl_offer !== EVENT_BRIEF_OFFER || !Number.isInteger(eventId) || eventId <= 0) {
    return { action: 'ignore', reason: 'payment_not_for_a_known_offer' };
  }
  if (o.payment_status !== 'paid') return { action: 'note', reason: 'payment_not_yet_paid' };
  return {
    action: 'purchase',
    eventBriefId: eventId,
    sessionId: idOf(o.id),
    paymentIntentId: idOf(o.payment_intent),
    amountCents: Number.isInteger(o.amount_total) ? o.amount_total : null,
    currency: o.currency || null,
    reason: 'event_brief_paid',
  };
}

function iso(unix: unknown): string | null {
  const n = Number(unix);
  if (!isFinite(n) || n <= 0) return null;
  return new Date(n * 1000).toISOString();
}
function idOf(v: unknown): string | null {
  if (!v) return null;
  return typeof v === 'string' ? v : ((v as any).id ? String((v as any).id) : null);
}
// Stripe API < 2025-03-31: current_period_end on the subscription.
// 2025-03-31 ("basil") and later: on each subscription item. Top level first,
// else the latest item end, else null (and entitlementFor fails closed).
function unixOrNull(v: unknown): number | null {
  if (v === null || v === undefined || v === '') return null;
  const n = Number(v);
  return (isFinite(n) && n > 0) ? n : null;
}
function periodEndOf(o: any): number | null {
  if (!o) return null;
  const top = unixOrNull(o.current_period_end);
  if (top !== null) return top;
  const items = o.items && Array.isArray(o.items.data) ? o.items.data : [];
  let best: number | null = null;
  for (const it of items) {
    const n = unixOrNull(it?.current_period_end);
    if (n !== null && (best === null || n > best)) best = n;
  }
  return best;
}
function entitlementFor(status: string, endIso: string | null, now: number) {
  const endMs = endIso ? Date.parse(endIso) : NaN;
  const running = isFinite(endMs) && endMs > now;
  if (STATUS_ENDS_NOW.includes(status)) return { tier: FREE_TIER, expiresAt: null, reason: 'status_' + status + '_ends_access' };
  if (STATUS_KEEPS_PERIOD.includes(status)) {
    // FAIL CLOSED: a paying status with no readable period end never grants
    // open-ended access. See billing-lifecycle.js.
    if (!endIso) return { tier: FREE_TIER, expiresAt: null, reason: 'status_' + status + '_no_period_end_fails_closed' };
    return { tier: PRO_TIER, expiresAt: endIso, reason: 'status_' + status };
  }
  if (status === 'canceled') {
    return running
      ? { tier: PRO_TIER, expiresAt: endIso, reason: 'canceled_but_period_paid' }
      : { tier: FREE_TIER, expiresAt: null, reason: 'canceled_period_over' };
  }
  return { tier: FREE_TIER, expiresAt: null, reason: 'unknown_status_' + status };
}
function userIdFrom(o: any): string | null {
  if (!o) return null;
  if (o.client_reference_id) return String(o.client_reference_id);
  if (o.metadata?.cfl_user_id) return String(o.metadata.cfl_user_id);
  if (o.subscription_details?.metadata?.cfl_user_id) return String(o.subscription_details.metadata.cfl_user_id);
  return null;
}

// ---------------------------------------------------------------------------
// Stripe signature verification, in Web Crypto. v1 HMAC-SHA256 over
// "<timestamp>.<raw body>", compared in constant time, with a tolerance so a
// captured request cannot be replayed indefinitely.
// ---------------------------------------------------------------------------
const TOLERANCE_SECONDS = 300;

function timingSafeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

async function verifyStripeSignature(raw: string, header: string, secret: string, nowSec: number) {
  if (!header) return { ok: false, reason: 'missing_signature' };
  const parts = Object.fromEntries(
    header.split(',').map((kv) => { const i = kv.indexOf('='); return [kv.slice(0, i).trim(), kv.slice(i + 1).trim()]; }),
  ) as Record<string, string>;
  const t = Number(parts['t']);
  const given = parts['v1'];
  if (!isFinite(t) || !given) return { ok: false, reason: 'malformed_signature' };
  if (Math.abs(nowSec - t) > TOLERANCE_SECONDS) return { ok: false, reason: 'timestamp_outside_tolerance' };

  const key = await crypto.subtle.importKey(
    'raw', new TextEncoder().encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign'],
  );
  const sig = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(`${t}.${raw}`));
  const expected = Array.from(new Uint8Array(sig)).map((b) => b.toString(16).padStart(2, '0')).join('');
  return timingSafeEqual(expected, given) ? { ok: true, reason: 'verified' } : { ok: false, reason: 'signature_mismatch' };
}

// { stripe price id: offer id }, from the function's own secrets. An offer
// with no price configured simply is not in the map. STRIPE_PRICE_ID is the
// name the first build used for the one all-access price; still honoured.
function priceMapFromEnv(): Record<string, string> {
  const pairs: Array<[string | undefined, string]> = [
    [Deno.env.get('STRIPE_PRICE_MARKET_MONTHLY'), 'market_monthly'],
    [Deno.env.get('STRIPE_PRICE_FIGHT_MONTHLY'), 'fight_monthly'],
    [Deno.env.get('STRIPE_PRICE_BRIEF_MONTHLY'), 'brief_monthly'],
    [Deno.env.get('STRIPE_PRICE_ALL_ACCESS_MONTHLY') ?? Deno.env.get('STRIPE_PRICE_ID'), 'all_access_monthly'],
  ];
  const map: Record<string, string> = {};
  for (const [price, offer] of pairs) if (price) map[price] = offer;
  return map;
}

Deno.serve(async (req: Request) => {
  if (req.method !== 'POST') return new Response('method_not_allowed', { status: 405 });

  const WEBHOOK_SECRET = Deno.env.get('STRIPE_WEBHOOK_SECRET');
  const SERVICE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  const SUPA_URL = Deno.env.get('SUPABASE_URL');
  // Fail CLOSED. An unconfigured webhook that returns 200 would tell Stripe
  // its events were handled when nothing was recorded at all.
  if (!WEBHOOK_SECRET || !SERVICE_KEY || !SUPA_URL) {
    console.error('[stripe-webhook] not configured — refusing');
    return new Response('not_configured', { status: 503 });
  }

  const raw = await req.text();
  const nowSec = Math.floor(Date.now() / 1000);
  const verdict = await verifyStripeSignature(raw, req.headers.get('stripe-signature') ?? '', WEBHOOK_SECRET, nowSec);
  if (!verdict.ok) {
    console.warn('[stripe-webhook] rejected:', verdict.reason);
    return new Response(verdict.reason, { status: 400 });
  }

  let event: any;
  try { event = JSON.parse(raw); } catch { return new Response('bad_json', { status: 400 }); }

  const admin = createClient(SUPA_URL, SERVICE_KEY);
  const o = event?.data?.object ?? {};
  const customerId = idOf(o.customer);
  const now = Date.now();

  // ---- 2. DEDUPE FIRST. The unique index is the lock. -----------------------
  const { error: dupeErr } = await admin.from('billing_events').insert({
    stripe_event_id: event.id,
    event_type: event.type,
    stripe_customer_id: customerId,
    outcome: 'received',
  });
  if (dupeErr) {
    if ((dupeErr as any).code !== '23505') {
      console.error('[stripe-webhook] could not record event', dupeErr);
      return new Response('record_failed', { status: 500 });   // ask Stripe to retry
    }
    // 23505 = we have seen this event id. Two different things hide here:
    //
    //   it was FINISHED   -> acknowledge, do not apply twice.
    //   it was NEVER FINISHED (outcome still 'received') -> a write failed
    //     last time and we answered 500 precisely so Stripe would retry.
    //     This IS that retry. Treating it as a duplicate would drop the
    //     event for good — which is what this function did until 2026-12-07.
    //
    // Reprocessing is safe: every write below is idempotent in the database.
    const { data: seen } = await admin.from('billing_events')
      .select('outcome').eq('stripe_event_id', event.id).maybeSingle();
    if (!seen || seen.outcome !== 'received') {
      return new Response('duplicate_ignored', { status: 200 });
    }
  }

  const finish = async (outcome: string, detail: string, extra: Record<string, unknown> = {}) => {
    await admin.from('billing_events')
      .update({ outcome, detail, ...extra })
      .eq('stripe_event_id', event.id);
    return new Response(outcome, { status: 200 });
  };

  if (!HANDLED.includes(event.type)) return await finish('ignored', 'unhandled_event_type');

  // ---- a full refund of a one-time purchase -------------------------------
  // Matched on the payment itself, so it needs no member lookup.
  if (event.type === 'charge.refunded') {
    if (o.refunded !== true) return await finish('noted', 'partial_refund_changes_nothing');
    const { data, error } = await admin.rpc('billing_refund_event_purchase', {
      p_payment_intent_id: idOf(o.payment_intent),
    });
    if (error) { console.error(error); return new Response('write_failed', { status: 500 }); }
    return await finish(String(data), 'charge_fully_refunded');
  }

  // ---- §resolving a member ------------------------------------------------
  // Stripe's metadata first; the stored customer id second. If neither
  // resolves, record and acknowledge — a later checkout.session.completed
  // links the customer and the next subscription event applies. Retrying
  // would not make the member appear.
  let userId = userIdFrom(o);
  if (!userId && customerId) {
    const { data: p } = await admin.from('profiles').select('id').eq('stripe_customer_id', customerId).maybeSingle();
    userId = p?.id ?? null;
  }
  if (!userId) return await finish('deferred', 'no_member_matched_yet', { stripe_customer_id: customerId });

  // ---- checkout completed --------------------------------------------------
  if (event.type === 'checkout.session.completed' || event.type === 'checkout.session.async_payment_succeeded') {
    // A ONE-TIME PURCHASE. Handled and returned here, before anything that
    // knows what a subscription is.
    if (o.mode === 'payment') {
      const p = purchaseFrom(o);
      if (p.action !== 'purchase') return await finish(p.action === 'note' ? 'noted' : 'ignored', p.reason, { user_id: userId });
      const { data, error } = await admin.rpc('billing_record_event_purchase', {
        p_user_id: userId,
        p_event_id: p.eventBriefId,
        p_session_id: p.sessionId,
        p_payment_intent_id: p.paymentIntentId,
        p_amount_cents: p.amountCents,
        p_currency: p.currency,
        p_customer_id: customerId,
      });
      if (error) { console.error(error); return new Response('write_failed', { status: 500 }); }
      return await finish(String(data), 'event_brief:' + p.eventBriefId, { user_id: userId });
    }
    if (event.type !== 'checkout.session.completed' || (o.mode && o.mode !== 'subscription')) {
      return await finish('ignored', 'not_a_subscription_checkout');
    }
    // A subscription checkout: link only, never entitle.
    const { error } = await admin.from('profiles')
      .update({ stripe_customer_id: customerId })
      .eq('id', userId);
    if (error) { console.error(error); return new Response('write_failed', { status: 500 }); }
    return await finish('linked', 'customer_linked_awaiting_subscription',
      { user_id: userId, subscription_id: idOf(o.subscription) });
  }

  // ---- invoices: note only. The subscription event carries the dates. -----
  if (event.type.startsWith('invoice.')) {
    return await finish('noted', event.type, { user_id: userId, subscription_id: idOf(o.subscription) });
  }

  // ---- the subscription: the only thing that sets product access ----------
  const status = event.type === 'customer.subscription.deleted' ? 'canceled' : String(o.status ?? '');
  const periodEnd = iso(periodEndOf(o));
  const ent = entitlementFor(status, periodEnd, now);
  const offerId = offerForPrice(priceIdOf(o), priceMapFromEnv());
  // FAIL CLOSED: a price we do not sell grants nothing, and says so.
  if (!offerId) {
    return await finish('ignored', 'unknown_price_grants_nothing', { user_id: userId, subscription_id: idOf(o.id) });
  }
  const accessUntil = ent.tier === PRO_TIER ? ent.expiresAt : null;

  const { data: applied, error: writeErr } = await admin.rpc('billing_apply_subscription', {
    p_user_id: userId,
    p_subscription_id: idOf(o.id),
    p_customer_id: customerId,
    p_offer_id: offerId,
    p_status: status,
    p_access_until: accessUntil,
    p_cancel_at_period_end: !!o.cancel_at_period_end,
    // Stripe's own clock for this event, so a late older event cannot undo
    // a newer one.
    p_event_at: iso(event.created) ?? new Date(now).toISOString(),
  });

  if (writeErr) { console.error('[stripe-webhook] write failed', writeErr); return new Response('write_failed', { status: 500 }); }

  return await finish(String(applied), ent.reason, {
    user_id: userId,
    subscription_id: idOf(o.id),
    applied_tier: offerId,
    applied_expires_at: accessUntil,
  });
});
