# Stripe setup runbook — from no account to the first real subscription

> **Read this first — changed 2026-12-14 ([D-036](../../coordination/DECISIONS.md)).**
> The proposed structure is now **three products and five offers**, so a test
> run needs **five test prices**. Nothing here has been run against Stripe, no
> price is approved, and checkout stays off (T-054, T-048).
>
> | offer | Stripe price type | proposed amount (TEST mode only) | function secret |
> |---|---|---|---|
> | Market Lab Pro (`market_monthly`) | recurring, monthly | 7.99 USD | `STRIPE_PRICE_MARKET_MONTHLY` |
> | Fight Lab Pro (`fight_monthly`) | recurring, monthly | 9.99 USD | `STRIPE_PRICE_FIGHT_MONTHLY` |
> | Intelligence Brief (`brief_monthly`) | recurring, monthly | 14.99 USD | `STRIPE_PRICE_BRIEF_MONTHLY` |
> | All Access (`all_access_monthly`) | recurring, monthly | 24.99 USD | `STRIPE_PRICE_ALL_ACCESS_MONTHLY` (or the older `STRIPE_PRICE_ID`) |
> | Single-event brief (`event_brief`) | **one-time**, not recurring | 5.00 USD | `STRIPE_PRICE_EVENT_BRIEF` |
>
> - These amounts are **proposals**. Create them in **test mode** only. A live
>   price is created in the same pull request that copies `proposed_cents` into
>   `amount_cents` in `entitlements.js` (T-109), and not before.
> - **Fight Lab Pro cannot be bought even with its price set.** Nothing
>   paid-only is built for it, so `stripe-checkout` refuses it by name
>   (`not_on_sale`). Create its test price only if you want the webhook to
>   recognise a hand-made test subscription.
> - The single-event brief is **carried over from D-034** and is not in the
>   2026-12-14 proposal. It still works. Keeping or dropping it is the owner's
>   call.
> - The webhook maps each recurring price back to its offer. A price it does
>   not know grants nothing.
> - Set all five the same way as step 5 below, e.g.
>   `supabase secrets set --project-ref <ref> STRIPE_PRICE_BRIEF_MONTHLY=price_...`
> - `build/stripe-test-e2e.js` checks that each price variable that is set
>   looks like a price id, and still refuses any live key.

> **Earlier note, 2026-12-07 (D-034) — superseded by the table above where
> they differ.**
> The checkout function now sells **four** offers, each from its own price
> secret: `STRIPE_PRICE_MARKET_MONTHLY`, `STRIPE_PRICE_FIGHT_MONTHLY`,
> `STRIPE_PRICE_ALL_ACCESS_MONTHLY` (recurring, monthly) and
> `STRIPE_PRICE_EVENT_BRIEF` (**one-time**, not recurring). `STRIPE_PRICE_ID`
> below is still honoured as the all-access price. There is a third function,
> `stripe-portal` (deploy **with** JWT verification on; it is called by a
> signed-in member), and the Stripe customer portal must be switched on in the
> Stripe dashboard for it to open. The webhook must also be subscribed to
> `checkout.session.async_payment_succeeded` and `charge.refunded`. The draft
> migration `product_access.DRAFT.sql` must be applied before any of this is
> deployed: the new webhook calls functions that migration creates. None of
> this has been run against Stripe.

Written 2026-10-21. For **Reed (owner)**. Every step that spends money, sets a
price, sets a secret or turns payments on is **L3** (`coordination/CRITICAL_GATES.md`
items 6 and 7) and is marked **[owner]**. Nothing in this file has been done yet.

**Plain version.** The subscription system is already built and tested. What
it is missing is a Stripe account, a price, and three passwords. This runbook
does those in **test mode first**, proves the whole loop works with fake money
(T-069), and only then does one pull request switch on real payments. That pull
request is the only place payments can be turned on, and everything it changes
is visible in its diff.

## The three locks, and the order they come off

From `CLAUDE.md` §Billing. They hold in this order, and they come off in the
**go-live pull request only** (step 9), never piecemeal:

1. **The checkout function refuses first.** `supabase/functions/stripe-checkout`
   returns `503 checkout_disabled` naming T-054 and T-048 before it reads a
   secret or checks who is asking.
2. **The Subscribe button is `disabled` in the served HTML** of `pricing.html`.
3. **The page reads `entitlements.js::CHECKOUT_BLOCKERS`** and has no opinion
   of its own.

Unset secrets make both functions fail closed. That is **not** a fourth lock:
it disappears the moment step 5 is done, which is why step 5 is safe only
because lock 1 still holds.

## Before you start — what must already be true

| needed | task | who |
|---|---|---|
| `privacy.html` names Plausible | T-054 | owner + lawyer |
| a Terms of Service page exists (period, renewal, cancellation, refunds) | T-048 | owner + lawyer |
| the price, and which periods are sold (monthly only? yearly too? founding rate?) | T-067 | owner |

Steps 1–7 can run **before** T-054/T-048 are done. Step 9 cannot.

---

## 1. Create the Stripe account **[owner]**

1. Sign up at stripe.com with the business email. Fill in the business profile
   (legal name, address, bank account for payouts, tax details).
2. Turn on **Test mode** (the toggle in the dashboard). Steps 2–7 are all in
   test mode. Test mode and live mode have **separate** keys, prices, webhook
   endpoints and signing secrets — nothing created in one exists in the other.

## 2. Create the product and price — test mode **[owner]**

1. *Product catalogue → Add product.* Name: **CFL Pro**. No description that
   promises a feature that is not built (`entitlements.js::NEVER_SOLD`).
2. Add a **recurring** price, **monthly**, in USD, at the T-067 amount.
3. Copy the price id (`price_...`). This becomes `STRIPE_PRICE_ID`.

The checkout function sells **one** price today (`STRIPE_PRICE_ID`). If T-067
decides to sell a yearly plan too, the function needs a small code change to
accept a plan id and map it to a second secret — that goes in the go-live PR,
not in a dashboard setting. `entitlements.js::PLANS` already lists `pro_yearly`
with `stripe_price_secret: null` for exactly this reason.

## 3. Create the webhook endpoint — test mode **[owner]**

*Developers → Webhooks → Add endpoint.*

- **URL:** `https://uftancejftcryfvbggll.supabase.co/functions/v1/stripe-webhook`
- **Events to send** (these are the ones `billing-lifecycle.js::HANDLED` acts on):
  - `checkout.session.completed`
  - `customer.subscription.created`
  - `customer.subscription.updated`
  - `customer.subscription.deleted`
  - `invoice.paid`
  - `invoice.payment_succeeded`
  - `invoice.payment_failed`
- **API version:** either is handled — see §current_period_end below.
- After saving, **reveal the signing secret** (`whsec_...`). This becomes
  `STRIPE_WEBHOOK_SECRET`.

### §current_period_end — handled in code, fails closed

Stripe API version **2025-03-31 ("basil") and later** moved
`current_period_end` from the subscription onto its *items*. Both copies of the
lifecycle rules (`billing-lifecycle.js::periodEndOf` and the webhook's own copy)
read the top-level field first, then the latest end across
`items.data[]`. If neither is present, an `active`, `trialing` or `past_due`
subscription **does not** get open-ended access: it is written as Free with the
reason `status_<status>_no_period_end_fails_closed` in `billing_events`, and
the account page says the membership is not confirmed rather than "Pro".

The T-069 harness reads the endpoint's API version and replays events in the
shape that endpoint will actually receive (items-level on 2025-03-31+).
*Unverified here:* the exact field move is from Stripe's changelog as known to
the author, not from a live account — the harness run in step 7 is what
confirms it against a real endpoint.

### §Rolling the signing secret

Stripe can roll a webhook secret with an overlap, sending one `v1` signature
per live secret. The webhook only checks the **last** `v1` in the header
(`tests/stripe-webhook-offline.test.js` pins this). Until that is changed,
roll the secret **without** an overlap ("expire now") and update the function
secret immediately.

## 4. Keys — test mode **[owner]**

*Developers → API keys.* Copy the **secret key** (`sk_test_...`). This becomes
`STRIPE_SECRET_KEY`. Never paste any of these into chat, a commit, an issue or
a GitHub secret. They live in Supabase only.

## 5. Set the three Supabase **function** secrets — test values **[owner, L3: T-068]**

Supabase dashboard → *Edge Functions → Secrets* (or the CLI):

```
supabase secrets set --project-ref uftancejftcryfvbggll \
  STRIPE_SECRET_KEY=sk_test_... \
  STRIPE_WEBHOOK_SECRET=whsec_... \
  STRIPE_PRICE_ID=price_...
```

`SUPABASE_URL`, `SUPABASE_ANON_KEY` and `SUPABASE_SERVICE_ROLE_KEY` are
provided to functions automatically. `SITE_URL` is optional and defaults to
`https://cannonfightlab.com`.

What changes the moment this is done:

- **Checkout still refuses** (`503 checkout_disabled`) — lock 1 runs before the
  function reads any secret.
- **The webhook starts working**: a correctly signed **test-mode** event is
  processed and written to `profiles`. An unsigned one now gets `400` instead
  of `503 not_configured`. `.github/workflows/verify-billing-refusal.yml`
  already accepts either, so it stays green.

The functions are already deployed. If either is ever redeployed, the webhook
**must** keep JWT verification off — Stripe sends no Supabase JWT, and the
signature check is the authentication:

```
supabase functions deploy stripe-webhook --no-verify-jwt --project-ref uftancejftcryfvbggll
```

## 6. Make a test member

1. Sign up on the site with an address used only for this (e.g. a `+cfl-e2e`
   alias). Confirm the email.
2. During beta every account has `beta_premium = true`, which makes it Pro
   whatever Stripe says, so nothing could be observed. **For this one test
   account only**, in the Supabase SQL editor:

   ```sql
   update public.profiles set beta_premium = false
   where id = (select id from auth.users where email = '<the test address>');
   ```

   A member cannot do this to their own row — the profiles policy pins it — so
   it has to be done as the database owner. Do not run it for anyone else.

## 7. T-069 phase 1 — prove the webhook, on test keys

From a checkout of this repo, on any machine with Node 22:

```
STRIPE_SECRET_KEY=sk_test_... \
STRIPE_WEBHOOK_SECRET=whsec_... \
STRIPE_PRICE_ID=price_... \
CFL_TEST_EMAIL=<test address> CFL_TEST_PASSWORD=<its password> \
node build/stripe-test-e2e.js
```

It refuses (exit 2) unless the key starts with `sk_test_`, and if any live key
is anywhere in its environment. Then it checks the price is a test-mode
recurring price, checks the endpoint from step 3 exists and sends the right
events, notes which payload shape its API version uses, signs in as the test member, asks for a
checkout, and replays signed subscription events against the **deployed**
webhook, reading `v_my_billing` after each:

| step | expected |
|---|---|
| checkout | **BLOCKED** — `checkout_disabled`, T-054/T-048. Correct while the locks hold |
| subscription created, active | Pro, renews at period end |
| updated to `past_due` (one failed card) | **still Pro** to the period end |
| updated, cancel at period end | Pro, flagged as ending |
| deleted, period over | Free |
| the first event delivered again | `duplicate_ignored`, still Free |
| forged signature | `400`, nothing changes |
| stale timestamp | `400`, nothing changes |

Exit 0 means every leg passed. It creates one Stripe **test** customer per run
and touches only the test member's row. Everything the harness does without a
network is already run on every push by `tests/stripe-webhook-offline.test.js`.

## 8. What phase 1 cannot prove

A real checkout session and a delivery signed **by Stripe** rather than by the
harness. The checkout function refuses until lock 1 comes off, so this is
phase 2, inside step 9, **still on test keys**.

## 9. The single go-live pull request **[owner approves and merges, L3: T-066]**

Only once T-054 and T-048 are resolved and recorded in `DECISIONS.md` with the
owner's own words. One pull request, and all of it in the diff:

1. `entitlements.js` — `CHECKOUT_BLOCKERS` emptied, each removal citing its
   resolved task; `PLANS[].amount_cents` set to the T-067 amount in cents.
2. `supabase/functions/stripe-checkout/index.ts` — its `CHECKOUT_BLOCKERS`
   emptied to match (`tests/billing-lifecycle.test.js` fails if the two
   disagree).
3. `pricing.html` — `#proCheckout` no longer `disabled` in the markup; the
   click handler posts to `stripe-checkout` with the member's session and
   follows the returned URL; `checkout_started` is emitted there and nowhere
   else. The Pro column stops saying "Not for sale".
4. The tests that pin "nothing can take money" are changed **in the same PR**,
   deliberately: the checkout-gate tests in `tests/entitlements.test.js` and
   `tests/billing-lifecycle.test.js`, and the null-amount test in
   `tests/pricing-config.test.js`.
5. `.github/workflows/verify-billing-refusal.yml` — the checkout assertions
   change from "503 `checkout_disabled`" to what an enabled function must
   still refuse: no `Authorization` header → `401 unauthenticated`, a bogus
   bearer token → `401`, `GET` → `405`. The webhook assertions tighten to
   unsigned → `400` and forged → `400` (no more `503`). Renaming it to
   "Verify billing gates" is part of the same diff.
6. If yearly is sold: the function change from step 2.

Then, in order:

1. Merge with the **test** secrets from step 5 still set, and redeploy
   `stripe-checkout` (and `stripe-webhook --no-verify-jwt` if it changed).
   For this window the site sells only test mode: Stripe shows a TEST banner
   and only test cards work. Keep it short.
2. **T-069 phase 2:**
   `node build/stripe-test-e2e.js --require-checkout --wait-for-real-checkout`
   — it prints a `cs_test_` checkout URL; pay it with card
   `4242 4242 4242 4242`, any future expiry, any CVC. It passes when Stripe's
   own delivery switches the test member to Pro. Then cancel that test
   subscription in the dashboard.
3. Run *Actions → Verify billing refusal* (now "gates") by hand.
4. **Switch to live [owner]:** in live mode, repeat steps 2–4 (product, price,
   endpoint on the same URL, keys), then set the three secrets again with the
   `sk_live_` / live `whsec_` / live `price_` values. Run the verify workflow
   again.
5. First real purchase by the owner, on the owner's own card; check
   `account.html` shows it; refund it from the dashboard.

## 10. Turning it back off

- **Stop new checkouts:** put a blocker back in both `CHECKOUT_BLOCKERS` lists
  and redeploy `stripe-checkout`. It returns `503` again. Existing subscribers
  keep the access they paid for: the webhook keeps running.
- **Stop everything:** unset `STRIPE_SECRET_KEY` (checkout → `503
  not_configured`). Leave `STRIPE_WEBHOOK_SECRET` set while anyone holds a
  paid period, or cancellations and failed payments stop reaching their
  profiles.

## Not decided here

The price, the periods, a founding rate and what happens to it on lapse
(T-067); whether the beta grant ends when Pro launches; whether a lapsed
member's existing alerts keep emailing; and the T-061 boundary itself, drafted
in [`t061_pro_gates.DRAFT.sql`](t061_pro_gates.DRAFT.sql) and not applied
(D-019: no paywall before there is a way to pay).
