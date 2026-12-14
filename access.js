/* ==========================================================================
   access.js — which products a member holds right now, and why.

   PLAIN ENGLISH: a member can hold Market Lab Pro, Fight Lab Pro, the
   Intelligence Brief, any mix of them, or none. Access comes from one of four places — the beta grant, a
   running 14-day trial, a paid subscription, or a one-off purchase of a single
   event's brief. This file states that rule once, as a pure function, so the
   member page, the preview and the tests all read the same thing.

   THIS FILE DECIDES NOTHING THAT MATTERS. It is presentation only. The rule
   that actually withholds data is the same rule written in Postgres:
   `current_user_has_product()` and `current_user_can_read_brief()` in
   research/commercial/product_access.DRAFT.sql. tests/fixtures/access-cases.json
   is run through BOTH — this file in Node and those functions on a throwaway
   Postgres — so the two cannot drift without a test failing.

   THE RULE
     has product P at time T when any of:
       - the beta grant is on                              (via 'beta')
       - a subscription that includes P has access_until > T   (via 'subscription')
       - the trial exists and trial.expires_at > T         (via 'trial')
     may read event E's brief when:
       - has product 'brief', or
       - bought E's brief and it was not refunded          (via 'event_purchase')

   `access_until` is written by the Stripe webhook from billing-lifecycle.js:
   it is the end of the paid period while a subscription is active, past due or
   cancelled-but-paid-for, and NULL the moment access should stop. So this file
   never interprets a Stripe status. A trial that ends simply stops matching:
   nothing has to run for an account to go back to free.

   No network, no database, no clock of its own: every function takes `now`.
   ========================================================================== */
(function () {
  'use strict';

  const A = {};

  A.PRODUCTS = ['market', 'fight', 'brief'];
  A.TRIAL_DAYS = 14;

  function ms(v) {
    if (v === null || v === undefined || v === '') return NaN;
    return typeof v === 'number' ? v : Date.parse(v);
  }
  function nowMs(now) { return (now === undefined || now === null) ? Date.now() : ms(now); }
  function later(a, b) { return (a === null || ms(b) > ms(a)) ? b : a; }

  /* ----------------------------------------------------------------------
     productAccess — does the member hold product P, through what, until when.
     `until` is null for the beta grant (it has no end date).
     A paid subscription outranks the trial for display: someone who buys
     during their trial should be told they are a subscriber.
     ---------------------------------------------------------------------- */
  A.productAccess = function (state, product, now) {
    const s = state || {};
    const t = nowMs(now);
    if (A.PRODUCTS.indexOf(product) === -1) return { has: false, via: null, until: null };
    if (s.is_beta) return { has: true, via: 'beta', until: null };

    let subUntil = null;
    (s.subscriptions || []).forEach(sub => {
      if (!sub || !Array.isArray(sub.products) || sub.products.indexOf(product) === -1) return;
      const u = ms(sub.access_until);
      if (isFinite(u) && u > t) subUntil = later(subUntil, sub.access_until);
    });
    if (subUntil !== null) return { has: true, via: 'subscription', until: subUntil };

    const tr = s.trial;
    if (tr && isFinite(ms(tr.expires_at)) && ms(tr.expires_at) > t) {
      return { has: true, via: 'trial', until: tr.expires_at };
    }
    return { has: false, via: null, until: null };
  };

  A.hasProduct = function (state, product, now) { return A.productAccess(state, product, now).has; };

  A.canReadBrief = function (state, eventId, now) {
    const brief = A.productAccess(state, 'brief', now);
    if (brief.has) return { allowed: true, via: brief.via, until: brief.until };
    const bought = ((state && state.event_purchases) || []).some(p =>
      p && String(p.event_id) === String(eventId) && !p.refunded_at);
    return bought
      ? { allowed: true, via: 'event_purchase', until: null }
      : { allowed: false, via: null, until: null };
  };

  /* ----------------------------------------------------------------------
     trialState — never | active | expired, with whole days left.
     daysLeft rounds UP: with two hours left a member has "1 day left", not 0.
     ---------------------------------------------------------------------- */
  A.trialState = function (state, now) {
    const tr = state && state.trial;
    if (!tr || !isFinite(ms(tr.expires_at))) return { status: 'never', expiresAt: null, daysLeft: 0 };
    const left = ms(tr.expires_at) - nowMs(now);
    if (left > 0) return { status: 'active', expiresAt: tr.expires_at, daysLeft: Math.ceil(left / 86400000) };
    return { status: 'expired', expiresAt: tr.expires_at, daysLeft: 0 };
  };

  // One trial per account, ever. Not offered while the beta grant already
  // gives the account everything.
  A.trialAvailable = function (state) {
    const s = state || {};
    return !s.is_beta && !s.trial;
  };

  A.trialExpiry = function (startedAt) {
    return new Date(ms(startedAt) + A.TRIAL_DAYS * 86400000).toISOString();
  };

  // PINNED TO UTC, for the reason billing-lifecycle.js::formatDay gives: a
  // date shown in local time can read as the day BEFORE access really ends.
  A.formatDay = function (iso) {
    const t = ms(iso);
    if (!isFinite(t)) return null;
    try {
      return new Date(t).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric', timeZone: 'UTC' });
    } catch (e) { return new Date(t).toISOString().slice(0, 10); }
  };

  const PRODUCT_NAME = { market: 'Market Lab Pro', fight: 'Fight Lab Pro', brief: 'Intelligence Brief' };
  A.productName = function (key) { return PRODUCT_NAME[key] || key; };

  /* ----------------------------------------------------------------------
     describeProduct — the member-facing line for one product. Plain first.
     ---------------------------------------------------------------------- */
  A.describeProduct = function (state, product, now) {
    const a = A.productAccess(state, product, now);
    const day = A.formatDay(a.until);
    if (a.via === 'beta') return { has: true, badge: 'Included', line: 'Free during beta. Nothing is charged.' };
    if (a.via === 'subscription') {
      const ending = ((state && state.subscriptions) || []).filter(s =>
        s.products.indexOf(product) !== -1 && s.access_until === a.until)[0];
      const stops = ending && (ending.cancel_at_period_end || ending.status === 'canceled');
      if (ending && ending.status === 'past_due') {
        return { has: true, badge: 'Payment failed',
                 line: 'The last payment did not go through. You keep access until ' + day + '. Updating your card fixes it.' };
      }
      return stops
        ? { has: true, badge: 'Ending', line: 'Cancelled. You keep access until ' + day + ' — you have paid for it.' }
        : { has: true, badge: 'Subscribed', line: 'Renews on ' + day + '.' };
    }
    if (a.via === 'trial') {
      const ts = A.trialState(state, now);
      return { has: true, badge: 'Trial',
               line: 'Included in your trial until ' + day + ' (' + ts.daysLeft + (ts.daysLeft === 1 ? ' day' : ' days') + ' left).' };
    }
    return { has: false, badge: 'Not included', line: 'Not part of your account.' };
  };

  /* ----------------------------------------------------------------------
     summary — the headline at the top of the member page.
     ---------------------------------------------------------------------- */
  A.summary = function (state, now) {
    const s = state || {};
    const ts = A.trialState(s, now);
    const held = A.PRODUCTS.filter(p => A.productAccess(s, p, now).has);
    const paid = A.PRODUCTS.filter(p => A.productAccess(s, p, now).via === 'subscription');
    if (s.is_beta) {
      return { kind: 'beta', head: 'Free during beta',
               body: 'You have everything while CFL is in beta. Nothing is charged and no card is on file.' };
    }
    if (paid.length === A.PRODUCTS.length) {
      return { kind: 'paid', head: 'All Access', body: 'You have all three products.' };
    }
    if (paid.length) {
      return { kind: 'paid', head: paid.map(A.productName).join(' + '),
               body: ts.status === 'active'
                 ? 'Your trial still covers the rest until ' + A.formatDay(ts.expiresAt) + '.'
                 : 'You can add another product any time.' };
    }
    if (ts.status === 'active') {
      return { kind: 'trial', head: 'All Access trial',
               body: 'Your trial ends on ' + A.formatDay(ts.expiresAt) + ' (' + ts.daysLeft +
                     (ts.daysLeft === 1 ? ' day' : ' days') + ' left). No card is on file, so nothing is charged ' +
                     'when it ends — your account goes back to free unless you choose a product.' };
    }
    if (ts.status === 'expired') {
      return { kind: 'free', head: 'Free account',
               body: 'Your trial ended on ' + A.formatDay(ts.expiresAt) + '. Nothing was charged. ' +
                     'Everything free is still free, and you can buy a product whenever you like.' };
    }
    return { kind: 'free', head: 'Free account',
             body: held.length ? '' : 'You can try everything for ' + A.TRIAL_DAYS + ' days. No card needed.' };
  };

  const api = A;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else if (typeof window !== 'undefined') window.cflAccess = api;
})();
