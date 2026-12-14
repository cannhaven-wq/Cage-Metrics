# Free vs Pro — the product boundary

Status: **proposal**, written 2026-09-21, after the research repositioning
([D-011](coordination/DECISIONS.md)). Nothing here is built, priced or
charged for. Pricing and payments are **L3** ([`coordination/CRITICAL_GATES.md`](coordination/CRITICAL_GATES.md)
item 7); this document exists so the next sprint starts from a written boundary
instead of inventing one under deadline.

## The principle

Pro sells **depth, history, monitoring, convenience and personalisation**.
Pro does not sell facts.

If a number answers *"what is the market saying about this fight right now"*,
it is free. If it answers *"show me every book, every hour, and tell me when it
changes"*, that is Pro. A reader who never pays should still leave with a true
and useful picture of the card — that is the product, not the teaser.

Pro explicitly does **not** sell an opinion about who wins or what to bet. CFL
does not publish one, at any price.

## Free

| surface | what a free reader gets |
|---|---|
| Card Lab | the current card, every fight, in card order |
| Market Lab | the board — every fight, every tracked sportsbook's current price |
| Fight Lab | one matchup in full: market, per-book table, matchup comparison |
| market consensus | the vig-free market probability, the book count, the age of the quote |
| movement | the headline move since the first broad CFL capture, with its matched-book count and its method ([D-012](coordination/DECISIONS.md)) |
| best observed price | the best American price CFL captured, the book that posted it, its age |
| book disagreement | the current spread between books, in points, with its definition |
| matchup comparison | the basic stat comparison between the two corners |
| fighter pages | all ~4,500 of them |
| event pages | all ~800 of them |
| Factor Lab | every finding, every sample size, every verdict |
| Proof Center + methodology | in full, including the failures |
| the Model Archive | the retired forecast's whole record, wins and losses, free forever — it is evidence, not a feature |
| Cannon Card Brief | signup and delivery |

## Pro

| surface | what paying adds |
|---|---|
| book-by-book table | every sportsbook's current price side by side, not just the best and the spread |
| movement history | the full line chart, every capture, not just baseline → now |
| historical lookback | past cards' market history beyond the current window |
| watchlists | fights and fighters a reader chooses to follow |
| price-target alerts | "tell me if anyone posts +150 on this fighter" |
| movement alerts | "tell me if this market moves 3+ points" |
| since your last visit | what changed on this card since the reader was last here |
| advanced matchup analytics | the deeper per-fight breakdowns |
| prop research | when and if the prop surface is rebuilt for it |
| fight-week monitoring | the personalised version of the Brief |

## Explicitly NOT included, at any tier

- Picks, plays, best bets, leans, locks, or a recommended side — the model
  came off the public product in September 2026 and does not return at a price.
- A CFL win probability presented as something to bet into.
- An edge percentage, an expected-value figure, or a staking suggestion.
- Any claim that CFL beats the market or that a reader will profit.
- Affiliate placement dressed as a recommendation. Best-price ordering is the
  American number and nothing else, on every tier, forever.

## How it is enforced (2026-09-21)

`public.current_user_is_pro()` in Postgres, and nothing else. `entitlements.js`
mirrors this document as `SURFACES` so the two cannot drift, and
`tests/entitlements.test.js` checks they agree — but that file is
**presentation only**: it decides what to draw, never what may be sent.

Every surface is currently `enforced: false`. The machinery exists; nothing is
gated. Applying the boundary is a later step, and when a row flips the
server-side gate must already exist.

**Checkout is blocked in code.** `CHECKOUT_BLOCKERS` names T-054 and T-048;
`checkoutMayBeEnabled()` is false while either stands. Auth, pricing pages and
Stripe wiring may all be built and tested meanwhile — only taking real money is
blocked.

### Drafted, not applied (2026-10-21)

The per-surface gates are written out in
[`research/commercial/t061_pro_gates.DRAFT.sql`](research/commercial/t061_pro_gates.DRAFT.sql)
and run against a throwaway Postgres by `tests/test_t061_pro_gates_sql.py`.
`entitlements.js::PRO_GATES_DRAFT` points each Pro surface at its gate, and
`tests/subscription-boundary.test.js` keeps the two in step. The file refuses to
run unless the session sets `cfl.t061_apply = 'yes'`, and applying it is T-061
(L3). Every gate calls `current_user_is_pro()`.

Three things the draft surfaced that the owner settles at T-061, not this file:

- **The movement chart is drawn for everybody today.** Card Lab and Fight Lab
  read `v_fight_chart_series` / `v_fight_chart_books`. This document puts the
  full series in Pro, so applying the gate removes the chart for free readers
  unless the boundary moves.
- **"Book-by-book table" means two things.** The Pro table above sells "every
  sportsbook's current price side by side"; `entitlements.js` sells
  `book_by_book_history`, each book's *history*, and Fight Lab shows every
  book's current price for free today. The draft follows the code: the current
  per-book table stays free and only the per-book history is gated.
- **Alerts are metered, not walled, in the written SQL spec** (3 for Free, 50
  for Pro, `alerts_migration.sql` §0), while the table above lists alerts as
  Pro. The draft follows the SQL spec.

## What the architecture already supports

- `profiles.tier` and `profiles.beta_premium` exist; `cflAuth.getTier()` /
  `getPaidTier()` already distinguish a beta grant from a paid one.
- Tier checks in the frontend are **presentation only**. Real enforcement is
  Postgres RLS — see the data-layer notes in `CLAUDE.md`. Any Pro surface must
  be gated in the database, not in JavaScript.
- The first piece of that gating landed 2026-09-21: `v_fight_market_quotes`
  (the full per-book tick history, i.e. the Pro asset) is **not** granted to
  `anon` or `authenticated`. The aggregate views above it are owner-rights
  views and keep reading it, so the free surfaces are unaffected.

## Instrumentation

Which of these boundaries anyone actually crosses is measured by the events in
[`ANALYTICS_SCHEMA.md`](ANALYTICS_SCHEMA.md) — specified, not yet emitting.
`pro_cta_clicked`, `checkout_started` and `checkout_completed` are declared
there as future hooks precisely so this document and that one cannot drift.

## What is NOT decided here

Price, billing period, trial length, whether beta grantees are grandfathered,
and whether Pro launches at all. All L3.

## Proposed products, 2026-12-14 (D-036) — proposed, not approved, nothing on sale

Added as a dated section. Everything above is left as written.

The owner proposed three paid products in place of one "Pro": **Market Lab
Pro**, **Fight Lab Pro** and the **Intelligence Brief**, with an All Access
bundle and a 14-day trial. The prices and what each one includes are
*"proposed, not approved for live publication"*. The surface table above is
unchanged: no row moved from free to paid, and nothing is enforced.

What each product would hold, checked against the code
(`entitlements.js::PRODUCTS` is the list the pages read):

| product | built and working today | built but not switched on | not built |
|---|---|---|---|
| Market Lab Pro | line-movement history older than 14 days; each sportsbook's past prices — both open to everyone today | the 14-day gate; market alerts by email; past-card market history in one place | "since your last visit"; further sportsbook comparisons |
| Fight Lab Pro | nothing | nothing | every paid-only capability. Fight Lab is entirely free today |
| Intelligence Brief | the brief for a card that has one, sourced line by line | a weekly schedule; talking points and storylines | downloads; original studies beyond the Factor Lab |

Rules this adds:

- A page prints as a feature only what is built and working. The rest is
  listed as "Not available yet", with the reason.
- A product with nothing built in it is not on sale: no buy button, the
  preview included.
- Watchlists and alerts stay free and ungated. Watchlists are shown as "free
  for everyone today"; the proposal places them in Market Lab Pro, and moving
  them there is a decision nobody has made.
- The free email is described as "sign-up is open, first issue not sent", not
  as a weekly newsletter.

Still not decided: every price, whether the single-event brief stays, whether
anything free today becomes paid, and whether Pro launches at all. All L3.
