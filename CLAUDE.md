# CLAUDE.md

> Every feature, every explanation, and every task must be understandable by a UFC bettor with no stats background. Plain verdict first, plain reason second, math only in a collapsed block if at all. No edge percentages and no unsupported market claims anywhere in the user interface. If Reed can't explain it to a friend in one sentence, it does not ship.

> **CLV, amended 2026-09-16 (Q-14).** This line used to read "no closing line value ... anywhere in the user interface". That absolute prohibition is lifted, and replaced by a narrower rule that is harder to misuse:
>
> **No CLV figure may appear on a user-facing surface unless it was produced under the currently frozen CLV measurement protocol and every publication threshold in that protocol is satisfied.**
>
> The protocol is [`research/clv/CLV_MEASUREMENT_PROTOCOL.md`](research/clv/CLV_MEASUREMENT_PROTOCOL.md), frozen 2026-09-16, and `tests/test_clv_protocol.py` enforces the gate. The prohibition on vague **edge percentages** and unsupported market claims above is untouched — this authorises **one** narrowly defined, auditable metric, not sportsbook-style marketing.
>
> **Frozen is not publishable.** As of the freeze the gate is still shut: the sample floor is 100 scored observations across 20 distinct events, and it stands at 0. Freezing settled *how* the number is measured; it did not create a number worth showing.

> Before writing any code, state the task in plain English: what changes, why it matters, and what the user sees differently. Reed approves the plain version first. No task starts from jargon.

> **POSITIONING, amended 2026-09-21 ([D-011](coordination/DECISIONS.md)).**
> Cannon Fight Lab is a **UFC research and market-intelligence tool**, not a
> picks product. The forecasting engine was removed from every forward-facing
> surface after testing failed to show its disagreement with the market was
> worth acting on.
>
> **Nothing on a public page may show a CFL win probability, a pick, a
> confidence tier, a predicted winner, or a difference between CFL's number and
> the market's.** `tests/no-model-on-public-surfaces.test.js` enforces it and
> names the exempt archive pages. The prohibition on edge percentages and
> unsupported market claims in the first rule above is untouched and now
> stronger.
>
> **The engine is not retired.** It runs on the same schedule, writes the same
> immutable pre-fight record, and is graded in the open on the Proof Center. It
> returns to the product only on prospective evidence, and the evidence is
> published before the number is. Do not delete model infrastructure to "tidy
> up" — see D-011 for what is explicitly not decided.
>
> **Third-party data is an input, never the product.** UFCStats and The Odds API
> feed CFL's research; what CFL sells is the capture schedule, the provenance,
> the vig-free consensus, the movement history, the matchup comparisons and the
> factor testing. Architect so a raw source can be swapped.
>
> **Best price means the best price in the data.** `market.js` orders it by the
> American number and by nothing else. If affiliate money ever enters this
> product, it does not enter there.

> **SHIPPING, owner rule 2026-10-16.** When Reed asks for a fix or change to the
> website, it goes live in the same turn: make it, run the tests, open the pull
> request, merge it once the checks pass, and confirm the Pages deploy. Do not
> stop at "PR open, want me to merge?" — Reed does not want a two-step. This
> covers site code and copy. It does **not** cover the L3 list in
> `coordination/CRITICAL_GATES.md` (database migrations on append-only or
> security tables, payments, published claims, spending money): those still
> stop and ask.

Wording reference: [`COPY_STYLE.md`](COPY_STYLE.md) governs every user-facing string.

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Start here: `coordination/`

**Read [`coordination/STATE.md`](coordination/STATE.md) at the start of every session.** It is one screen and it says where the project actually is.

The repo is the communication layer between Claude (build) and ChatGPT (spec and review). Claude ships work and writes a handoff; ChatGPT reviews it and writes the next specification; Reed is pulled in only at an L3 gate.

| file | read it when |
|---|---|
| [`coordination/STATE.md`](coordination/STATE.md) | always, first |
| [`coordination/HANDOFF.md`](coordination/HANDOFF.md) | picking up work — the top entry names the next action |
| [`coordination/TASK_QUEUE.md`](coordination/TASK_QUEUE.md) | choosing what to do next |
| [`coordination/CRITICAL_GATES.md`](coordination/CRITICAL_GATES.md) | before anything that might need Reed |
| [`coordination/DECISIONS.md`](coordination/DECISIONS.md) | when a decision feels already-settled — it probably is |

**Default: proceed.** If a change is revertible, testable and already inside a written specification, do not ask. `CRITICAL_GATES.md` defines the L0–L3 ladder and the closed list of things that stop and wait — and defines "reversible" precisely, because append-only tables and published claims are not undone by `git revert`.

Finishing a piece of work means updating `STATE.md` and `HANDOFF.md` in the same commit. `tests/test_coordination.py` checks the structure; an L3 task cannot reach `done` without a decision recorded against its id.

## Product / naming

- **Product name is Cannon Fight Lab (CFL).** Never refer to it as "Cage Metrics" in user-facing copy. The repo on GitHub is still named `Cage-Metrics` for historical reasons — **do not rename the repo**.
- Wordmark: "Cannon Fight Lab" full / "CFL" short. Domain: `cannonfightlab.com`.
- Owner: Reed Cannon. GitHub: `cannhaven-wq`. Remote: `https://github.com/cannhaven-wq/Cage-Metrics.git`.
- **Copy voice is governed by [`COPY_STYLE.md`](COPY_STYLE.md).** Every user-facing string — page copy, buttons, model explanations, red flags, generated text like `prop_cards.why_text` — follows it. Anti-tout, plain English (no stats jargon), losses at equal prominence to wins, CLV as the north star. Read it before writing UI copy; the shipped reference implementations are `track-record.html` and `fight-insights.js`.

## Related repos (live on GitHub under `cannhaven-wq`, not in this folder)

- **Cage-Metrics** — this repo. The website. Plain HTML/CSS/JS, hosted on GitHub Pages.
- **cage-metrics-scrapper** — Python fighter scraper, runs on Railway.
- **cage-metrics-odds-scrapper** — Python odds scraper, runs on Railway (`odds_scraper.py`). **The main writer to `fight_odds`**, plus the Polymarket capture under `polymarket/` and the v1–v6 model training that reads it. Added to this list 2026-09-16: it had been missing, and it is the repo that writes most to `fight_odds` — see [`research/clv/FIGHT_ODDS_WRITER_INVENTORY.md`](research/clv/FIGHT_ODDS_WRITER_INVENTORY.md). Its `backfill_odds.py` is **retired**; `fight_odds` is append-only and that script deleted rows.
- **cage-metrics-event-scrapper** — Python event scraper, in-progress on Railway.
- **cfl-snapshotter** — Node predictions snapshotter, a Railway **cron** service on `0 18 * * 5`. Shares verdict logic with the frontend via `edges.js` (loaded with `<script>` in browser, `require('./edges')` in Node). **It must exit explicitly**: a Railway cron run that does not finish causes every later run to be skipped, and `supabase-js` keeps sockets and an auth-refresh timer alive, so the process hangs unless `persistSession`/`autoRefreshToken` are off and `process.exit` is called. `test/exit-contract.test.js` in that repo asserts it. It needs **Node 22+** (`@supabase/supabase-js` builds a RealtimeClient inside `createClient()` and that wants a native WebSocket), and the dependency is pinned to `~2.117.2` — a floating `^` minor is how it broke with no repo change. **The Friday-only cron usually does not reach a card on another weekday, and the gap is now a decision rather than a defect** — [D-021](coordination/DECISIONS.md), 2026-10-05, corrected 2026-10-13 (it is *usually*, not *never*: the script takes the next upcoming card on any weekday, so a Friday wake reaches a Sunday card when nothing sits in between): `predictions` has no public consumer, the measured cost is 3 cards in 128 since 2024-01-01 (125 were Saturdays), and the watchdog was narrowed to report `out_of_schedule` instead of alarming. **T-077** stays open at `proposed`, deferred not refused: if anything starts reading `predictions`, the fix is a daily cron plus a gate on the card calendar, the way `odds.yml` already works. Also still true and still unowned: `closing_odds_american` is NULL in all 72 rows of all six batches ever written.

## Build / run / deploy

The site itself is plain static HTML/CSS/JS — no bundler, no test suite. There is one Node build step (prerender) that runs in CI on a schedule; you don't need it locally.

- **Local preview**: open `index.html` directly, or `python -m http.server` from the repo root.
- **Deploy**: pushing to `main` deploys to GitHub Pages automatically. `.nojekyll` is present so Pages serves files as-is. `CNAME` pins the custom domain.
- **Prerender**: `cd build && npm install && npm run prerender` regenerates the static stubs (see "Prerendered stubs" below). You almost never need to run this locally — the GitHub Action handles it on a 6-hour cron.
- No lint, no test suite. Don't add either without asking.

## The pre-fight record (hard rule)

**No fight goes off without our prediction already on record.** Before every card, every fight on it gets exactly one immutable row in `pre_fight_snapshots` freezing what CFL was publicly showing at that moment: the engine's pick and calibrated probability, which engine version produced it, the market price we could see, any flagged value edge, the Prop Board projections for both corners, and the legacy v1–v6 model cards.

- Owned by [`cfl_engine/snapshot_predictions.py`](cfl_engine/snapshot_predictions.py), scheduled by [`.github/workflows/snapshot.yml`](.github/workflows/snapshot.yml) (23:00 UTC the night before + 10:30 UTC day-of). Schema in [`pre_fight_snapshots_migration.sql`](pre_fight_snapshots_migration.sql).
- **Append-only, enforced by database triggers that reject UPDATE and DELETE for every role including `service_role`.** Do not add a "fix up the snapshot" path. A record that can be revised after the bell is not evidence, and that is the only thing this table is for.
- The script **collects, it never computes.** It reads what we already published. Re-running the model at snapshot time could disagree with what the site actually showed, which defeats the purpose.
- Re-runs are always safe: fights already on record are skipped, never overwritten. Earliest snapshot wins; the second daily pass only adds late-booked fights.
- It refuses to snapshot a settled card, so a snapshot can never be backfilled after a result is known.

**A dead man's handle watches both writers.** `build/check-pre-fight-coverage.js`, scheduled by [`.github/workflows/dead-man.yml`](.github/workflows/dead-man.yml) three times a day, asks whether `pre_fight_snapshots` AND `predictions` actually hold a row per fight for every card inside ten days. A card past a writer's deadline with an empty record **opens a labelled GitHub issue and reddens the build**. Both writers had failed in silence before this existed: `predictions` ran zero times for two months, and `pre_fight_snapshots` lost **UFC Fight Night: Rosas Jr. vs. Barcelos (2026-09-26), 13 fights, 0 rows, permanently**, because the guard caught `Exception` and needed `SystemExit`. Four rules worth knowing before editing it:

- **Deadlines are absolute instants derived from the card date**, never "did the cron fire". GitHub does not deliver schedules when they ask.
- **`partial` is not an alarm.** 14 of 15 is a healthy card — a bout with no usable history produces no verdict. Under **half** the card is a different shape (a run that died part-way) and does breach. An alarm that fires on every card gets filtered to a folder.
- **`monitoredWeekdays` is a monitoring POLICY, not a fact about any cron.** Each writer declares the weekdays it is held to; a card outside them reports `out_of_schedule` — printed, carried in the JSON, given its own heading in the step summary, never a breach. `predictions` is monitored on Saturdays only. **Do not re-describe this as "the cron cannot reach it"** — an earlier revision did, and it was false: `cfl-snapshotter` selects the next upcoming card on *any* weekday, so a Friday wake does reach a Sunday card when nothing sits in between (UFC Freedom 250, 2026-06-14, would have been). The policy therefore exempts cards that might genuinely have been missed, which is acceptable **only** because `predictions` has no public consumer. **`pre_fight_snapshots` declares NO weekday policy and must never be given one** — the forecast lock covers every card on every weekday, because `snapshot.yml` is daily and a card that goes off dark cannot be filled in afterwards. `tests/dead-man.test.js` asserts both the `null` field and that an empty record breaches on all seven weekdays. See [D-021](coordination/DECISIONS.md).
- **"I could not look" is a failure.** Missing key, failed query, zero visible cards, a read at PostgREST's 1000-row page cap — all exit non-zero. This is the opposite of `build/send-alerts.js`, deliberately: the two things a dead man's handle must tell apart are "nothing is wrong" and "I never looked".
- **It cannot catch its own silence.** If GitHub throttles or disables the schedule, nothing shouts. It reports its own run gaps so a run that lands names the hole; a real fix needs an observer outside GitHub (**T-076**). Do not let a comment claim otherwise.

Why it can't just be the tables we already have: `model_picks` is insert-only but carries no price and no props; `prop_projections` is **full-table replaced** on every refresh, so it holds only the next card; `v_fight_odds_consensus` is overwritten as the line moves. The snapshot is the only place all three are frozen together ahead of the bell.

**Model forecasts under PRED-001 go to `win_model_locks`** (applied 2026-10-13, [D-024](coordination/DECISIONS.md)), not to `pre_fight_snapshots`. Append-only for every role, private to both browser roles, lock time = `clock_timestamp()`, deadline = the card's earliest start (a date-only start counts from 00:00 UTC), one row per fight per experiment, `p_a` NULL = an abstention lock. The rules a look must follow are in [`research/protocol/`](research/protocol/PREDICTION_RESEARCH_PROTOCOL.md); do not score a model any other way.

**Supabase MCP gotcha:** a statement that raises a NOTICE (e.g. `drop trigger if exists` on a trigger that does not exist) makes `execute_sql` / `apply_migration` hang until the 60 s tool timeout, with nothing applied and nothing left running. Leave such statements out when applying through the tool, or use `psql`.

Grade it through `v_pre_fight_graded`, which joins snapshots to results — it can only ever contain picks that were on record before the fight.

Not to be confused with the legacy `predictions` table, written by `cfl-snapshotter` on Railway. **Corrected 2026-10-05:** this line used to call it retired with its "cron dead since 2026-05-29". It was never retired — the cron had simply **never been set**, so the service built cleanly and ran zero times. It is live again on `0 18 * * 5` and writing.

## Architecture

### Page model

Every page is its own standalone HTML file at the repo root. Shared chrome (nav, footer) is rendered by JS into `<nav class="cfl-nav">` and `<footer class="cfl-footer">` placeholders.

**Product surfaces**: `index.html` (**Card Lab**), `market.html` (**Market Lab**), `fight.html` (**Fight Lab**), `stats.html` (**Factor Lab**), `props.html`, `parlay.html`, `cardio.html`, `event.html`, `fighter.html`, `mybook.html`. **Retired from the public site 2026-10-16 (owner, T-103):** the Fighters directory (`fighters.html`) and Head-to-Head (`h2h.html`) — their data is back-end only; both files are now noindex redirect stubs to `/`. `h2h.html?a=<id>&b=<id>` (the old link format, and the largest real entry point per T-055) instead looks up that bout and goes to `fight.html?id=` — next upcoming booking, else the latest, never a dead booking — falling back to `/`. It renders no comparison; `tests/h2h-redirect.test.js` pins that.
**Archive** (documents the retired forecast; each carries `.cfl-archive-note`): `track-record.html`, `proof.html`, `predictor.html`, `edges.html`, `methodology.html`.
**Explainers**: `about.html`.
**Account / legal / misc**: `pricing.html`, `account.html`, `login.html`, `signup.html`, `reset.html`, `contact.html`, `disclaimer.html`, `privacy.html`, `unsubscribe.html`.
**Account-gated**: `mybook.html` (My Book), `watchlist.html` (**My Watchlist** — starred fights, alert list and alert-email preferences; `cflAuth.requireAuth`). Both are `noindex`.
**Internal**: `lab.html` — an unlinked backtest sandbox that says so at the top; its numbers include training data by construction. Don't cite it anywhere user-facing.
**Redirect stubs** (kept so old links, shares and bookmarks don't 404; `noindex`, meta-refresh): `card-lab.html` → `/`, `picks.html` → `card-lab.html`. Both are ~23 lines and carry no nav. `picks.html` currently redirects through `card-lab.html` rather than straight to `/` — a two-hop chain worth collapsing.

- **`index.html` — Card Lab** is the primary product surface. The hero is the current card ("*[Event]* — the whole market, one screen", D-011). The full card lives in the `#next` section, which is what the nav's "Card Lab" pill points at (`index.html#next`). Each fight is a compact preview (both names, flag wash, each corner's best price + book + market %) that **expands in place** on click (T-098): tale of the tape, both corners' best price / market chance / fair price / range across books, movement from the first broad capture across the same books (`matchedNowProb`) and over 24 h, the per-sportsbook table with each book's earliest captured price, and the `market-chart.js` line — then a collapsed **Additional Analytics** `<details>` holding the neutral matchup notes from `fight-insights.js::buildMatchupNotes`, career rates and the late-round score. Several fights can be open at once and the open set (`_open`) survives sort, search, reverse and view changes; nothing on the card navigates away on that click. `tests/card-lab-expand.test.js` pins it. Sorts are card order / biggest move / books disagree. **There is no pick, no confidence tier and no CFL-vs-market difference on this page**, and `tests/no-model-on-public-surfaces.test.js` keeps it that way. Card Lab used to be its own page; it was merged into the homepage so there is one card page rather than two, and `card-lab.html` is now only a redirect stub. **If you are looking for the card rendering, it is in `index.html`.**
  - Nothing on the card is gated in the frontend. During beta every account holder gets premium (`profiles.beta_premium`) and logged-out visitors see a "Free during beta" banner instead.
- **`market.html` — Market Lab** is the whole card as a board: consensus, best price each side, movement since first capture and over 24 h, book spread, capture age, with a per-fight book breakdown that expands on demand and a "what changed in the last 24 hours" list. Takes `?event=<id>`; defaults to the live or next card.
- **`fight.html` — Fight Lab** is one matchup, `?id=<fight_id>`: both corners' consensus and best price, the two movement horizons, the book spread, the per-sportsbook table, then the measured matchup differences and a full career-stat comparison. It rewrites its own `<title>` and share description from the fighters' names, because it is entered from search far more often than from the site.
- **`props.html`** ("Prop Board") — projected significant strikes and takedowns per fighter for the next card, read from `v_prop_projections_current`. Note `prop_projections` is **full-table replaced** on every refresh, so it only ever holds the next card; nothing historical survives there (see the pre-fight record section — this is one of the reasons snapshots exist).
- **`mybook.html`** ("My Book") — the only genuinely account-gated page (`cflAuth.requireAuth`). Reads and writes `user_bets` / `user_bankrolls`; schema in `bet_tracking_migration.sql`.
- **`parlay.html`** (Parlay **Calculator**) and **`cardio.html`** (Cardio Scores) are both in the nav. Parlay pre-fills the best number from `v_fight_odds_latest_by_book` on each leg and shows the combined payout beside the combined chance; it shows no model number and sizes no stake. It used to query `fight_odds`/`odds_books` directly and returned zero rows for every visitor — **those two tables are `private_lockdown_admin_only` for `anon` AND `authenticated`, so the browser can only reach odds through a definer view.** Cardio reads `v_fighter_consistency` and `v_fighter_cardio_curve`.
- **`edges.html`**, **`methodology.html`**, **`predictor.html`** are the open-methodology pages and are now **archive**: they document the retired forecast and each carries the `.cfl-archive-note` banner. They keep their dated audit narratives — when a measurement changes, add a dated correction rather than silently rewriting the history (see `edges.html`'s "Updated August 2026" note). **Do not delete a failed result from these pages.**
- **`track-record.html`** ("Model Archive" in the nav) computes accuracy / calibration / ROI / fav-dog splits live from `model_predictions`, gating each model to its own `model_versions.test_start_date` out-of-sample window. **Never widen a model's window past its `test_start_date`** — that re-leaks training data (same rule as predictor.html's shared 2025+ window).

### Script load order (load-bearing)

Every page that has a nav must load **both** of these in order, before calling `cfl.renderNav()`:

```html
<script src="https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.106.1/dist/umd/supabase.min.js" integrity="sha384-9dsYHX1/12VQI+gHRtPXSM3YFsgJ+iIPjTy4WCtY7XbKG/q7MTdZxZhMd4cL9Gif" crossorigin="anonymous"></script>
<script src="_shared.js"></script>
<script src="_auth.js"></script>
```

The Supabase CDN URL is **version-pinned + SRI-hashed** (sha384). This blocks supply-chain tampering — if the CDN ever serves a different file at that path, the browser refuses to execute it. When you bump the version, regenerate the hash with:

```powershell
$tmp=[IO.Path]::GetTempFileName(); Invoke-WebRequest -Uri 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@<NEW>/dist/umd/supabase.min.js' -OutFile $tmp -UseBasicParsing; "sha384-" + [Convert]::ToBase64String([Security.Cryptography.SHA384]::Create().ComputeHash([IO.File]::ReadAllBytes($tmp))); Remove-Item $tmp
```

…then grep+replace the URL and `integrity=` across every HTML file in the repo (they must all stay in sync, or hash mismatches will break specific pages silently).

- `_shared.js` creates `window.cflSupabase` and the `window.cfl` helper namespace (incl. `cfl.renderNav`, `cfl.renderFooter`, `cfl.fetchAll` for >1000-row queries).
- `_auth.js` creates `window.cflAuth` and is what populates the auth slot inside the nav. **If `_auth.js` is missing, the nav renders but never reflects logged-in state** — this is the most common nav bug.

### Supabase client config (do not change)

In `_shared.js`, the client is constructed with an explicit `auth.lock` set to a no-op passthrough:

```js
lock: async (name, acquireTimeout, fn) => fn()
```

This is a workaround for a Supabase auth-lock hang bug (see `supabase/auth-js#762`) where, after sign-in, all subsequent DB queries hang on a pending Promise. **Never remove this.** If you replace the Supabase client, you must preserve the no-op lock.

### Auth model

- All auth UI flows through `window.cflAuth` (see `_auth.js`). Bootstraps the session on load and exposes `getUser`, `getProfile`, `getTier`, `isPremium`, `signIn`, `signOut`, `signUp`, `resetPassword`, `updateProfile`, `requireAuth`, `joinWaitlist`, `onAuthChange`, `ready`.
- During beta, `profiles.beta_premium = true` for every account holder. `getTier()` returns `'premium'` when either `tier='premium'` OR `beta_premium=true`. `getPaidTier()` returns the underlying paid tier only. See `beta_premium_migration.sql`.
- The frontend tier check is **presentation only** — real enforcement is in Postgres RLS. Don't gate sensitive data on `auth.isPremium()` alone.

### Entitlements (`entitlements_migration.sql`, 2026-09-21)

**`public.current_user_is_pro()` is the only thing that may gate a Pro
surface.** It is `SECURITY DEFINER` with a pinned `search_path`, safe in RLS
policies and definer views. `current_user_entitlement()` returns `free | pro`
and is the single source of truth. `v_my_entitlement` lets the browser read its
**own** standing, one row, for rendering only. `entitlements.js` holds the
Free/Pro boundary and is **presentation only** — it decides what to draw, never
what may be sent.

- **Both layers honour `tier_expires_at`.** Neither did before: a lapsed
  subscription read as premium indefinitely, because `getTier()` looked at
  `tier` alone. That costs nothing until the first renewal failure.
- **P0 fixed the same day.** The `profiles` UPDATE policy pinned `tier`,
  `tier_expires_at` and `stripe_customer_id` — and **not `is_admin` or
  `beta_premium`**. `current_user_is_admin()` reads `is_admin`, and that
  function *is* the SELECT policy on `fight_odds`/`odds_books` while
  `email_subscribers` checks it directly. Any signed-in user could
  `update profiles set is_admin = true where id = auth.uid()` and read every
  subscriber's address. `_auth.js` stripped those fields client-side and its
  comment said "RLS will reject anyway"; **it did not**, and the publishable key
  is public by design, so the REST endpoint never needed our JavaScript.
- **A `WITH CHECK` protects exactly the columns it names.** Every column added
  to `profiles` is unprotected until someone adds it to that list.
  `tests/entitlements.test.js` fails when a security-bearing column is missing
  from the policy — so prefer pinning by exception and check the test when you
  add a column.
- **Nothing is gated yet, deliberately.** Applying the Free/Pro boundary is a
  later step. When a gate lands it belongs in a view or policy calling
  `current_user_is_pro()`, never in an `if (cflAuth.isPro())` around a fetch.
- **Checkout is blocked in code, not in a note.**
  `entitlements.js::CHECKOUT_BLOCKERS` lists T-054 (privacy must name Plausible)
  and T-048 (no Terms page); `checkoutMayBeEnabled()` returns false while either
  stands, and a test fails if a checkout entry point ships anyway. Turning
  checkout on requires deleting a named legal blocker — a deliberate act with a
  reviewer attached.

### Billing (`billing_migration.sql`, `billing-lifecycle.js`, 2026-09-21)

**The subscription is built end to end and cannot take a penny.** Nothing here
is a placeholder: the lifecycle is driven by 39 tests and was verified against
the real database. What is missing is a Stripe account, a price and three
secrets — and **turning it on is L3, owner only** (T-066).

**Three locks, in the order of what actually holds:**

1. **`supabase/functions/stripe-checkout` returns 503 `checkout_disabled` with
   the blockers named, before it authenticates the caller and before it reads
   any config.** The browser is not a security boundary; this is the real one.
2. **`pricing.html` ships the Subscribe button `disabled` in the served HTML**,
   not disabled by JS afterwards. JS can fail to load.
3. **The page reads that from `entitlements.js::CHECKOUT_BLOCKERS`** and holds no
   opinion of its own. Do not hardcode an enabled button on a page.

`STRIPE_SECRET_KEY` / `STRIPE_WEBHOOK_SECRET` / `STRIPE_PRICE_ID` are unset and
both functions **fail closed**. That is not a fourth lock — it vanishes the
moment a key is added for testing.

**Verified against the deployed functions, not just asserted.**
`.github/workflows/verify-billing-refusal.yml` (manual, `contents: read`, no
secret) posts to both live endpoints and fails on anything but a refusal,
including a forged webhook signature returning 200. The agent environment's
network policy blocks the Supabase host, so it runs in CI or not at all. **When
checkout is deliberately turned on, that workflow's checkout assertions are part
of the same pull request** — so turning payments on is a visible diff.

**`billing-lifecycle.js` is the single source of truth for what a Stripe event
means**, and it is a pure function: no network, no database, no Stripe SDK.
Edit it, not the webhook.

- **`past_due` keeps access to the end of the period.** One failed card payment
  must not cut a paying member off while Stripe is still retrying.
- **`canceled` keeps access to the end of the period, then stops.**
- **`unpaid` / `incomplete` / `incomplete_expired` / `paused` end access now.**
- **An unrecognised status ends access.** "Probably fine" is how a lapsed member
  keeps a subscription forever.
- **`checkout.session.completed` never grants entitlement** — it only links
  `stripe_customer_id`. Entitlement comes from subscription events alone, so a
  completed checkout whose subscription never activates lets nobody in.
  Invoices are recorded and change nothing.

**The webhook (`supabase/functions/stripe-webhook`).**

- **`verify_jwt` MUST be false** — Stripe sends no Supabase JWT — which makes
  **the signature check the authentication**. It runs before anything else, and
  the function refuses outright when the secret is missing.
- **Status codes are flow control, not sentiment.** Bad signature → **400**. A
  genuine write failure → **500**, so Stripe retries. Understood but not
  appliable → **200**, with the reason in `billing_events`. A non-2xx makes
  Stripe retry with backoff for days: right for *"I am broken"*, wrong for *"I
  do not know this member yet"*.
- **Idempotency is a UNIQUE constraint on `stripe_event_id`, and the insert runs
  first.** Stripe delivers at least once, and two concurrent deliveries of one
  event both pass a `SELECT`-then-`INSERT` check. `23505` → 200
  `duplicate_ignored`.
- **The lifecycle rules are duplicated inside the function** because an edge
  function cannot import from the repo root at deploy time.
  `tests/billing-lifecycle.test.js` asserts the two copies agree — **change both
  or the test fails, which is the point.**

**`billing_events` is `service_role` only** — no grant to `anon` or
`authenticated`, either direction. It is the audit trail.

**`v_my_billing`** gives the browser its own billing state, one row, and
deliberately omits every Stripe id. `account.html` reads it and phrases it
through `billing-lifecycle.js::describe`, so the account page and the entitlement
cannot disagree. **Do not derive the tier from `profiles.tier` alone** — during
beta `tier` is `'free'` for every account holder and `beta_premium` is what makes
them premium, so a page reading only `tier` tells members they are Free while the
rest of the site treats them as Pro. That bug was live on `account.html`.

**`profiles` grew three columns** (`subscription_status`,
`stripe_subscription_id`, `cancel_at_period_end`) and **all three are pinned in
the UPDATE policy** alongside the five that were already there. See the
`WITH CHECK` note in the Entitlements section: a policy protects exactly the
columns it names.

### Products, trial and single-event briefs (D-034, 2026-12-07 — built, NOT live)

**Two products, four offers, one trial. None of it can be bought, and the
database half is an unapplied draft.** Read [D-034](coordination/DECISIONS.md)
before touching any of it.

> **Amended 2026-12-14 ([D-036](coordination/DECISIONS.md)): three products,
> five offers, still proposed and still not for sale.** Where the bullets
> below say two products, read three: `market` (Market Lab Pro), `fight`
> (Fight Lab Pro) and `brief` (Intelligence Brief). Offers: `market_monthly`,
> `fight_monthly`, `brief_monthly`, `all_access_monthly` (all three), and
> `event_brief` (carried over from D-034; the owner has not said keep or
> drop). **Reading a brief belongs to `brief`, not `fight`.** "Pro" in the
> database draft means all three.
>
> **Every product carries `available_now`, `built_not_switched_on` and
> `not_built` in `entitlements.js::PRODUCTS`, and a page may print as a
> feature only what is in `available_now`.** Everything else goes under "Not
> available yet" with its reason. A product whose `available_now` is empty is
> not on sale: no buy button on any page, the preview included, and
> `stripe-checkout` refuses it by name (`NOT_ON_SALE`). Today that is Fight
> Lab Pro — nothing paid-only is built for Fight Lab. Do not move an item into
> `available_now` without the file that makes it true;
> `tests/product-offers.test.js` checks the pricing page against these lists.
> Watchlists and alerts stay free and ungated.

- **Products:** `market` (Market Intelligence) and `fight` (Fight
  Intelligence). **Offers:** `market_monthly`, `fight_monthly`,
  `all_access_monthly` (both), and `event_brief` — **one payment for one
  card's brief, never a subscription**. All in `entitlements.js::OFFERS`.
- **A proposed price is not a price.** The owner's proposals live in
  `proposed_cents`; `amount_cents` is `null` for every offer and is the only
  field a live page reads, so every live page says "Price not set". Only the
  preview build (`window.CFL_PREVIEW`, set nowhere in the repo root) prints a
  proposal, always with the word "proposed". Approving a price is T-109, L3.
- **The access rule is written twice and tested once.** Postgres decides
  (`current_user_has_product`, `current_user_can_read_brief`, in
  `research/commercial/product_access.DRAFT.sql`); `access.js` mirrors it for
  display only. `tests/fixtures/access-cases.json` is run through **both** —
  Node, and a throwaway Postgres in `tests/test_product_access_sql.py` — so
  they cannot drift quietly. Change one, change the other, add a case.
- **`access_until` is the whole entitlement.** The webhook writes it from
  `billing-lifecycle.js`: end of the paid period while active, past due or
  cancelled-but-paid-for, `NULL` the moment access stops. Nothing downstream
  interprets a Stripe status. **A trial needs no job to end** — it is a row
  with an expiry, and it simply stops matching.
- **The trial is one row per account, forever** (`product_trials`, primary key
  `user_id`), started only by `start_trial()`, which the browser may call and
  cannot write around. No card is taken, so nothing can be charged when it ends.
- **Only the webhook's three database functions write entitlement**
  (`billing_apply_subscription`, `billing_record_event_purchase`,
  `billing_refund_event_purchase`; `service_role` only). They are idempotent
  and ignore an event older than the one already applied. A subscription whose
  price is not one of ours **grants nothing**.
- **A retried webhook event is processed when its first attempt never
  finished.** The dedupe row is inserted first; if the write then failed and
  Stripe retried, the old code saw "duplicate" and dropped it — a member who
  paid and never got access. A duplicate is ignored only once its stored
  outcome is no longer `received`.
- **A brief invents nothing.** `brief.js::compose` arranges rows it is handed;
  `validate` refuses an unsourced line, a missing limitations block, a pick, a
  profit claim, "opening line". Measured lines and CFL's reading are separate
  boxes on the page. Storylines are written by a person, signed and dated, or
  not shown. `build/publish-brief.js` saves a **draft** unless told
  `--publish`, and is on no schedule: a brief is a published claim.
- **A brief's numbers come from results, not stored totals.** Records and
  layoffs are counted from the `fights` table (`withHistory`), because
  `fighters.ufc_wins` was wrong for several fighters (T-114). Career rates
  carry their refresh date and are left out under three fights, and no reading
  may compare a rate the brief refused to print.
- **A development is somebody else's report.** It sits in its own box, needs a
  named source and an https link, says "Not confirmed by CFL", and is never a
  measured line. Sourced notes live in `research/briefs/<event>.developments.json`;
  drafts live in `research/briefs/drafts/` and `tests/brief.test.js` checks
  every one. Preview a draft with
  `node tools/preview/build-preview.js <out> --brief <draft.json>`.
- **Every line wears one of four labels** (`brief.js::LABELS`): verified
  statistic, calculated metric (with its method), editorial reading, reported
  by others. A brief states that it holds no prediction. `validate` enforces
  both for a format-2 brief.
- **Fight-history blocks are counted from rows dated before the card.**
  `build/brief-rows.js` writes the rows file (history, opponents' history,
  round totals) and never asks for a result of a bout on the card;
  `brief.js::profile` does the arithmetic with real fight time
  (`fights.end_round` + `end_time`). Under three fights, a rate is replaced by
  "not enough fights on record". **For a card that is already over, pass
  `--from-draft`**: the market views and the stored fighter rates no longer
  hold what was true before it, so those lines are read back from the brief
  frozen then.
- **A talking point restates a printed figure and nothing else.** It names the
  block it came from, every number in it must be in that block, and
  `TALKING_BANNED` refuses forecast, cause and quality words.
- **`build/render-brief-md.js` prints a brief as Markdown** (free preview, then
  the full brief). It copies; it writes no figure of its own.
- **The sample, the sources and the limitations are public; the body is not.**
  `v_event_brief_index` carries the overview and the first three, `v_event_brief_full` returns a
  row only to a reader who may read it. `brief.html` never reads the table.
- **Pages degrade to "not open yet"** when `v_my_access` does not answer, so
  the site is safe to merge before the migration is applied.
- **The preview is pretend, and says so.** `tools/preview/` runs the real
  pages on an in-memory backend with a movable clock. It proves the pages and
  the shared rules. It does not prove the database enforcement (the SQL tests
  do) or anything about Stripe (nothing does yet — T-111).
  `tests/browser/membership-preview.walk.js` clicks through it.

### Watchlists and alerts (`alerts_migration.sql`, `alerts.js`, 2026-09-21)

**The rule the whole feature is built around: an alert must never fire from a
market comparison CFL would refuse to print.** An email is a *stronger claim
than a number on a page* — the member did not go looking for it, it arrives with
their attention already granted, and it may send them to a sportsbook to act. So
the alert path applies the display path's refusals and several more, **every
refusal is named** (never silent), and **nothing widens a cohort to produce an
alert**. No fallback, no best-effort comparison, no second-choice baseline.

**Where each thing lives, and do not move them:**

- **`v_fight_alert_market`** — the *only* market input the sender reads. The
  refusals live in SQL beside the numbers they refuse, not in a Node script
  where an edit could quietly relax one. Three refusal columns because a price
  and a move are different claims: `alert_refusal` (universal), `price_refusal`,
  `move_refusal`.
- **`alerts.js`** — pure. No network, no database, no clock of its own (every
  function takes `now`). Holds firing, re-arm and suppression. Shared by the
  browser and `build/send-alerts.js`, same arrangement `edges.js` has with the
  snapshotter.
- **`watchlist-ui.js`** — the star, the alert form and every refusal's
  plain-English copy. Edit this, not a page.
- **`build/send-alerts.js`** — plumbing only: read, ask, record, send, record.

**A PRICE AND A MOVE DO NOT SHARE A STALENESS RULE, and this is not a style
choice.** A price is an **offer** ("this number is available at this book",
actionable at a sportsbook) and gets **120 minutes**. A move is a **historical
fact** ("this market moved four points since our first broad capture", as true
three hours later) and gets **24 hours**. The first version used one 45-minute
ceiling for both, borrowed from the frozen CLV limit — which governs a scored
settlement price, a different job. Against the real capture cadence (5 min only
in flow, hourly on card day, otherwise **once a day**) that made **0 of 79
fights alertable**: the feature would have shipped permanently silent. If you
change either ceiling, change it in `alerts.js` *and* the SQL — a test asserts
they agree.

**THE RE-ARM IS THE PART THAT IS EASY TO GET WRONG.** A movement alert fires
once and must know when to speak again. The obvious re-arm subtracts the
movement now from the movement when it last fired — **that is exactly the
mixed-cohort error D-012 removed from the product**, because the two readings
can be medians over different sets of sportsbooks (measured at up to 12.7
points). So an alert stores the **fingerprint** of the cohort it fired over: an
md5 of the sorted matched book ids, **not the count**, because one book leaving
as another joins holds the count still and moves the median. If the fingerprint
or the baseline instant changed, the alert **re-baselines and stays silent**.
Never add a "close enough" path here.

**Suppression is a UNIQUE constraint, not a check, and order matters.**
`user_alert_deliveries.dedupe_key` is UNIQUE and **the row is inserted before
the email is sent**. Send-then-record loses the record whenever the process dies
between the two and the next pass sends again; this way a crash costs a member
*one* email they should have had rather than an unbounded number they should
not. A `23505` means another pass already told them — not an error. The key is
the alert plus its **occurrence number**, never the triggering value: keying on
the value mints a fresh key every tick, which is a unique constraint permitting
exactly the duplicates it was added to stop.

Quiet is three layers plus batching: per-member **cooldown**, **daily cap**, and
an optional UTC **quiet window that is NULL by default**. The sender emails
**once per member per run** with everything that fired, never once per alert.
**Do not invent a time zone to enable quiet hours** — a guessed window silences
the alerts somebody asked for at exactly the hours they most wanted them.

**Security shape.** All four tables are owner-scoped via `auth.uid()`.
`user_alert_deliveries` is **read-only to its owner** — erasing a delivery row
defeats the dedupe key. The `armed_*` / `fire_count` / `last_fired_at` columns
are the **suppression memory and belong to the sender**; a `BEFORE UPDATE`
trigger restores them for every other role. That trigger **must stay
`SECURITY INVOKER`**: inside a `SECURITY DEFINER` function `current_user` is the
function's *owner*, so the guard is always true and the protection is inert
while reading as though it works. It shipped that way for one revision.

**`REVOKE ALL ... FROM anon, authenticated`, both roles, then grant.** Revoking
from `anon` alone left `authenticated` holding **TRUNCATE**, inherited from
Supabase defaults — and **TRUNCATE bypasses RLS entirely**, so any signed-in
member could have emptied every other member's rows. Same lesson as
`funnel_events`: **verify grants after applying; the migration's own text is not
the result.**

**Nothing is gated, deliberately** (D-019). The Free/Pro split has exactly one
future home: **`public.alert_quota()`**, which today returns the same allowance
to everyone. The gate is the commented line inside it and nowhere else — not a
policy, not the browser, not the sender.

**Email only.** `channel CHECK (channel IN ('email'))`. Adding SMS or push is a
migration and a decision, not a config change. `.github/workflows/alerts.yml`
asks for `*/15` and **must not assume it runs when it asked to** — GitHub
throttles high-frequency crons hard (see `odds.yml` above). Every rule is
written against elapsed time from a stored timestamp. Running often is harmless:
the cooldown and the dedupe key mean extra passes send nothing. Dry-runs without
`RESEND_API_KEY`.

### Data layer (Supabase)

- Tables: `events`, `fighters`, `fights`, `fight_rounds`, `profiles`, `premium_waitlist`, `email_subscribers` (and analytics views prefixed `v_*`).
- **Market views.** `v_fight_odds_consensus` averages *every* row in `fight_odds`, including the prediction-market rows and the synthetic consensus row, so its `bookmaker_count` is not a count of sportsbooks. `fight_week_views.sql` (applied 2026-09-15) adds `v_fight_market_vigfree`, `v_fight_market_at_lock`, `v_fight_odds_latest_by_book` and `v_odds_books_sportsbooks`. **`market_movement_views.sql` (applied 2026-09-21, [D-012](coordination/DECISIONS.md))** defines **`v_fight_market_movement`**, which is what Card Lab, Fight Lab, Market Lab, the Cannon Card Brief and the social poster all read. `market_lab_views.sql` defined it first and is now only a pointer to that file — **two files defining one view is how the two drift.**
  - **Movement is measured over the MATCHED BOOK COHORT and refused below three of them.** The baseline is the **first broad CFL capture** — the instant CFL first held two-sided prices from three distinct real sportsbooks — and movement is the median across only the books quoting at *both* ends. Below three such books `movement_pts_a` is NULL and `movement_status` says which refusal it is; nothing widens the cohort to produce a number.
  - **There is no `open_p_a`, and there must not be again.** The retired column took `min(captured_at)` — CFL's single earliest capture. It was disclosed honestly ("our first capture", never "the opening line", always beside `books_at_open`) and it was still wrong: 22 of 79 fights had **one** sportsbook at that instant, the figure overstated real movement by up to **12.7 points**, and three markets that had not moved were reported as moving 3+. A caveat beside a wrong number does not make it right.
  - **CFL has never observed a sportsbook opener.** No surface, column, label or comment may say "opening line", "open", "opened at" or "since open". `market.js::baselineCaveat` prints the working — including *why* there is no number when there isn't one — so no page can show the figure bare.
  - **Browser roles may READ sportsbook data and never write it** (T-087, 2026-10-13). `anon`/`authenticated` hold at most SELECT on `fight_odds`, `odds_books` and the views reading them, and nothing at all on `odds_aliases`, `unmatched_odds` or the odds sequences. They used to hold the Supabase default ALL, including TRUNCATE, which ignores RLS. `odds_write_lockdown_migration.sql` asserts it; `tests/odds-write-lockdown.test.js` keeps root SQL from handing a write back.
  - **`fight_odds` and `odds_books` are `private_lockdown_admin_only` for `anon` AND `authenticated`.** A browser query against either returns zero rows with HTTP 200 and no error. All market reads go through the definer views above. This cost `parlay.html` every price on every leg for months before it was caught.
- **RLS policies on public-data tables (`events`, `fighters`, `fights`, `fight_rounds`, every `v_*` view) must grant `SELECT TO anon, authenticated`.** An anon-only policy causes signed-in users to see empty results with HTTP 200 and no error — extremely hard to debug. When adding a new public view or table, always grant to both roles.
- **Fighter flags show the country a fighter REPRESENTS** (owner rule, 2026-10-16), not where they were born. `fighters.country` / `country_code` drive every flag; `birth_place` stays as recorded. The original backfill took the country from the UFC.com birthplace, which is right for most fighters and wrong for some — Mike Malott was stored as American off a wrong UFC.com birthplace, and Nina Milosevic (born in Sweden, fights for Serbia) or Javad Mahjoub (born in Iran, fights out of Canada) would show the wrong flag under a birthplace rule. Hand corrections carry `country_src = 'manual'` and are never touched again.
  - **`flag-check.yml` keeps upcoming cards right** (T-099, daily 13:20 UTC): `build/check-fighter-flags.js` asks Wikidata for every fighter on cards in the next 14 days — *country for sport* (P1532) first, a single citizenship (P27) as fallback. It **fills** a missing flag (`wikidata:sport` / `wikidata:citizenship`), **confirms** one that agrees (`ufc.com+wikidata`), and **never overwrites** an existing flag: a disagreement, an ambiguous name or a fighter Wikidata does not have goes into one rolling `flag-check` GitHub issue for a person to settle with `manual`. Settled fighters are never looked up again, so there is no whole-history rewrite. `tests/flag-check.test.js` pins the never-overwrite rule.
- The Supabase publishable key is committed in `_shared.js`. That's intentional — it's a public anon key, all access is enforced by RLS.

### Secrets (env vars, NEVER paste in chat)

Recurring secrets live as environment variables on the Claude Code environment (configured once via the web UI → Environment settings) and as GitHub Actions secrets (same names). **Read them from `process.env.<NAME>` directly — do not ask the user for the value, and do not commit them.** If a secret is unset, scripts must fall back gracefully (e.g. dry-run mode) rather than fail loudly.

| Env var | Used by | Purpose |
|---|---|---|
| `SUPABASE_DB_URL` | Claude Code sessions applying SQL migrations via `psql` | Direct Postgres connection string (port 5432, not pooler — pooler doesn't allow DDL). Format: `postgresql://postgres:[password]@db.[ref].supabase.co:5432/postgres`. Get from Supabase dashboard → Project Settings → Database → Connection string → URI (Direct connection). When set, Claude applies migrations (`*.sql` files in repo root) directly with `psql "$SUPABASE_DB_URL" -f path/to/migration.sql` instead of asking the user to paste SQL into the Supabase SQL Editor. |
| `SUPABASE_SERVICE_ROLE_KEY` | `build/send-digest.js`, future admin scripts | Bypass RLS to read `email_subscribers` and other private tables. Get from Supabase dashboard → Project Settings → API → `service_role` key. |
| `RESEND_API_KEY` | `build/send-digest.js` | Send the weekly digest. Missing → script auto-falls-back to dry-run. |
| `RESEND_FROM` | `build/send-digest.js` | Verified sender, e.g. `Cannon Fight Lab <hello@cannonfightlab.com>`. |
| `X_API_KEY`, `X_API_SECRET`, `X_ACCESS_TOKEN`, `X_ACCESS_SECRET` | `build/social-post.js` | OAuth 1.0a creds for posting to X. Missing → that platform is skipped. |
| `REDDIT_CLIENT_ID`, `REDDIT_CLIENT_SECRET`, `REDDIT_USERNAME`, `REDDIT_PASSWORD`, `REDDIT_SUBREDDIT` | `build/social-post.js` | Script-app creds for posting to Reddit. Missing → that platform is skipped. |
| `ODDS_API_KEY` | `build/fetch-odds.js` (**active** workflow — see below) | The Odds API. |
| `STRIPE_SECRET_KEY` | `supabase/functions/stripe-checkout` | **Unset, deliberately.** A Supabase *function* secret, not a GitHub one. Setting it is part of T-066 (L3, owner). Missing → the function returns 503 `not_configured`. |
| `STRIPE_WEBHOOK_SECRET` | `supabase/functions/stripe-webhook` | **Unset, deliberately.** The signature check *is* the webhook's authentication, so missing → 503 `not_configured` and no event is processed at all. Never make this optional. |
| `STRIPE_PRICE_ID` | `supabase/functions/stripe-checkout` | **Unset, deliberately.** The price itself is an L3 owner decision — see `CRITICAL_GATES.md` item 7. |
| `STRIPE_PRICE_MARKET_MONTHLY`, `STRIPE_PRICE_FIGHT_MONTHLY`, `STRIPE_PRICE_BRIEF_MONTHLY`, `STRIPE_PRICE_ALL_ACCESS_MONTHLY`, `STRIPE_PRICE_EVENT_BRIEF` | `stripe-checkout`, `stripe-webhook` | **Unset, deliberately** (T-109, T-111). One Stripe price per offer; the webhook maps a subscription's price back to its offer, and a price it does not know grants nothing. `STRIPE_PRICE_ID` is still honoured as the all-access price. |

#### `odds.yml` is active, and its cron is not its capture rate

This file used to describe the odds workflow as **disabled**. It is not, and was
not — `Fetch UFC odds` (`.github/workflows/odds.yml`) is an **active** workflow.
Anything reasoning from "that one's off" was reasoning from a wrong premise.

Its cron *asks* to wake **every 5 minutes** (`*/5`). That is a request, not a
schedule, and not a capture rate either. **GitHub throttles high-frequency
schedules**: measured 2026-09-19 this workflow was delivered four times in a
day, at :43, :30, :35 and :35. Never reason as though `*/5` means every five
minutes — it does not, and a tier that needs a wake at a particular *minute*
will simply never fire (that defect cost a whole card day of capture; see
`coordination/STATE.md`). The cadence gate therefore measures **elapsed time
since our own last capture**, which is robust to whenever a wake happens to
arrive.

The three tiers are:

- `build/fetch-odds.js::shouldCaptureNow()` decides **before any API call**
  whether the wake is worth a credit. A quiet wake queries Supabase and exits,
  spending no credit.
- Three tiers: a card **in flow** captures every 5 minutes, budget permitting; a
  card **today or tomorrow** captures hourly; otherwise **one baseline capture a
  day** at 08:00 UTC.
- A hard ceiling reads the provider's own `x-requests-remaining` (persisted in
  `odds_api_usage`), reserves the floor cost of each card still to come this
  month, and degrades 5 → 10 → 15 → 30 minutes to fit. **An unreadable ledger
  reads as tight, never as unlimited.** No paid tier without an L3.

**Migration status (updated 2026-09-19).**
`proposed_2026-09-16_fight_odds_capture.sql` is **applied** — quotes now carry
the CLV-001 §4 provenance fields, and the first card captured under it was UFC
331. `proposed_2026-09-16_event_flow.sql` is **not**, deliberately: it creates
`odds_api_usage` **empty**, and an empty ledger reads as *"0 spent, 500
remaining"*, which is false and would send the credit governor to its finest
rung on a wrong premise. Seed it from the provider's own
`x-requests-remaining` first (T-029). Until it lands, `fight_bout_order` and
`fight_bout_completions` are absent, so no card can be identified as **in
flow** by running order and the budget reads as unknown — which the governor
treats as tight, giving the 30-minute rung. That still clears the frozen
45-minute staleness limit, so it costs **lead time, never correctness**.

Per-channel funnel docs: `TRAFFIC_FUNNEL.md`.

### Funnel analytics (`cfl.track`)

**One emitter, two sinks, nineteen event names, and the names live in three
places that must agree** — `cfl.EVENTS` in `_shared.js`, the
`funnel_events_known_event` CHECK constraint in `funnel_events_migration.sql`,
and the table in [`ANALYTICS_SCHEMA.md`](ANALYTICS_SCHEMA.md). A typo becomes a
rejected insert rather than a funnel step that silently reads zero forever, and
`tests/analytics-events.test.js` fails if the three drift.

- **`funnel_events`** is ours: `INSERT` for `anon`/`authenticated`, **no
  `SELECT` for either**, everything else revoked. Counts come from
  `v_funnel_daily`. A new table in `public` inherits broad grants from Supabase
  defaults — `anon` held `UPDATE`/`DELETE` on first apply — so **verify grants
  after applying a migration; the migration's own text is not the result.**
- **Plausible was already installed** on 25 of 30 root pages before any of this.
  It receives the **event name only**: custom properties are a paid feature, and
  spending money is L3. Do not add a second vendor.
- **Nothing that identifies a person is ever sent.** `cfl.track` strips prop
  keys matching email / name / user id / token / IP / phone / stake / amount /
  wager / bankroll rather than trusting each call site. `session_id` is random,
  per-session, in `sessionStorage`, never joined to an account.
- **It never throws and never blocks a render.** Analytics is the least
  important thing on any page. Four events (`best_price_clicked`,
  `fight_shared`, `checkout_started`, `checkout_completed`) are **declared and
  not emitted** because nothing exists to fire them yet — that is deliberate, so
  a later sprint does not invent new names.
- **`privacy.html` does not yet name Plausible.** Queued as **T-054**; the
  wording is an owner-and-lawyer call, not ours.

### Verdict / edge logic

`edges.js` is the single source of truth for fight verdicts and edge factors. It's used by both this site (homepage `index.html`) and the cfl-snapshotter Node service. Any change here affects both. The `ctx` shape and edge-object shape are documented at the top of the file.

`fight-insights.js` is the companion single source of truth for the human-readable matchup layer. **Public:** `buildMatchupNotes` + `buildMatchupCaveats` — neutral measured differences between two fighters with no pick attached, plus `MATCHUP_NOTE`. Card Lab, Fight Lab, `event.html` and `fighter.html` all read these. **Retained but never rendered publicly:** `buildEdgeBullets` + `buildRedFlags`, which phrase the same comparisons around a model pick. Edit this file rather than inlining the copy into a page, so a second consumer can't drift from the first.

### `market.js` — every market number on every surface

**All market formatting goes through `market.js`, and this is not a style preference.** The rules it holds are wording rules: a price is never shown without its book count and its age; the movement baseline is the first *broad* capture and is never called an opener; a dash always carries its reason; best price is ordered by the American number and by nothing else. A page that formats its own market numbers is a page that can quietly drop one. `tests/no-model-on-public-surfaces.test.js` asserts that every market surface loads it, and `tests/market-movement.test.js` asserts the cohort rules.

### Cardio / consistency view (`v_fighter_consistency`)

- Live DB and the repo file are both on **v7** (August 2026) — they now match; keep them that way. v7 fixed two things v4–v6 got wrong: every round was hardcoded to five minutes regardless of when the fight actually ended (`fights.end_round` + `fights.end_time` give the real clock), and round-one pace was averaged over every fight including ninety-second blowouts while late-round pace could only come from long fights. v7 counts **only fights that reached round three, on both sides of the ratio**, and drops rounds under a minute. It carries the v6 renames (`grapp_ratio_pct`, `grapp_active`) and the grappling trigger (`td_landed/round >= 0.5 OR ctrl_seconds/round >= 45`). The grappling metric is the R3+/R1 ratio of `(td_landed × 60 + ctrl_seconds)` per round, capped by `dim_cap`.
- The score is a **ratio**, so it says whether a fighter held his own pace — not whether that pace was worth holding. A famously passive fighter who stays passive scores "tireless". `r1_sig_str_per_min` (added in v7) exists so the UI can flag that; `fighter.html` shows a "Low volume" tag off it.
- **Cardio does not predict winners** (50.2% on market-even fights, measured point-in-time). It was retired as an `edges.js` pick factor in August 2026 — do not reinstate it. It predicts fight LENGTH, and is shown as description, not as a pick.
- A separate, more rigorous rating lives in `cfl_engine/cardio/` — a mixed-effects fade slope written to the `fighter_cardio` table. Nothing renders it yet. When something does, it must show `min_past_10` or `n_fights_reaching_r3` beside the slope: low-exposure slopes are heavily shrunk toward the population mean.
- Per fighter the view emits one row per weight class plus a `'CAREER'` row. Frontend reads weight-class data first (when present and tier-tagged) and falls back to `CAREER`. See `loadCardioMap` in `index.html` and `cardioFor` in `fight-insights.js`.
- Tiers: `tireless` / `steady` / `tapers` / `fades` / `collapses`. Confidence: `high` / `limited`.
- **Before shipping any rename in a SQL view, grep the entire repo for the old column names.** `grapp_ratio_pct` is referenced in `index.html`; column-not-found errors silently break `loadFights`, which cascades into broken nav rendering.

### Style classifier (`v_fighter_style`)

Three buckets only: **grappler / striker / hybrid**. Per-weight-class rows + a `CAREER` fallback row. Requires `r1_minutes >= 10`.

- Use `"grappler"` not `"wrestler"` — the bucket includes shoot-takedown wrestlers AND submission grapplers (e.g. Oliveira).
- Dominance-ratio logic (NOT independent fixed thresholds). R1 output rates feed it:
  - `grapp_score = (td_landed × 60 + ctrl_seconds)` per round, normalized as `grapp_norm = grapp_score / 90`.
  - `strk_score = sig strikes landed` per round, normalized as `strk_norm = strk_score / 16`.
  - **hybrid** if both norms ≥ 1.0 and neither dominates 2:1.
  - **grappler** if `grapp_norm ≥ 1.0 AND grapp_norm ≥ 2 × strk_norm`.
  - **striker** is the mirror of grappler.
- The browser-side `classifyStyle` in `edges.js` is a less-accurate fallback that uses career-aggregate fields on the `fighters` table (`td_avg`, `slpm`). The SQL view is preferred when available.

### Prerendered stubs (`/f/` and `/e/`)

For SEO and social unfurls, every fighter and event has a static HTML stub:

- `f/<slug>-<id>.html` — fighter stub (e.g. `f/jon-jones-123.html`)
- `e/<slug>-<id>.html` — event stub

These stubs are **not** the canonical URL — each one carries `<link rel="canonical" href="...fighter.html?id=N">` (or `event.html?id=N`) pointing back to the dynamic page. Their job is purely to give crawlers and social unfurlers (Twitter, Facebook, Discord, iMessage — none of which run JS) a fully-populated `<head>` with the fighter's/event's real name, description, OG tags, and Athlete/SportsEvent JSON-LD. Humans who land on a stub URL get JS-redirected to the canonical page after ~120ms.

**Build pipeline** (`build/` folder):

- `build/prerender.js` — pulls all fighters and events from Supabase via the same publishable anon key as the frontend, writes stubs to `f/` and `e/`, regenerates `sitemap.xml`. Uses `writeIfChanged` so unchanged stubs don't churn git diffs, and prunes stale stubs whose underlying row was deleted.
- `build/templates.js` — `fighterStub(f)` and `eventStub(e, fighters)` HTML builders. **If you edit the static fallback meta in `fighter.html` / `event.html`, mirror the change here** or the stubs drift from the canonical pages.
- `build/slug.js` — `slugify(s)` lowercases, drops apostrophes, replaces non-alphanum runs with `-`. Falls back to `'item'` for empty strings.
- `.github/workflows/prerender.yml` — runs on `schedule` (every 6 hours), `workflow_dispatch` (manual), and `push` to `build/**` or the workflow file. It runs `npm run prerender` (stubs + sitemap + feed) and commits the result as `github-actions[bot]` with `[skip ci]` so the auto-commit doesn't re-trigger the workflow. **It does NOT run `npm run factor-rates` and does not stage `factor-rates.json`** — see the Factor Lab section. It used to do both; that is what made a reader defect publish itself unattended (T-027).

**Internal links** still go to `fighter.html?id=N` / `event.html?id=N` (via `cfl.fighterUrl` and `cfl.eventUrl`). Stubs are reachable via the sitemap and via direct sharing of slug URLs. If you ever want canonical to flip to the slug URL, change `cfl.fighterUrl` / `cfl.eventUrl` to emit slug paths and update the `<link rel="canonical">` in both the stub template and `fighter.html` / `event.html`.

**Repo size**: ~5,000 stubs × ~5KB = ~25MB on disk. Git diffs stay small because most stubs are stable run-to-run; only changed fighters' files are rewritten.

### Factor Lab (`stats.html` + `factor-rates.json`)

The free surface that tests which fight stats actually predict winners and which only repeat the betting line. `stats.html` renders it; it computes nothing — it fetches `factor-rates.json` and places stored values.

- **Built by [`build/factor-rates.js`](build/factor-rates.js), and published only on purpose.** It is **not** on any cron. Regeneration runs through [`.github/workflows/factor-rates-validate.yml`](.github/workflows/factor-rates-validate.yml) — manual (`workflow_dispatch`), `permissions: contents: read`, so the token it is handed **cannot write to the repository**. It produces a candidate artifact plus a before/after comparison (`build/compare-factor-rates.js`, non-zero exit if any verdict moved) and commits nothing. Publishing is then a deliberate commit of `factor-rates.json` in a PR where the moved verdicts show in the diff. `tests/publish-gate.test.js` keeps that shut. **Consequence: `factor-rates.json` goes stale until someone refreshes it on purpose** — a stale number that was reviewed beats a fresh one that was not. To regenerate locally you need `SUPABASE_SECRET_KEY` (or `SUPABASE_SERVICE_ROLE_KEY`): **`fight_odds` has no `SELECT` policy for `anon`**, so the publishable key returns zero rows with no error. The script hard-fails on an empty odds pull rather than shipping a confidently empty market column — do not "fix" that by removing the guard.
- **The whole point is market control.** Every factor gets two numbers: its raw win rate, and the same rate across only the fights the market priced as even (both fighters inside `EVEN_BAND` = ±140 at close). A factor that looks strong raw and collapses under market control was reading the favourite, not the fight.
- **Scored point-in-time.** The script walks fights chronologically and folds each result into a fighter's state only *after* scoring it. Never use career totals off the `fighters` table for this — they contain the result being predicted. That bug was live once and inflated the record factor to 75.5%.
- **Verdicts are computed in the build script, never in the page**: `real` (95% interval clears 50), `inverted` (interval below 50), `lean` (straddles 50 but still at or above `LEAN_PCT` = 55 — "can't tell yet"), `proxy` (straddles 50 below that), `unproven` (fewer than `MIN_SAMPLE` = 100 market-even fights), `insufficient` (under the floor overall). Intervals are Wilson, which behaves at small n.
- **Thresholds live at the top of the script**: `MIN_SAMPLE`, `EVEN_BAND`, `LEAN_PCT`, `MIN_PRIOR_FIGHTS` (3, shared by striking volume and finishing rate) and `MIN_RECORD_FIGHTS` (5, UFC record only — its bands sit on the raw win rate, which is noisy enough at three fights that 3-0 reads as a flawless 100%).
- **Bucket edges must match the range the metric actually reaches.** The UFC record bands were once cut at 8/15/25/40 points while sitting on a Laplace-smoothed rate that tops out near 0.3 — two of four bands held 98 fights and 4, and half the breakout published as "insufficient". If you add or re-cut a factor's bands, check the real distribution first.
- **Two factors currently survive market control, and they are not interchangeable.** Age, and the Factor Lab's `ufc_record` — the **raw UFC** win-loss gap, ~58% on the market-even cohort. Corrected 2026-09-18: this line used to read *"Only age currently survives market control"*, which was true of the figures then published and false of the data. The builder paged its odds rows without a stable order and was scoring 869 market-even fights where the real cohort is 1,220 (T-027).
- **`ufc_record` surviving is NOT evidence for `edges.js`'s record factor.** The Factor Lab tests a raw UFC-only gap; `edges.js` ships a Laplace-smoothed **whole-career professional** gap, which FE-001 measured at ~50.2% market-even — a coin flip. Two measurements, one everyday word. Any copy that merges them into a generic "Record" claim is wrong, whichever direction it leans, and `tests/record-factors-distinct.test.js` exists to stop it.
- Anything on the site claiming otherwise is stale copy — fix the copy, don't widen the test.

### Stat Finder views

`06_stat_finder_views.sql` defines the analytics views consumed by `stats.html`: `v_younger_fighter_winrate`, `v_southpaw_vs_orthodox`, `v_reach_advantage_winrate`, `v_title_finish_rate`, `v_finish_rate_by_division`, `v_main_event_finish_rate`. Views are non-materialized — cheap to compute and stay always-fresh against the source tables.

## Caching gotcha

GitHub Pages caches `_shared.js` and `_auth.js` aggressively. After shipping a change to either, returning users may see stale versions until they hard-reload. Cache-busting via `?v=N` query string on the `<script src>` is the recommended fix when shipping breaking changes to those files.

## Conventions

- All currency / numbers go through helpers in `_shared.js` (`cfl.formatRecord`, `cfl.formatHeight`, `cfl.formatReach`, `cfl.formatDate`, `cfl.formatDateShort`, `cfl.daysUntil`).
- For Supabase reads that may exceed the 1000-row per-call cap, use `cfl.fetchAll(() => sb.from(...).select(...))` — it pages through with `.range()`.
- HTML escaping: every interpolated string from the DB goes through `cfl.escapeHtml`. There is no template framework — XSS protection is manual.
- **Don't hardcode a live figure into prose.** The data behind `factor-rates.json` and the graded views is regenerated every few hours, so a sentence that says "57.0% on 128 fights" is wrong by the next cron run — this has already happened. Prose carries the *claim* ("the range still crosses a coin flip"); the live surface carries the *measurement*. Where a specific number genuinely has to appear in copy, label it as a dated snapshot the way `index.html` does ("Numbers on this panel are a snapshot as of ...").
- Per-page SEO meta is documented in `SEO_PER_PAGE.md`.
- User-facing copy follows `COPY_STYLE.md` (voice, plain-language translations of stats terms, anti-tout rules). See the note under "Product / naming".
