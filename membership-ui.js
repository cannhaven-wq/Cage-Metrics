/* ==========================================================================
   membership-ui.js — the trial, the products and the buy buttons, drawn once.

   PLAIN ENGLISH: pricing.html, account.html and brief.html all need to show
   the same things — what a member holds, when their trial ends, what they can
   buy. This file draws those, so the three pages cannot tell a member three
   different stories.

   WHAT IT MAY AND MAY NOT DO
     - It ASKS the database what the member holds (v_my_access and friends)
       and phrases the answer with access.js. It never decides access.
     - It never enables a buy button on its own opinion. A button works only
       when entitlements.js says checkout may be enabled — or in the preview
       build, where the "payment" is simulated and says so.
     - If the database does not know about trials and products yet (the
       migration is not applied), every function here degrades to the plain
       truth: "not open yet". Nothing breaks and nothing is promised.

   Needs: _shared.js, _auth.js, entitlements.js, access.js (in that order).
   ========================================================================== */
(function () {
  'use strict';

  const M = {};
  const E = window.cflEntitlements;
  const A = window.cflAccess;
  const esc = s => window.cfl.escapeHtml(String(s === null || s === undefined ? '' : s));

  M.canCheckout = function () { return E.checkoutMayBeEnabled() || E.isPreview(); };

  M.checkoutOffReason = function () {
    return 'Checkout is switched off. Before CFL charges anybody, the terms of sale and the privacy ' +
           'policy have to be checked by a lawyer, and the prices have to be approved. Until then ' +
           'these buttons do nothing, and the server behind them refuses as well.';
  };

  /* ----------------------------------------------------------------------
     load — the member's own access, as the DATABASE reports it.
     { ready:false } when the backend does not have trials/products yet.
     ---------------------------------------------------------------------- */
  M.load = async function () {
    const sb = window.cflSupabase;
    const none = { ready: false, signedIn: window.cflAuth.isSignedIn(), state: null, server: null };
    try {
      const { data: acc, error } = await sb.from('v_my_access').select('*').maybeSingle();
      if (error || !acc) return none;
      let subs = [], buys = [];
      if (acc.user_id) {
        const r1 = await sb.from('v_my_subscriptions').select('offer_id, products, status, access_until, cancel_at_period_end');
        const r2 = await sb.from('v_my_event_purchases').select('event_id, event_name, event_date, purchased_at, refunded_at');
        subs = (r1 && r1.data) || [];
        buys = (r2 && r2.data) || [];
      }
      return {
        ready: true,
        signedIn: !!acc.user_id,
        server: acc,
        // The server's clock, so "days left" cannot be wrong because a
        // reader's own clock is.
        now: acc.server_now || new Date().toISOString(),
        state: {
          is_beta: !!acc.is_beta,
          trial: acc.trial_expires_at ? { started_at: acc.trial_started_at, expires_at: acc.trial_expires_at } : null,
          subscriptions: subs,
          event_purchases: buys
        }
      };
    } catch (e) { return none; }
  };

  M.startTrial = async function () {
    try {
      const { data, error } = await window.cflSupabase.rpc('start_trial');
      if (error) return { outcome: 'error' };
      const row = Array.isArray(data) ? data[0] : data;
      return row || { outcome: 'error' };
    } catch (e) { return { outcome: 'error' }; }
  };

  M.trialOutcomeText = function (r) {
    const day = r && r.expires_at ? A.formatDay(r.expires_at) : null;
    switch (r && r.outcome) {
      case 'started': return 'Your trial has started. You have everything until ' + day + '. No card is on file and nothing will be charged.';
      case 'already_used': return 'This account has already had its trial' + (day ? ' (it ran until ' + day + ')' : '') + '. There is one per account.';
      case 'already_has_everything': return 'Your account already has everything, free during beta.';
      case 'already_a_customer': return 'The trial is for new accounts. You can subscribe to a product any time.';
      case 'not_signed_in': return 'Sign in first, then start your trial.';
      default: return 'We could not start the trial just now. Nothing was charged. Try again in a minute.';
    }
  };

  /* ----------------------------------------------------------------------
     buy — hand the member to the payment provider. Returns a reason string
     when it does nothing, so the page can say why.
     ---------------------------------------------------------------------- */
  M.buy = async function (offerId, eventId) {
    if (!M.canCheckout()) return { ok: false, reason: 'checkout_off' };
    if (!E.offerOnSale(E.offer(offerId))) return { ok: false, reason: 'not_on_sale' };
    if (!window.cflAuth.isSignedIn()) {
      window.location.href = '/signup.html?next=' + encodeURIComponent(window.location.pathname + window.location.search);
      return { ok: false, reason: 'not_signed_in' };
    }
    try {
      const { data, error } = await window.cflSupabase.functions.invoke('stripe-checkout', {
        body: eventId ? { offer: offerId, event_id: eventId } : { offer: offerId }
      });
      if (error || !data || !data.url) return { ok: false, reason: (data && data.error) || 'unavailable' };
      window.cfl.track('checkout_started', { plan: offerId });
      window.location.href = data.url;
      return { ok: true };
    } catch (e) { return { ok: false, reason: 'unavailable' }; }
  };

  M.manageBilling = async function () {
    try {
      const { data, error } = await window.cflSupabase.functions.invoke('stripe-portal', { body: {} });
      if (error || !data || !data.url) return { ok: false };
      window.location.href = data.url;
      return { ok: true };
    } catch (e) { return { ok: false }; }
  };

  M.buyFailText = function (reason) {
    switch (reason) {
      case 'checkout_off': return M.checkoutOffReason();
      case 'not_on_sale': return 'This is not on sale yet. Nothing paid-only is built for it, so there is nothing to buy.';
      case 'already_subscribed': return 'You already have everything this includes.';
      case 'already_has_access': return 'You can already read this brief.';
      case 'no_published_brief': return 'This brief has not been published yet, so it cannot be bought.';
      case 'not_signed_in': return 'Sign in first.';
      default: return 'The payment page could not be opened. Nothing was charged.';
    }
  };

  /* ----------------------------------------------------------------------
     wireOffers — every [data-offer] on the page: fill the price from the
     config, and enable the button only when checkout may be enabled AND
     the offer has something built behind it (entitlements.js::offerOnSale).
     The buttons are DISABLED IN THE SERVED HTML; this can only ever turn
     one on, never be the thing that turns it off.
     ---------------------------------------------------------------------- */
  M.wireOffers = function (root, opts) {
    const o = opts || {};
    const rows = {};
    E.offerRows().forEach(r => { rows[r.id] = r; });
    (root || document).querySelectorAll('[data-offer-price]').forEach(el => {
      const r = rows[el.getAttribute('data-offer-price')];
      if (r) el.textContent = r.price;
    });
    (root || document).querySelectorAll('[data-offer-billing]').forEach(el => {
      const r = rows[el.getAttribute('data-offer-billing')];
      if (r) el.textContent = r.billing;
    });
    (root || document).querySelectorAll('button[data-offer]').forEach(btn => {
      const id = btn.getAttribute('data-offer');
      const r = rows[id];
      if (!r) return;
      // An offer with nothing built behind it is never live, the preview included.
      const live = M.canCheckout() && r.on_sale && (r.set || E.isPreview());
      btn.disabled = !live;
      btn.setAttribute('aria-disabled', live ? 'false' : 'true');
      if (!live || btn._wired) return;
      btn._wired = true;
      btn.addEventListener('click', async () => {
        const eventId = btn.getAttribute('data-event-id');
        btn.disabled = true;
        const res = await M.buy(id, eventId ? Number(eventId) : null);
        if (!res.ok) {
          btn.disabled = false;
          if (o.onFail) o.onFail(M.buyFailText(res.reason), btn);
        }
      });
    });
  };

  /* ----------------------------------------------------------------------
     statusHtml — the block at the top of the member page.
     ---------------------------------------------------------------------- */
  M.statusHtml = function (loaded) {
    if (!loaded.ready) {
      return '<p class="mem-note">Trials and paid products are not open yet. Your account is unchanged and nothing has been charged.</p>';
    }
    const s = loaded.state, now = loaded.now;
    const sum = A.summary(s, now);
    const ts = A.trialState(s, now);
    let html = '<div class="mem-summary mem-' + esc(sum.kind) + '"><div class="mem-head">' + esc(sum.head) + '</div>' +
               (sum.body ? '<p>' + esc(sum.body) + '</p>' : '') + '</div>';
    if (ts.status === 'active') {
      html += '<div class="account-row"><div class="label">Trial ends</div><div class="value" id="trialEnds">' +
              esc(A.formatDay(ts.expiresAt)) + '</div></div>';
    } else if (ts.status === 'expired') {
      html += '<div class="account-row"><div class="label">Trial ended</div><div class="value" id="trialEnds">' +
              esc(A.formatDay(ts.expiresAt)) + '</div></div>';
    }
    html += A.PRODUCTS.map(p => {
      const d = A.describeProduct(s, p, now);
      return '<div class="account-row mem-product" data-product="' + esc(p) + '" data-has="' + (d.has ? 'yes' : 'no') + '">' +
             '<div class="label">' + esc(A.productName(p)) + '</div>' +
             '<div class="value"><span class="mem-badge ' + (d.has ? 'on' : 'off') + '">' + esc(d.badge) + '</span> ' +
             '<span class="mem-line">' + esc(d.line) + '</span></div></div>';
    }).join('');
    return html;
  };

  // Subscriptions and one-off purchases, kept visibly apart: one list renews,
  // the other never does.
  M.purchasesHtml = function (loaded) {
    if (!loaded.ready || !loaded.signedIn) return '';
    const s = loaded.state;
    const subs = (s.subscriptions || []).map(x => {
      const o = E.offer(x.offer_id);
      const live = x.access_until && Date.parse(x.access_until) > Date.parse(loaded.now);
      const stops = x.cancel_at_period_end || x.status === 'canceled';
      const line = !live ? 'Ended.'
        : stops ? 'Cancelled. Access until ' + A.formatDay(x.access_until) + '.'
        : x.status === 'past_due' ? 'Payment failed. Access until ' + A.formatDay(x.access_until) + ' while the card is retried.'
        : 'Renews on ' + A.formatDay(x.access_until) + '.';
      return '<li data-sub="' + esc(x.offer_id) + '"><strong>' + esc(o ? o.name : x.offer_id) + '</strong> ' +
             '<span class="mem-kind">Monthly subscription</span><br><span class="mem-line">' + esc(line) + '</span></li>';
    }).join('');
    const buys = (s.event_purchases || []).map(x =>
      '<li data-purchase="' + esc(x.event_id) + '"><strong><a href="/brief.html?event=' + esc(x.event_id) + '">' +
      esc(x.event_name || ('Event ' + x.event_id)) + '</a></strong> <span class="mem-kind">One payment · does not renew</span><br>' +
      '<span class="mem-line">' + (x.refunded_at ? 'Refunded on ' + esc(A.formatDay(x.refunded_at)) + '.'
        : 'Bought on ' + esc(A.formatDay(x.purchased_at)) + '. Yours to keep.') + '</span></li>').join('');
    return '<h3 class="mem-h3">Subscriptions</h3>' +
           (subs ? '<ul class="mem-list" id="subList">' + subs + '</ul>' : '<p class="mem-note" id="subList">None. Nothing renews on this account.</p>') +
           '<h3 class="mem-h3">Single-event briefs</h3>' +
           (buys ? '<ul class="mem-list" id="buyList">' + buys + '</ul>' : '<p class="mem-note" id="buyList">None bought.</p>');
  };

  window.cflMember = M;
})();
