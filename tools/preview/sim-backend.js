/* ==========================================================================
   tools/preview/sim-backend.js — PREVIEW ONLY. A pretend database and a
   pretend payment provider, living in the preview shell's memory.

   PLAIN ENGLISH: the preview shows the real pages, but nothing behind them is
   real. No account is created anywhere, no card exists, no money moves. This
   file plays the part of the database and of Stripe so the pages can be
   clicked through.

   WHAT IS REAL IN HERE AND WHAT IS NOT
     real   access.js decides who holds what — the same file the live pages
            use, and the one tests/product-access.test.js checks against the
            SQL on a real Postgres.
     real   billing-lifecycle.js decides what each payment event means — the
            same file the live webhook is tested against.
     not    the storage (a JavaScript object, gone on reload), the clock (you
            move it with the buttons), the payment page, and the brief (built
            from FICTITIOUS fixture fighters by the real composer — unless
            the preview was built with --brief, which loads a real DRAFT).

   So the preview proves the pages and the rules. It does NOT prove the
   database enforcement — tests/test_product_access_sql.py does that — and it
   does NOT prove anything about Stripe itself.
   ========================================================================== */
(function () {
  'use strict';
  const A = window.cflAccess, B = window.cflBilling, E = window.cflEntitlements;
  const DAY = 86400000;
  const BRIEFS = window.__SIM_BRIEFS;                       // built by build-preview.js
  const PRICE = { market_monthly: 'price_sim_market', fight_monthly: 'price_sim_fight', brief_monthly: 'price_sim_brief', all_access_monthly: 'price_sim_all' };
  const PRICE_MAP = {}; Object.keys(PRICE).forEach(function (k) { PRICE_MAP[PRICE[k]] = k; });

  const S = window.SIM = {};
  S.reset = function () {
    S.db = { users: [], session: null, trials: {}, subs: [], purchases: [], events: {}, customers: {}, n: 0 };
    S.clock = Date.parse((window.__SIM_DRAFT && window.__SIM_DRAFT.built_at) || '2026-12-07T15:00:00Z');
    S.log = [];
    S.lastEvent = null;
  };
  S.reset();
  S.now = function () { return S.clock; };
  S.iso = function (ms) { return new Date(ms === undefined ? S.clock : ms).toISOString(); };
  function note(t) { S.log.unshift(A.formatDay(S.iso()) + ' — ' + t); if (S.onChange) S.onChange(); }
  function me() { return S.db.session ? S.db.users.filter(function (u) { return u.id === S.db.session; })[0] : null; }
  function sessionOf(u) { return u ? { user: { id: u.id, email: u.email }, access_token: 'sim' } : null; }

  // The member's state in the shape access.js reads.
  S.stateFor = function (u) {
    if (!u) return { is_beta: false, trial: null, subscriptions: [], event_purchases: [] };
    return {
      is_beta: false,
      trial: S.db.trials[u.id] || null,
      subscriptions: S.db.subs.filter(function (s) { return s.user_id === u.id; }),
      event_purchases: S.db.purchases.filter(function (p) { return p.user_id === u.id; })
    };
  };
  function has(u, product) { return A.hasProduct(S.stateFor(u), product, S.now()); }
  function liveSub(u) { return S.stateFor(u).subscriptions.some(function (s) { return s.access_until && Date.parse(s.access_until) > S.now(); }); }
  function everything(u) { return A.PRODUCTS.every(function (p) { return has(u, p); }); }
  // Made-up market history for one made-up fight: one point from an hour ago
  // and one from 40 days ago. The gated copy follows the same rule as the SQL
  // draft (older than 14 days needs the market product). The open view is
  // what the live pages read today, so it answers everybody.
  function chartRows() {
    return [{ fight_id: 501, at: S.iso(S.now() - 3600000), market_p_a: 0.55 },
            { fight_id: 501, at: S.iso(S.now() - 40 * DAY), market_p_a: 0.6 }];
  }
  function gatedChart(u) {
    return chartRows().filter(function (r) { return Date.parse(r.at) >= S.now() - 14 * DAY || has(u, 'market'); });
  }
  function trialAvailable(u) { return !!u && !S.db.trials[u.id] && !S.db.subs.some(function (s) { return s.user_id === u.id; }); }

  /* ------------------------------------------------------------ "views" */
  const VIEWS = {
    profiles: function (u) { return u ? [{ id: u.id, email: u.email, display_name: u.display_name, tier: 'free', tier_expires_at: null, beta_premium: false, is_admin: false, created_at: u.created_at }] : []; },
    v_my_entitlement: function (u) { return [{ entitlement: everything(u) ? 'pro' : 'free', is_beta: false, paid_tier: 'free', paid_tier_expired: false }]; },
    v_my_access: function (u) {
      const t = u ? S.db.trials[u.id] : null;
      return [{ user_id: u ? u.id : null, is_beta: false, trial_started_at: t ? t.started_at : null, trial_expires_at: t ? t.expires_at : null,
                trial_available: trialAvailable(u), has_market: has(u, 'market'), has_fight: has(u, 'fight'), has_brief: has(u, 'brief'),
                entitlement: everything(u) ? 'pro' : 'free',
                has_billing_account: !!(u && S.db.customers[u.id]), server_now: S.iso() }];
    },
    v_my_subscriptions: function (u) { return S.stateFor(u).subscriptions.map(function (s) { return Object.assign({}, s); }); },
    v_my_event_purchases: function (u) {
      return S.stateFor(u).event_purchases.map(function (p) {
        const b = BRIEFS.filter(function (x) { return x.event_id === p.event_id; })[0];
        return Object.assign({ event_name: b ? b.event_name : null, event_date: b ? b.event_date : null }, p);
      });
    },
    v_my_billing: function (u) { return VIEWS.v_my_access(u); },
    v_fight_chart_series: function () { return chartRows(); },
    v_fight_chart_books: function () { return chartRows(); },
    v_market_fight_chart_series: gatedChart,
    v_market_fight_chart_books: gatedChart,
    // Public half of a brief: overview, sample, sources, limits, titles. Never the body.
    v_event_brief_index: function (u) {
      return BRIEFS.map(function (b) {
        return { event_id: b.event_id, event_name: b.event_name, event_date: b.event_date, title: b.title, sample: b.sample, overview: b.overview || null,
                 sources: b.sources, limitations: b.limitations, data_as_of: b.data_as_of, published_at: b.published_at,
                 updated_at: b.updated_at, section_titles: b.body.sections.map(function (s) { return { id: s.id, title: s.title }; }),
                 can_read: A.canReadBrief(S.stateFor(u), b.event_id, S.now()).allowed };
      });
    },
    // Gated half: a row exists only for a reader who may read it.
    v_event_brief_full: function (u) {
      return BRIEFS.filter(function (b) { return A.canReadBrief(S.stateFor(u), b.event_id, S.now()).allowed; })
        .map(function (b) { return { event_id: b.event_id, body: b.body }; });
    }
  };

  function query(q) {
    const u = me();
    if (q.op !== 'select') {
      if (q.table === 'profiles' && q.op === 'update' && u) {
        if ('display_name' in (q.values || {})) u.display_name = q.values.display_name;
        return { data: VIEWS.profiles(u)[0], error: null };
      }
      return { data: null, error: null };                        // funnel_events and friends: accepted, kept nowhere
    }
    const view = VIEWS[q.table];
    let rows = view ? view(u) : [];
    q.filters.forEach(function (f) { rows = rows.filter(function (r) { return String(r[f[0]]) === String(f[1]); }); });
    if (q.order) rows.sort(function (x, y) { return (x[q.order[0]] > y[q.order[0]] ? 1 : -1) * (q.order[1] ? 1 : -1); });
    if (q.limit) rows = rows.slice(0, q.limit);
    if (q.one) {
      if (!rows.length && q.one === 'single') return { data: null, error: { message: 'no rows' } };
      return { data: rows[0] || null, error: null };
    }
    return { data: rows, error: null };
  }

  /* ------------------------------------------------------- start_trial() */
  function startTrial() {
    const u = me();
    if (!u) return { outcome: 'not_signed_in', expires_at: null };
    const t = S.db.trials[u.id];
    if (t) return { outcome: 'already_used', expires_at: t.expires_at };
    if (S.db.subs.some(function (s) { return s.user_id === u.id; })) return { outcome: 'already_a_customer', expires_at: null };
    const started = S.iso();
    S.db.trials[u.id] = { started_at: started, expires_at: A.trialExpiry(started) };
    note('Trial started for ' + u.email + '. Ends ' + A.formatDay(S.db.trials[u.id].expires_at) + '.');
    return { outcome: 'started', expires_at: S.db.trials[u.id].expires_at };
  }

  /* ------------------------------------------- the pretend payment provider
     Builds events in Stripe's shape and hands them to deliver(), which is the
     webhook's job: dedupe on the event id, ask billing-lifecycle.js what the
     event means, apply it.                                                   */
  function stripeEvent(type, object) {
    S.db.n++;
    return { id: 'evt_sim_' + S.db.n, type: type, created: Math.floor(S.now() / 1000), data: { object: object } };
  }
  function subObject(sub, status, cancelAtEnd) {
    return { id: sub.stripe_subscription_id, customer: 'cus_sim_' + sub.user_id, status: status,
             current_period_end: Math.floor(Date.parse(sub.period_end) / 1000), cancel_at_period_end: !!cancelAtEnd,
             metadata: { cfl_user_id: sub.user_id }, items: { data: [{ price: { id: PRICE[sub.offer_id] } }] } };
  }
  S.deliver = function (ev) {
    if (S.db.events[ev.id]) { note('Payment event ' + ev.id + ' arrived a second time. Ignored: already recorded.'); return 'duplicate_ignored'; }
    S.db.events[ev.id] = true;
    S.lastEvent = ev;
    const d = B.decide(ev, S.now(), PRICE_MAP);
    if (d.action === 'purchase') {
      if (S.db.purchases.some(function (p) { return p.session_id === d.sessionId; })) return 'duplicate';
      S.db.purchases.push({ user_id: d.userId, event_id: d.eventBriefId, session_id: d.sessionId, payment_intent: d.paymentIntentId,
                            purchased_at: S.iso(), refunded_at: null });
      note('One-time payment recorded: the brief for event ' + d.eventBriefId + '. No subscription was created.');
      return 'recorded';
    }
    if (d.action === 'refund') {
      S.db.purchases.forEach(function (p) { if (p.payment_intent === d.paymentIntentId && !p.refunded_at) p.refunded_at = S.iso(); });
      note('Refund recorded. That brief is no longer unlocked.');
      return 'refunded';
    }
    if (d.action === 'apply') {
      let row = S.db.subs.filter(function (s) { return s.stripe_subscription_id === d.subscriptionId; })[0];
      if (row && row.last_event_at && Date.parse(d.eventAt) < Date.parse(row.last_event_at)) return 'stale_ignored';
      if (!row) { row = { user_id: d.userId, stripe_subscription_id: d.subscriptionId }; S.db.subs.push(row); }
      const offer = E.offer(d.offerId);
      row.offer_id = d.offerId; row.products = offer.grants.slice(); row.status = d.subscriptionStatus;
      row.access_until = d.accessUntil; row.cancel_at_period_end = !!d.cancelAtPeriodEnd; row.last_event_at = d.eventAt;
      if (!row.period_end) row.period_end = d.accessUntil;
      note(offer.name + ': ' + d.subscriptionStatus + (d.accessUntil ? ', access until ' + A.formatDay(d.accessUntil) : ', access ended') + '.');
      return 'applied';
    }
    return d.action || 'ignored';
  };
  S.redeliverLast = function () { return S.lastEvent ? S.deliver(S.lastEvent) : 'nothing_to_send'; };

  // What the payment page does when "Pay" is pressed.
  S.pay = function (pending) {
    const u = me(); if (!u) return;
    S.db.customers[u.id] = true;
    if (pending.offer === 'event_brief') {
      S.db.n++;
      S.deliver(stripeEvent('checkout.session.completed', { id: 'cs_sim_' + S.db.n, mode: 'payment', payment_status: 'paid',
        client_reference_id: u.id, customer: 'cus_sim_' + u.id, payment_intent: 'pi_sim_' + S.db.n,
        amount_total: E.offer('event_brief').proposed_cents, currency: 'usd',
        metadata: { cfl_offer: 'event_brief', cfl_event_id: String(pending.event_id), cfl_user_id: u.id } }));
      return;
    }
    S.db.n++;
    const sub = { user_id: u.id, stripe_subscription_id: 'sub_sim_' + S.db.n, offer_id: pending.offer, period_end: S.iso(S.now() + 30 * DAY) };
    S.deliver(stripeEvent('customer.subscription.created', subObject(sub, 'active', false)));
  };
  S.portal = function (action, subId) {
    const row = S.db.subs.filter(function (s) { return s.stripe_subscription_id === subId; })[0];
    if (!row) return;
    const shape = { user_id: row.user_id, stripe_subscription_id: subId, offer_id: row.offer_id, period_end: row.period_end };
    if (action === 'cancel') S.deliver(stripeEvent('customer.subscription.updated', subObject(shape, 'active', true)));
    if (action === 'resume') S.deliver(stripeEvent('customer.subscription.updated', subObject(shape, 'active', false)));
    if (action === 'fail') S.deliver(stripeEvent('customer.subscription.updated', subObject(shape, 'past_due', row.cancel_at_period_end)));
    // The provider gives up retrying the card. billing-lifecycle.js: access ends now.
    if (action === 'unpaid') S.deliver(stripeEvent('customer.subscription.updated', subObject(shape, 'unpaid', false)));
  };
  // A payment event that was held up and arrives late: it says `status`, but it
  // was created `daysAgo` days back, before the newest one already applied.
  // The newest state must win. Returns what the "webhook" answered.
  S.sendOld = function (subId, status, daysAgo) {
    const row = S.db.subs.filter(function (s) { return s.stripe_subscription_id === subId; })[0];
    if (!row) return 'no_such_subscription';
    const shape = { user_id: row.user_id, stripe_subscription_id: subId, offer_id: row.offer_id, period_end: row.period_end };
    const ev = stripeEvent('customer.subscription.updated', subObject(shape, status, false));
    ev.created = Math.floor((S.now() - daysAgo * DAY) / 1000);
    const r = S.deliver(ev);
    note('A payment event from ' + daysAgo + ' days ago arrived late (' + status + '). Answer: ' + r + '.');
    return r;
  };
  // Moving the clock is the only thing that "happens" on its own: when a paid
  // period ends, the provider either renews it or, if cancelled or unpaid,
  // ends it. A trial needs nothing to happen — it just stops matching.
  S.advance = function (days) {
    S.clock += days * DAY;
    S.db.subs.forEach(function (row) {
      if (!row.access_until || Date.parse(row.period_end) > S.now()) return;
      const shape = { user_id: row.user_id, stripe_subscription_id: row.stripe_subscription_id, offer_id: row.offer_id, period_end: row.period_end };
      if (row.cancel_at_period_end || row.status === 'past_due') {
        S.deliver(stripeEvent('customer.subscription.deleted', subObject(shape, 'canceled', false)));
      } else {
        while (Date.parse(shape.period_end) <= S.now()) shape.period_end = S.iso(Date.parse(shape.period_end) + 30 * DAY);
        row.period_end = shape.period_end; row.access_until = null;      // let the renewal event set it
        S.deliver(stripeEvent('customer.subscription.updated', subObject(shape, 'active', false)));
      }
    });
    note('Clock moved forward ' + days + (days === 1 ? ' day.' : ' days.'));
  };

  /* ----------------------------------------------- the pretend edge functions */
  function fn(name, body) {
    const u = me();
    if (!u) return { data: null, error: { message: 'not_signed_in' } };
    if (name === 'stripe-portal') {
      if (!S.db.customers[u.id]) return { data: { error: 'no_billing_account' }, error: { message: 'no_billing_account' } };
      return { data: { url: 'sim://portal' }, error: null };
    }
    if (name !== 'stripe-checkout') return { data: null, error: { message: 'unknown' } };
    const offer = E.offer(body.offer);
    if (!offer) return { data: { error: 'unknown_offer' }, error: { message: 'unknown_offer' } };
    // Same refusal as the real checkout function: nothing built, nothing sold.
    if (!E.offerOnSale(offer)) return { data: { error: 'not_on_sale' }, error: { message: 'not_on_sale' } };
    if (offer.kind === 'one_time') {
      const id = Number(body.event_id);
      if (!BRIEFS.some(function (b) { return b.event_id === id; })) return { data: { error: 'no_published_brief' }, error: { message: 'x' } };
      if (A.canReadBrief(S.stateFor(u), id, S.now()).via === 'event_purchase' || liveSubHas(u, 'brief')) return { data: { error: 'already_has_access' }, error: { message: 'x' } };
      return { data: { url: 'sim://checkout?offer=event_brief&event_id=' + id }, error: null };
    }
    if (offer.grants.every(function (p) { return liveSubHas(u, p); })) return { data: { error: 'already_subscribed' }, error: { message: 'x' } };
    return { data: { url: 'sim://checkout?offer=' + offer.id }, error: null };
  }
  function liveSubHas(u, product) { return A.productAccess(S.stateFor(u), product, S.now()).via === 'subscription'; }

  /* ------------------------------------------------------------ the router */
  S.handle = function (op, args) {
    const db = S.db;
    switch (op) {
      case 'query': return query(args);
      case 'rpc': return args.name === 'start_trial' ? { data: [startTrial()], error: null } : { data: null, error: { message: 'unknown function' } };
      case 'fn': return fn(args.name, args.body);
      case 'auth.getSession': return { data: { session: sessionOf(me()) }, error: null };
      case 'auth.signUp': {
        if (db.users.some(function (u) { return u.email === args.email; })) return { data: {}, error: { message: 'An account with that email already exists in this preview.' } };
        const u = { id: 'user-' + (db.users.length + 1), email: args.email, password: args.password, display_name: null, created_at: S.iso() };
        db.users.push(u); db.session = u.id;
        note('Account created: ' + u.email + ' (pretend — nothing was sent anywhere).');
        return { data: { user: sessionOf(u).user, session: sessionOf(u) }, error: null };
      }
      case 'auth.signIn': {
        const u = db.users.filter(function (x) { return x.email === args.email && x.password === args.password; })[0];
        if (!u) return { data: {}, error: { message: 'No preview account matches that email and password.' } };
        db.session = u.id;
        return { data: { user: sessionOf(u).user, session: sessionOf(u) }, error: null };
      }
      case 'auth.signOut': db.session = null; if (S.onChange) S.onChange(); return { error: null };
      default: return { data: null, error: { message: 'unsupported' } };
    }
  };
  S.me = me;
  // Draft-brief preview only: read the brief as a visitor or as a member,
  // without clicking through sign-up. The member is a pretend account on a
  // pretend trial; the same access rule still decides what comes back.
  S.viewAs = function (kind) {
    if (kind !== 'member') { S.db.session = null; if (S.onChange) S.onChange(); return; }
    let u = S.db.users.filter(function (x) { return x.email === 'member@preview.example'; })[0];
    if (!u) {
      u = { id: 'user-' + (S.db.users.length + 1), email: 'member@preview.example', password: 'preview', display_name: null, created_at: S.iso() };
      S.db.users.push(u);
    }
    S.db.session = u.id;
    if (!S.db.trials[u.id]) startTrial(); else if (S.onChange) S.onChange();
  };
})();
