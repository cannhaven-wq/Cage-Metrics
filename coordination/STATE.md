# Coordination state

Where the project actually is, in one screen. Read this first; it is the
entry point to the rest of `coordination/`.

Last updated: 2026-12-31

**Three checks went red with nothing broken, 2026-12-16.** Fighting style
failed daily from 2026-12-10: its backfill had reached fighters who last fought
in 2011-2012, whose UFC.com pages list no style, and 56 such pages in a row
tripped the "not one style found" stop, so nothing was written for anyone. The
backfill now reaches back six years only. Dead man and pipeline health failed
daily from 2026-12-13 because no card falls in the next 10 or 14 days (UFC 335
was 2026-12-12; the next card is 2027-01-16). Both now pass a real gap when a
later card proves the read works; no card ahead at all still fails. Not
merged yet: waiting on the owner. See HANDOFF 2026-12-31.

**What most people miss, 2026-12-30 (D-040).** Each fight on the January 16 card
has a few written notes on its page, checked against stored results. No pick.
See HANDOFF 2026-12-30.

**A home page that moves, 2026-12-29 (D-039).** A price strip, swipeable
stories, a dated "What's new" list, all upcoming cards one tap away, facts and
last-five bars on every fight, upsets on the last card, and this day in UFC
history. The odds chart on fight pages also works again on busy fights. No
database change, no pick, same colours. See HANDOFF 2026-12-29 (g).

**Easier to get around, 2026-12-29 (D-038).** Four menu links, fixed to the
bottom of a phone screen. One tap on a fight opens its own page with tabs for
odds, compare, past fights and last five, plus Next and Prev. Picks can be
added to a parlay from the odds. Colours unchanged. See HANDOFF 2026-12-29 (f).

**Site audit fixed, 2026-12-29.** Sign-in links can no longer send people to
another site, old prices are never marked best, and the odds and matchup pages
fit a phone. The database
now ignores old prices too (T-114, D-037). See HANDOFF
2026-12-29 (e).

**Tighter layout, 2026-12-29.** Owner said the site had too much open space.
Every page now shares one content width (`--wrap` in `_shared.css`), section
gaps are roughly halved, and wide pages use side-by-side columns. Layout only.
See HANDOFF 2026-12-29 (c).

**Sportsbook prices load reliably, 2026-12-29.** The per-sportsbook read
sometimes timed out because it scanned every stored quote. The pages now ask by
fight (about 17 ms, was 600), retry once, and say so if a load fails. No
database change. See HANDOFF 2026-12-29 (b).

**Similar past fights, 2026-12-29 (D-036).** The matchup page now shows past
fights between two fighters built like today's two, how those went, earlier
meetings, shared opponents, and which sportsbook has the best price. No
database change, no pick. See HANDOFF 2026-12-29 (b).

**Simpler site, 2026-12-29 (D-034).** Jargon removed from every public page,
five-item menu, and the Proof Center plus the other old-model pages hidden
until the models come back. The engine still runs and still locks its record.
Event pages, which had stopped loading, work again. See HANDOFF 2026-12-29.

**Odds capture during UFC 335, 2026-12-13.** GitHub woke the odds job twice in
the 20 hours around the card, so captures were started by hand every 30 to 60
minutes with the owner's approval (23 succeeded, 2 failed). The two failures
were one defect, now fixed: the closing-price step read only the first 1000
stored quotes for a fight, missed existing closing flags, and stopped the job
before it captured anything. No capture landed between 04:44 and 05:46 UTC.
Open: GitHub's schedule cannot carry card-night capture; that needs another
scheduler and an owner decision. See HANDOFF 2026-12-13.

**Odds capture no longer skips days, 2026-12-09.** Prices had gone 30 hours
old with no card nearby. GitHub delivers the odds workflow about twice a day at
drifting times (every schedule in this repository arrives 6 to 15 hours late),
and the quiet-day rule needed a full 24 hours since the last capture and a wake
after 08:00 UTC, so both of a day's wakes could skip. The rule is now one
capture per day on the first wake after 08:00 UTC, whenever it arrives. Still
one call a day. One capture was started by hand the same day. Why GitHub is this
late is not established. See HANDOFF 2026-12-09.

**Results are updating again, 2026-12-08.** UFCStats rebuilt its website and
the Railway Weekly Scraper read nothing from about 2026-11-27: every run
failed, and the 2026-12-05 card had no results (issue #136). The scraper fix is
merged (`cage-metrics-event-scrapper` #6) and Railway ran it the same day: 5 of
5 phases, 111 pages, 0 errors; the 2026-12-05 card has 14 of 14 results and
rounds on all 14 fights. **Railway is still the writer**, daily at 00:00 UTC.
A GitHub Actions copy (`weekly-refresh.yml`, T-109) is merged and **off**: it
checks daily that GitHub can read UFCStats and writes nothing until the owner
sets `WEEKLY_REFRESH_WRITES`. Waiting on three consecutive daily source checks
before the switch is even proposed. After the move, `cfl-snapshotter` is the
only working job left on Railway. Steps and rollback:
`research/ops/WEEKLY_SCRAPER_GITHUB_TRANSITION.md`.

**Cancelled bouts, 2026-11-02: fixed.** Brady vs. Bonfim (2026-11-07) was
cancelled but still on the card, because the scraper never retired a bout that
dropped off UFCStats. Retired on production (fight 49281, `is_active = false`,
nothing deleted); the Parlay Calculator now hides retired bouts too; the event
scraper now retires dropped bouts itself (`card_sync.py`, guarded against a bad
page read). See HANDOFF 2026-11-02.

**Owner decisions applied, 2026-10-21 (D-033).** Live: privacy policy now
matches what the site does (no cookies, no affiliate links, named
processors), the disclaimer's model sentence is a market example, My Book
says "earliest CFL-observed price", `about.html` no longer names the owner,
and the dated Edge Factors correction is published (#103, #116). Removed as
declined or deferred: the running-order work (#113 reverted; the owner
confirmed the live order is correct) and the dead-man heartbeat (#117).
Prepared but **not executed**: the `fight_odds` lock plus a correction
ledger, all writers checked compatible, target Sunday 2026-10-25 on explicit
go-ahead. Deferred: price, Stripe, Resend, double-opt-in activation, the
email pop-up, the outside watcher. Public records say "CFL Owner"; existing
name exposure is in `PRIVACY_NAME_EXPOSURE_2026-10-21.md`. Open: 18.


**Closeout, second pass, 2026-10-21.** Merged and live: #104 social generator
(research data only, posting hard-blocked), #105 dead-man outside observer
(built, needs owner steps) + Fight Lab style copy fix, #106 double opt-in
(built, migration not applied, sending blocked), #107 BT-001 backtest (no
scorable window: 0 fights), #108 old Head-to-Head links → Fight Lab, #109
billing readiness (Stripe period-end fail-closed fix; no charges), #110
live-site check fixed (it was testing pre-redesign markup; production was
fine). Drafts for the owner: #102 legal, #103 edges correction. T-093 is
reopened as **unverified** (UFCStats blocks GitHub runners). Open: 27. Every
owner decision, with a recommendation, is in
[`DECISION_PACKET_2026-10-21.md`](DECISION_PACKET_2026-10-21.md).


**Backlog reconciliation, 2026-10-21.** All 41 open rows were checked against
code and production (40 listed plus T-091, which had an open PR and no row).
Closed with evidence: T-089 (Card Brief signup verified on production), T-093
(round records), T-006 (two-sided capture), T-011 (CI pins), T-029 (empty
credit ledger now reads as tight), T-039 (draft post), T-055 (first funnel
read), and T-003 / T-007 / T-024, which were finished long ago but never
marked. Dropped as superseded: T-033, T-034, T-058, T-062. **27 remain open,
and almost all of them wait on an owner decision** (payments, legal wording,
Resend keys, running order, outbound marketing). See HANDOFF 2026-10-21.
**Funnel finding for the owner:** Head-to-Head was the largest entry point
for real visitors before T-103 retired it
([read](../research/traffic/FUNNEL_READ_2026-10-21.md)).

**Charts / Numbers switch, 2026-10-20 (T-104): live.** Card Lab, Market Lab
and Factor Lab draw their figures as bars by default (tale of the tape, a
market split under every fight, one bar per sportsbook, movement and
books-apart bars on the board); a Charts / Numbers switch brings the plain
figures back and is remembered per browser (`data-view.js`). No new data, no
model number, no database change.

**Polymarket switch, 2026-10-20: live.** Card Lab and Fight Lab charts carry a
"Show Polymarket" switch, off by default, drawn on its own chart and never part
of any sportsbook number. New read-only view `v_fight_polymarket_series`. See
HANDOFF 2026-10-20.

**Odds corner matcher, 2026-10-19: fixed.** Seven fights (UFC 333's main
event among them) were captured with one corner only, because the feed's
first name differs from ours (Alex/Alexander). The next capture records both
corners; see HANDOFF (c).

**Fighters and Head-to-Head retired from the public site, 2026-10-16 (T-103): live.**
Out of the nav and redirected to the card; data stays in the database, back
end only.

**Fighting style, 2026-10-16 (T-102, [D-030](DECISIONS.md)): live, filling.** The
calculated striker / grappler label is replaced everywhere by the discipline
the UFC lists on each fighter's UFC.com page, copied by a daily job (13:35
UTC). First real batch 2026-10-19 saved 139 styles; a run that cannot read
the pages now saves nothing and fails (#94).

**Card Lab Compact List redesign, 2026-10-16 (T-100): owner-approved, merged
(#90), live.** T-101 (the owner's annotated revision: featured main event
that opens on arrival, one-line rows, two-line movement chart) is merged
(#91) on the owner's word. The homepage opens on the card as a compact list
(flags, names, best prices, records); a row opens tale of the tape, betting
odds and line movement side by side, Additional Analytics collapsed. Prelims
filters stay disabled until the card split has a source (T-096). No database
change, no model.

**Fighter flags, 2026-10-16 (T-099): live.** A flag is the country a fighter
represents (owner rule). Wrong or missing flags fixed by hand for everyone on
the upcoming cards; `flag-check.yml` now checks each new card daily against
Wikidata, fills gaps, and lists disagreements in one `flag-check` issue
without overwriting anything. Owner-requested site fixes now ship in the same
turn (CLAUDE.md, SHIPPING).

**Card Lab expandable matchups, 2026-10-16 (T-098): live** (#84, #85). Every fight
on the homepage is a compact preview that opens its tale of the tape, betting
panel, per-sportsbook table and movement chart directly underneath, several at
once, without leaving the page; "Additional Analytics" stays collapsed until
clicked. Verified on production rows for Buckley vs. Malott, desktop and phone.
No database change, no model.

**Customer research platform, 2026-10-15 (T-097): live on cannonfightlab.com.**
Fight Lab opens with a one-screen matchup overview (profile, records, measured
tendencies kept apart from recorded finishing results, last five, striking,
grappling, late rounds, best prices) above the existing analytics; Card Lab
gains a compact whole-card list. Merged in PR #82 (`193e421`), owner-approved;
verified against the live site and production rows (196 checks, desktop and
390 px phone). No database change, no model, no subscription change. Running
order is still announcement order — the T-096 migration is not applied.

**Event card sprint, 2026-10-15 (T-096): code in review, three owner decisions open.**
Card Lab and the event page gain search within the card and a reader for the
real running order. The running order itself needs the owner: a migration
(`research/event-card/proposed_2026-10-15_card_running_order.sql`, cost none),
a one-time real-page check of the existing event-flow ingester, and the cron
switched on. Card sections and start times have **no source in the stack** —
see the plan. T-095 is **done**: merged `e103d4e`, verify-live green.

**Research platform sprint, 2026-10-15 (T-095): done, live as `e103d4e`.**
Card Lab, the event page and Fight Lab now compute age from date of birth, say
honestly what the card order is (the running order has never been captured),
flag opponent changes and UFC debuts, and Fight Lab rebuilds every career rate
from the fight records because the profile scraper has had no working deploy
since 2026-07-01. Three items need the owner: the event-flow migration, the
scraper redeploy and a closing-odds view. No database change in the PR.

**Customer experience sprint 1, 2026-10-15 (T-094): Fight Lab research workspace, live.**
Fight Lab gains a matchup explorer (six categories, career vs last-5, sample and
source on every bar, "does it predict winners" from the Factor Lab artifact) and
a personal research sheet kept in the visitor's browser. No pick, no score, no
new table, no migration to apply. PR #77 merged as `d5c850c`; verify-live
run 38770578048 green on that commit.

**Stabilization, 2026-10-15 ([D-028](DECISIONS.md)): done except two open items.** T-086 and
T-088 are **applied** to production: migrations `20261015141652`,
`20261015142345` and `20261015142358`. **Do not run them again.** PR #69 (DWCS
website) is merged as `000fcd2`, and PR #71 (T-088 records, the Card Brief
signup fix, the marketing-email lock) as `87feffd`. Both are live, checked from
GitHub's side by verify-live run 38753407231: served bytes match `main`, the
DWCS page says "Not a UFC event", and the Card Brief form subscribes. Marketing
email stays **locked** until double opt-in exists (T-090).
**T-092 done (2026-10-15, D-029).** Card prices now load from the market view in
11 ms, where it took 5.6 s against an 8 s browser limit. The answers are
identical, and the migration proved that before it committed.
**T-093: the duplicates are fixed (D-029).** Three double-booked bouts are flagged
inactive, nothing is deleted, and six records are corrected.
**Still open:** fight 7349 needs T-091's database functions, which you approved.
The Supabase tool will not run SQL containing DELETE, so you apply them in the
SQL editor.
Full rescans can no longer start on a merge: Railway watch pattern
`FULL_RESCAN_APPROVED` (2026-10-15).
- 1 is a scraper loss (7349). T-091 restores it.
- **3 are the same bout booked twice.** They add a bout to six fighters' public
  UFC records, and retiring them is the owner's call.
- 21 from 1994–98 look like fights UFCStats never published stats for.

Next phase: customer experience and revenue, not more infrastructure.

**Stabilization sprint, 2026-10-12 → 13.** The four stabilization PRs are
**merged** (#54 credibility, #55 operations and the pipeline monitor, #56 human
traffic, #57 commercial validation), the analytics migration is applied, and the
live site was verified from GitHub's side on 2026-10-13 (served bytes match
`main`; the card renders market cells only). The pipeline monitor's first run
was healthy. Still waiting on the owner: the four-row stale-booking retirement
... — **done 2026-10-13 ([D-024](DECISIONS.md))**; still waiting: the CLV
migration sequence. Human traffic is
about one to four people a day (`research/traffic/HUMAN_TRAFFIC_BASELINE_2026-10-12.md`).
No new prediction model is built except under PRED-001.
Cosmetic, 2026-10-13: the country wash behind each fighter is now the real
flag image rather than a stripe of its colours.
**Fight Lab Phase 1 is live (T-080, merged 2026-10-13, verified on the live
site).** **T-083 answered:** the `fights` table matches UFCStats on UFC bouts
(73 of 74 fighters; the exception is a Contender Series card stored as a UFC
event, T-086). **T-084 and T-085 are live (2026-10-13):** every public UFC record
is counted from `fights` through `v_fighter_ufc_record`, and the movement chart
loads in about 0.2 s instead of 2. **T-086 is live (2026-10-15):** DWCS 10.3 is
out of the UFC tables and Galanti reads as a debut. Next: scraper round-data
integrity (fight 7349 lost its rounds in a full rescan). **Security, 2026-10-13 ([D-025](DECISIONS.md)):** browsers
could write the sportsbook list through a definer view; closed on production
the same day, then covered by T-087. Footage links (T-081) and expanded style
labels (T-082) stay queued.

**Security, 2026-10-14 (superseded 2026-10-15: T-088 is applied, D-028).** T-087 is merged and verified. T-088 was revised
to the owner's review (D-027) and rehearsed on production in rolled-back
transactions. The revision makes new tables private by default and leaves
existing reads unchanged. **The Card Brief signup had never worked** (T-089):
the fix ships with PR #71. Marketing email is now locked in code until double
opt-in exists (T-090).

**Next phase (owner, 2026-10-13): the first $100 of revenue.** The
commercial-readiness audit
([`research/commercial/COMMERCIAL_READINESS_AUDIT_2026-10-13.md`](../research/commercial/COMMERCIAL_READINESS_AUDIT_2026-10-13.md))
finds four blockers, none of them the model: there is almost no audience, alerts
cannot send, there is no lawful way to take money, and data rights are
unchecked. The most plausible first $100 is one business customer, not ten
subscribers. There is a three-week plan with a kill rule.

**Product position, since 2026-09-21 ([D-011](DECISIONS.md)):** Cannon Fight
Lab is a **UFC research and market-intelligence tool**, not a picks product. The
forecasting engine was removed from every forward-facing surface on the owner's
instruction, after testing failed to show its disagreement with the market was
worth acting on. The engine still runs, still writes its locked pre-fight record
before every bell, and is still graded in public on the Proof Center — it is
simply not shown on the card. The forward-facing product is **Card Lab**,
**Fight Lab**, **Market Lab** and **Factor Lab**, and the email is the **Cannon
Card Brief**. `tests/no-model-on-public-surfaces.test.js` holds the line.

Nothing in the research, snapshot, settlement or CLV pipeline changed with it.
Everything below this paragraph is about those, and is unaffected.

**Live baton:** CLV-001 is **FROZEN at v1.0.10** (frozen 2026-09-16T10:30:00Z;
Amendments 1–7 ratified same day; **Amendment 7 approved by Michael Cannon,
owner, 2026-09-16**). **CLV write mode is held shut while any amendment is
unratified** — a preflight condition, not a note. It no longer fires, and it
stays, because a gate deleted the moment it first goes green was never a gate. **Amendment 5 freezes the operational cutoff**: bout
1 takes the card's scheduled start, bouts 2..N take the exact completion of the
immediately previous bout — **those two cases, always**, with `bell_at` retained
as an audit field and never overriding them (5.1). The scored price is the
latest eligible sportsbook snapshot strictly before the cutoff. This is the **CFL closing-price proxy**,
never the exact sportsbook closing line — for later bouts it sits several
minutes before the bell, which is accepted and recorded per row. Capture stays
at **5 minutes through a live card under a hard credit ceiling**.
**Amendment 6 enforces the provenance rules per ROW**: a quote is usable because
that quote carries the §4 fields, never because the columns exist on the table;
R-07 is applied per quote against an immutable lock from `pre_fight_snapshots`;
the posted price must name and prove its source quote; the cutoff is stored and
hashed. **Amendment 7 makes settlement write-once**: an observation is written
once and every later run verifies it and writes nothing, aborting loudly on
drift. **Two of the five migrations are now APPLIED** (2026-09-19,
[D-009](DECISIONS.md)) — the `fight_odds` capture columns and
`add_bout_order_migration.sql`. **Publication is still shut** — 0 of 100
observations, 0 of 20 events.

**UFC 331 is the first card captured under the capture path.** At 15:49 UTC on
2026-09-19, 142 rows across 6 books landed with **118 carrying the full §4
provenance set** — the first CLV-eligible quotes CFL has recorded. Nothing is
scored and nothing is published; the capture gate and the publication gate stay
as separate as D-003 made them.

**It nearly did not happen, and the reason is worth keeping.** Every cadence
tier in `build/fetch-odds.js` gated on the wall clock (`min % cadence <
WAKE_INTERVAL_MIN`), which equals a cadence only if the `*/5` cron really fires
every five minutes. GitHub throttles it to a handful of deliveries a day at
arbitrary minutes — on the 19th they were :43, :30, :35 and :35, never inside
minutes 0–4 — so on a **card day** the job captured nothing at all. The gate now
measures elapsed time since our own last capture and falls back to the phase
test when that is unreadable. Same throttled wakes, **10 captures instead of 1**.

**This file does not own research truth.**
[`CFL_RESEARCH_STATE.md`](../CFL_RESEARCH_STATE.md) is authoritative for every
experiment, freeze, hash and verdict, and `tests/test_research_state.py` checks
it against the bytes on disk. This file summarises and links. Where the two
disagree, the research register wins and this file is the one that is wrong.

---

## The loop

```
Claude builds  →  writes HANDOFF.md  →  ChatGPT reviews  →  writes the next spec
      ↑                                                              │
      └──────────────────────────────────────────────────────────────┘
                       the owner appears only at an L3 gate
```

| file | what it is for |
|---|---|
| [`STATE.md`](STATE.md) | this file — current position, refreshed at every handoff |
| [`TASK_QUEUE.md`](TASK_QUEUE.md) | what is queued, who owns it, what level it is |
| [`DECISIONS.md`](DECISIONS.md) | append-only log of decisions and who made them — newest is **D-011**, taking the model off the public product |
| [`HANDOFF.md`](HANDOFF.md) | the live baton — newest entry at the top |
| [`CRITICAL_GATES.md`](CRITICAL_GATES.md) | the L0–L3 ladder and the closed L3 list |
| [`AUDIT_2026-09-18.md`](AUDIT_2026-09-18.md) | the read-only product audit — where the five workstreams actually stand |

Git history is the audit trail. These files are the working surface.

---

## Where the project is

### Prediction research is governed by PRED-001 — frozen 2026-10-12

Any new attempt to forecast winners follows
[`research/protocol/PREDICTION_RESEARCH_PROTOCOL.md`](../research/protocol/PREDICTION_RESEARCH_PROTOCOL.md).
Fights from **2025-01-01 on are sealed**: no fitting, tuning or feature choice
on them. The sealed 2025-01-01 to 2026-07-11 window (710 priced fights since
Amendment 1) gets one independent look per experiment and ten looks in total,
through `run_look` only. **Any claim needs a
prospective test**, and the dev-measured arithmetic says a 0.005 log-loss gain
over the market takes about 1,650 fights, roughly 3.4 years, to confirm. No
model has been built or trained under it yet. Computer vision is deferred.

### Monetization sprint — started 2026-09-21

**Items 1–5 done.** Item 5, Stripe, is built end to end and **cannot take a
penny** ([D-018](DECISIONS.md)). The whole lifecycle — signup, checkout,
webhook, activation, renewal, cancellation, expiry, failed payment, lapse,
resubscription — is driven by 39 offline tests and was verified against the real
database in a rolled-back transaction. No Stripe account exists, no price is
set, and all three `STRIPE_*` environment variables are unset, so both edge
functions fail closed.

**Three locks on the front door, in order of what actually holds:** the deployed
`stripe-checkout` function returns **503 `checkout_disabled` with T-054 and
T-048 named, before it authenticates the caller and before it reads any
config**; `pricing.html` ships the Subscribe button `disabled` **in the served
HTML**, not disabled by JS afterwards; and the page reads that state from
`entitlements.js::CHECKOUT_BLOCKERS` rather than holding an opinion of its own.
`.github/workflows/verify-billing-refusal.yml` posts to both live endpoints and
fails if either answers with anything but a refusal — a forged webhook signature
returning 200 is a failure. The agent environment's network policy blocks the
Supabase host, so that check runs in CI or not at all.

**Turning it on is [T-066](TASK_QUEUE.md) and is L3, owner only** — a price, a
Stripe account, three secrets, the blockers removed and the button enabled, in
one pull request where all of it shows in the diff.

**Item 4 done.** Entitlement is decided in Postgres
([D-017](DECISIONS.md)): `current_user_is_pro()` is the only thing that may
gate a Pro surface, and **nothing is gated yet** by design.

**A P0 was found and closed on the way**: the `profiles` UPDATE policy did not
pin `is_admin`, so any signed-in user could make themselves an admin and read
every `email_subscribers` row. Verified fixed as the `authenticated` role; a
sweep found no second instance.

**Items 1–3 done.** T-047 analytics ([D-014](DECISIONS.md)), T-046
matched-cohort everywhere ([D-015](DECISIONS.md)), movement charts
([D-016](DECISIONS.md)).

**The chart rule:** one fixed cohort for the whole window, asserted in JS and
not trusted from SQL; stepped, never interpolated; refused below three books;
cohort size always on screen. `v_fight_chart_series` is **single-fight only** —
22 ms for one fight, 4.6 s for twelve — so Market Lab has no sparkline and
card-wide charts are T-058.

**The order changed on 2026-09-21 ([D-019](DECISIONS.md)): no paywall before
there is a way to pay.** Free-vs-Pro enforcement used to sit immediately after
Stripe; it now sits behind the gates that make paying possible. A paywall in
front of a product with no checkout is a dead end for the member, and it
destroys `paywall_hit` as a measurement — the number means something when a
purchase is possible and nothing when it is not.

| # | step | whose | state |
|---|---|---|---|
| 1 | Stripe backbone (#44) | Claude | **done** |
| 2 | **T-054** privacy names the analytics processor | Owner + lawyer | blocked on legal |
| 3 | **T-048** Terms of Service exists | Owner + lawyer | blocked on legal |
| 4 | **T-067** set the price | Owner (L3) | not set |
| 5 | **T-068** Stripe account, product, secrets | Owner | no account connected |
| 6 | **T-069** checkout exercised in Stripe test mode | Claude | blocked on 4–5 |
| 7 | **T-061** apply the Free/Pro boundary | Claude | **moved here** |
| 8 | **T-066** turn checkout live | Owner (L3) | blocked on 2–7 |
| 9 | watchlists / movement alerts | Claude | **done** ([D-020](DECISIONS.md)) |

**Step 9 is done** ([D-020](DECISIONS.md)). Steps 2 through 6 are not Claude's
and step 7 is gated behind them, so **there is no unblocked build work left in
the sequence** — everything now waits on the legal and payment gates. Two
standing gates are unchanged: **T-049** before any affiliate link, **T-048** before live checkout.
Social automation stays behind payments.

**On the price:** the owner's stated default is ~$9.99–$11.99 monthly and
$79–$99 annually with a founding rate for the first cohort. **Recorded as a
preference, not set** — no number is configured, `STRIPE_PRICE_ID` is unset, and
`CRITICAL_GATES.md` item 7 keeps it with the owner.

**T-046 is done** ([D-015](DECISIONS.md)): every market horizon — first broad
capture, 24 hours, research forecast lock — reads one shared matched-cohort
intersection, refused below three books. The 24 h lookback D-012 shipped had the
same defect D-012 removed from the baseline; fixed, though no rendered figure
moved (worst 0.5 pts). `v_fight_market_at_lock` was materially wrong (5.2 pts)
and is rebuilt; `fight_week_views.sql` no longer defines it.

**T-047 is done** ([D-014](DECISIONS.md)): fifteen of nineteen funnel events
emit, into a `funnel_events` table CFL owns (`INSERT` only, no `SELECT` for
anyone) plus the Plausible that was already installed, name only. Nothing that
identifies a person is sent, and the emitter strips it rather than trusting the
call sites. **T-054** and **T-048** are the two **checkout blockers**: `privacy.html` does
not name Plausible, and no Terms page exists. Draft wording and the open legal
questions are in [`legal-review/PROPOSED_WORDING.md`](../legal-review/PROPOSED_WORDING.md),
deliberately outside production — no legal language was written into a live page
and no jurisdiction claim was invented.


### Recurring use — watchlists and alerts, 2026-09-21

Members can star fights and ask to be emailed when a price reaches their number
or a market moves past their threshold. [D-020](DECISIONS.md), T-070 / T-071.

**The rule the whole thing is built around: an alert must never fire from a
comparison CFL would refuse to print.** An email is a stronger claim than a
number on a page — the member did not go looking for it and may act on it at a
sportsbook — so the refusals are at least as strict as the display path's, every
one is **named** rather than silent, and nothing widens a cohort to produce an
alert.

**The matched-cohort methodology is preserved and extended.** A movement alert
stores the **fingerprint** of the cohort it fired over (an md5 of the sorted
matched book ids, not the count — one book leaving as another joins holds the
count still and moves the median). If the fingerprint or the baseline changes,
the alert **re-baselines and stays silent**: subtracting two medians over
different book sets is the D-012 error, measured at up to 12.7 points.

**A price and a move do not share a staleness rule.** A price is an offer
(120 min); a move is a historical fact (24 h). The first version used one
45-minute ceiling for both and made **0 of 79 fights alertable** — the feature
would have shipped permanently silent.

**Suppression:** a UNIQUE dedupe key claimed *before* the email is sent, one
email per member per run rather than one per alert, a cooldown, a daily cap, and
quiet hours that stay **off** until a time zone is collected rather than guessed.

**Email only.** `channel CHECK (channel IN ('email'))`, so SMS or push is a
migration and a decision, not a config change. **Nothing is gated**: the
Free/Pro split has one future home, `public.alert_quota()`.

**A P0-class grant defect was found and closed on the way**: `authenticated`
inherited **TRUNCATE** on three of the four new tables, which bypasses RLS
entirely. Two further faults made the suppression-memory trigger inert. All
three were found by checking behaviour after applying, not by reading the
migration.


### Market movement — settled 2026-09-21

Movement is measured over the **matched book cohort** — the sportsbooks quoting
at both ends — and refused below three of them. The baseline is the **first
broad CFL capture**, and it is never called an opening line.
[D-012](DECISIONS.md), `market_movement_views.sql`, `market.js`.

This supersedes the `open_p_a` baseline that shipped with the repositioning
hours earlier. That one disclosed its book count honestly and was still wrong:
22 of 79 fights had **one** sportsbook at CFL's earliest capture, the figure
overstated real movement by up to **12.7 points**, and three markets that had
not moved were reported as moving 3+. A caveat beside a wrong number does not
make it right.


### The public product, as of 2026-09-21

Nav: **Card Lab · Market Lab · Factor Lab · Proof Center** (+ More: Fighters,
Cardio Scores, Parlay Builder, Model Archive) + Pricing. The forecast is off
every forward-facing surface ([D-011](DECISIONS.md)); the Model Archive,
`predictor.html` and `props.html` keep every number behind an archive banner,
because a research site does not delete a failed test. `props.html` and the
Brief's subject line were two that got through the first pass
([D-013](DECISIONS.md)).

Written, not yet enforced: [`PRODUCT_BOUNDARY.md`](../PRODUCT_BOUNDARY.md) (Free
vs Pro) — every row in `entitlements.js::SURFACES` still carries
`enforced: false`, so **nothing on the site is behind a paywall**.
[`ANALYTICS_SCHEMA.md`](../ANALYTICS_SCHEMA.md) holds the nineteen funnel events
(T-047). **No paid tier is on sale, no price is set and no Stripe account is
connected**; the subscription machinery exists and is bolted shut
([D-018](DECISIONS.md)). No analytics vendor has been added beyond the Plausible
that was already installed.

Two member-facing billing surfaces changed with it, and both had a defect worth
naming. `pricing.html` was serving `<footer</div>` — broken markup live on
`main` — and `account.html` showed **every beta account holder as "Free"**,
because it read `profiles.tier` alone and during beta `tier` is `'free'` for
everyone while `beta_premium` is what makes them premium. It now reads
`v_my_billing` and phrases the state through `billing-lifecycle.js::describe`,
so the account page and the entitlement cannot disagree.

### Research

| line | state | see |
|---|---|---|
| DUR-001 — does PROP-0001@v1 beat the totals market? | collecting | [register](../CFL_RESEARCH_STATE.md) |
| DUR-002 — the same question for the uncalibrated hazard | **collecting** since 2026-09-16 — 48 rows on 12 fights | [register](../CFL_RESEARCH_STATE.md) |
| PROP-0001 | frozen, serving locks | [register](../CFL_RESEARCH_STATE.md) |

**The duration model is read-only.** Development on it is finished; both
experiments run untouched until their evaluation points.

### CLV — the active line

[`research/clv/CLV_MEASUREMENT_PROTOCOL.md`](../research/clv/CLV_MEASUREMENT_PROTOCOL.md)
is **frozen at v1.0.10**. It is a measurement protocol, not a model experiment —
no hypothesis, no challenger, no verdict — so it lives outside the DUR register.

Three gates, deliberately separate:

| | state |
|---|---|
| capturing raw market quotes | **running** — does not wait for anything |
| computing a CLV statistic | **open** since the freeze — and it computes nothing, see below |
| putting a CLV number on a surface | **shut** — 0 of 100 observations, 0 of 20 events |

**The first dry run**
([`DRY_RUN_2026-09-16.md`](../research/clv/DRY_RUN_2026-09-16.md)) scored **0 of
47** eligible rows, every one at `no_scheduled_start`. Nothing on a settled card
can ever score: the freshest two-sided sportsbook quote on any past card was
captured **157.8 hours** before it, against a frozen 45-minute limit, and
near-card capture was an aggregate (all epoch-stamped) plus a prediction market,
both excluded by kind.

**That report carried an error, corrected at the top of it.** It said the
scheduled-start mechanism did not exist. It does — `fight_start_estimates` and
`v_fight_start_best`, from `dur001_migration.sql`, collecting since 2026-09-14
and already resolving `provider_commence` for 16 future fights. The 47 rows fail
because the ledger started after those cards, not because the field is missing.
One card of waiting, not a build.

**What shipped 2026-09-16, and what it needs:**

| | state |
|---|---|
| Q-02 eligible book list, ten sportsbooks | **frozen**, Amendment 2 (a) |
| the event-flow close reference, per fight | **frozen**, Amendment 3 |
| the late pre-fight closing-price proxy + lead-time reporting | **frozen**, Amendment 4 |
| a pre-card price is recognised, never scored | **frozen**, Amendment 4.1 |
| the operational cutoff (scheduled start / previous-bout completion) | **frozen**, Amendment 5 |
| no bell override; cutoff ≠ start; corrections by `observed_at` | **frozen**, Amendment 5.1 |
| the free allowance is hard-coded, env cannot widen it | **frozen**, Amendment 4.2 |
| month-to-date spend counted from our own ledger, not the provider's balance | **fixed** |
| all four migrations genuinely re-runnable (DO-block guards) | **fixed**, 8 static + 2 live-SQL tests |
| 5-minute live capture under a hard credit governor | **written**, verified offline |
| the three ledgers are append-only, trigger-enforced | **written, UNAPPLIED** |
| `fight_odds` capture columns, mirroring `prop_odds` | **written, UNAPPLIED** |
| event-flow cadence in `build/fetch-odds.js` | **written**, verified offline, degrades if un-migrated |
| `fight_bout_order` + `fight_bout_completions` + `v_clv_close_reference` | **written, UNAPPLIED** |
| both ledgers unconstrained by history — nothing unique on the *value* | **fixed**, 3 tests |
| the running order resolves as a **complete card**, not per fight | **fixed**, 9 tests |
| the 20-event floor counts `event_id`, never `event_date` | **fixed**, 5 tests |
| `score_row` refuses a cutoff basis this version does not permit | **fixed**, 4 tests |
| eligibility is a property of the ROW, not of the schema | **fixed**, 7 tests |
| R-07 applied per quote, against an immutable lock | **fixed**, 14 tests |
| the posted price names and proves its source quote | **fixed**, 9 tests |
| the cutoff is stored on the row and inside the hash | **fixed**, 6 tests |
| bout 1's cutoff comes from bout 1's own schedule | **fixed**, 4 live-SQL tests |
| `fight_odds` observation fields immutable by trigger | **written, UNAPPLIED**, 9 live-SQL tests |
| settlement is write-once; re-runs verify and write nothing | **fixed**, 13 tests |
| the first write is an atomic compare-and-set, not a PATCH by id | **fixed**, 2 live-SQL tests |
| the linked publish quote must predate publication | **fixed**, 4 tests |
| an unratified amendment holds write mode shut | **fixed**, 9 tests |
| the lock is the EDGE's publication, never the model pick's | **fixed**, 11 tests + 4 live-SQL |
| the machine mirror cannot drift back to the superseded rule | **fixed**, 6 tests |
| `edge_model_edge_id` + `edge_published_at` required BOTH ways in SQL | **fixed**, 3 live-SQL tests |
| a snapshot names WHICH edge it froze (`edge_model_edge_id`) | **written, UNAPPLIED**, 9 tests |
| ambiguous edge identity scores nothing | **fixed**, included above |
| `model_edges` CLV-001 result columns | **written, UNAPPLIED** — last to apply |

**Amendment 3 in one line:** the card's published start belongs to bout 1 and
nobody else — applying it to all thirteen would have marked every quote after
the first bell as in-play for twelve of them.

**Amendment 4 in one line:** the benchmark is a *proxy*, captured every 5
minutes through a live card under a hard credit ceiling, with its lead time
recorded on every row.

**Amendment 4.1 in one line:** and "pre-card" does not count as "late" — a quote
before the card began is safely pre-fight and hours early on a late bout, so it
is recognised (`only_pre_card_price`) and never scored.

**Amendment 7 in one line:** an observation is written once and thereafter only
checked — and a snapshot has to say which publication it froze, not merely one
that looks like it.

**Amendment 6 in one line:** every provenance rule already written down is now
enforced on the ROW rather than assumed from the shape of the table — and §5 no
longer says freezing opens the publication gate.

**Amendment 5 in one line, and it supersedes 4.2:** the previous bout's
completion is *both* the next fight's scoring cutoff and its capture trigger. It
precedes the bell by the walkout interval — accepted, because it is the most
consistent, observable and reproducible cutoff available, and because waiting
for a confirmed bell means scoring nothing.

**Scoring cutoffs:** `scheduled_first_bout` (bout 1) and
`previous_bout_completion` (bouts 2..N) — exactly those.
`card_scheduled_start` stays reported and never scored; `bell_at` is an audit
field, and scoring against real bells would be a **new protocol version**.

**The cutoff is not a claim about when a fight started.**
`fight_odds.bout_started_at` and `is_live` are filled only by a confirmed bell;
the frozen cutoff lives in its own column, `proxy_cutoff_at`. Scoring excludes
quotes at or after the cutoff directly rather than manufacturing a liveness
fact.

**History must never constrain what can be observed next.** Both event-flow
ledgers are observation ledgers: nothing is unique on the *value* (a bout order,
a completion instant), only one statement per source per instant. A card
reordered back to a position it held before, or a completion corrected to an
instant already seen, is a truthful new observation and has to be recordable.

**The running order is a COMPLETE CARD observation.** Event Flow appends the
whole UFCStats card at one `observed_at`, so both `v_clv_close_reference` and
`build/fetch-odds.js` resolve the latest observation **as a unit**. Resolving the
latest row per *fight* would leave a scratched booking's old position alive —
two current bout 1s, a wrong `is_first_bout`, and a previous-bout lookup into a
dead booking. Older rows stay in the ledger as history; nothing is erased.

**The 20-event floor counts `event_id`.** The UFC runs two cards on one date
regularly, so counting `event_date` would open the gate on 19 real events. A
scored row with no `event_id` is warned about and never counted.

**Eligibility is a property of the ROW.** The capture migration makes the §4
fields *recordable*; it does not make any row carry them, and the 110,032 rows
captured before it will carry NULL forever — correctly. A quote scores only if
that quote holds `source_event_id`, `feed_version`, `opponent_fighter_id`,
`provider_last_update`, `retrieved_at`, `market_status` and `raw`. Present means
populated: an empty string and an empty jsonb record nothing.

**R-07 is `forecast_locked_at < close_quoted_at`, per quote.** A forecast locked
at 9:28 cannot be scored against a 9:20 book quote even though the cutoff is
9:30 — that price was on the screen before the forecast existed. The lock comes
from `pre_fight_snapshots`, matched to *this edge* by side + bet fighter + price,
because `model_edges.published_at` is mutable. The effective lock is the **later**
of the two, so an edited `published_at` can only cost observations.

**The posted price must name its source quote.** `clv_publish_quote_id` points at
the exact `fight_odds` row, and the scorer verifies rather than trusts it — same
price, same corners, same provider market, credible instant, full provenance.
Historical edges have no link and are never given a fabricated one.

**The cutoff is stored and hashed.** `clv_cutoff_at`, plus the cutoff, the lock
and the publish quote id inside the hashed artifact: a consensus is a set of
prices *selected by* a cutoff, so hashing the prices alone leaves the selection
rule outside the integrity check.

**An amendment written is not an amendment approved.** Amendment 7 is
implemented on the branch and marked PROPOSED in both copies —
`approved_by: null`, `last_ratified_version: 1.0.9`, and a ⚠ block at the top of
its markdown. `preflight` refuses write mode while any amendment is in that
state. Reporting is unaffected: a dry run against a proposed amendment is how
the owner sees what they are being asked to approve.

**The lock is the EDGE's publication instant, never the model pick's.**
`pre_fight_snapshots.engine_published_at` is `model_picks.published_at` — a
different record, published earlier: the engine posts a pick, and the edge
derived from it appears later, once the price has moved far enough to flag one.
Reading the pick's instant as the edge's placed the lock early and admitted
quotes from before the edge existed. `edge_published_at` is added beside
`edge_model_edge_id` (both required together) and written by the snapshotter.
Historical snapshots fall back to `snapshot_at` only — later than publication,
therefore conservative, and labelled as a fallback on the row — and never to
`engine_published_at`, which stays as provenance for the main model prediction.

**The machine mirror is the copy a program reads.** `protocol.json` twice kept
a superseded rule after the markdown and the code had moved on — most recently
`forecast_lock.instant_within_snapshot` still saying *"engine_published_at,
falling back to snapshot_at"*. Corrected, and `tests/test_clv_protocol.py` now
pins the mirror against the module's own constants so the two cannot be fixed
independently and disagree again.

**Amendment 7 is ratified.** Approved substance: *a scored CLV-001 observation is
permanent; later runs may verify it but never overwrite it, and a genuine
correction is a new auditable superseding record rather than a mutation of the
original.* The superseding **mechanism** is deliberately not designed yet —
nothing has been scored, so there is nothing to correct, and the half that
cannot wait is guaranteed: nothing overwrites an observation, so whatever the
correction ledger turns out to be, it inherits an intact record.

**Settlement is write-once.** A scored observation is written once and never
again: a later run re-scores it only to CHECK it, field by field, and PATCHes
nothing either way. `clv_scored_at` is never refreshed. Drift — the stored row
no longer reproducing — aborts the whole run loudly rather than being quietly
overwritten, because a PATCH at that moment is the one thing that would make the
disagreement disappear. A row scored under a different protocol version is never
touched. The first write is an atomic compare-and-set —
`id = X AND clv_scored_at IS NULL`, exactly one row expected — because the
freshness read and the write are separate round trips and two overlapping
settlers could otherwise both call a row fresh. Zero rows back means somebody
else won: the settler verifies what they wrote and never writes over it.

**The publish quote must predate publication.** A row can carry the right price,
corners, market and a credible instant and still have been captured *after* the
edge was published — a later quote that agrees with the posted price, not its
source. A book that has not moved for an hour leaves several such rows.

**A snapshot must name WHICH publication it froze.** Side + bet fighter + price
is a cross-check, not an identity — one fight can be republished with all three
the same, and `snapshot_predictions.py` keeps only the latest of several live
edges per fight. `pre_fight_snapshots.edge_model_edge_id` fixes that and the
snapshotter now writes it (probing for the column, so the migration needs no
matching deploy). Where it is absent the tuple must be unique among the fight's
live edges; two matches, or a cohort never established, is
`ambiguous_edge_identity` and scores nothing.

**Corrections resolve by observation.** `fight_bout_completions` is append-only,
so a correction is a new row — and it usually moves the instant *earlier*. The
view takes `observed_at DESC, id DESC`, so a correction from 9:31 to 9:30
resolves to 9:30. Unscorable states are told apart: `no_previous_bout_completion`
(record one completion and the captured snapshots become scorable),
`only_pre_card_price`, `no_scheduled_start`.

**Every scored row preserves** its cutoff timestamp, cutoff basis, selected quote
timestamp, lead time to the cutoff (plus a flag saying the cutoff precedes the
bell), source quote IDs and consensus provenance, and its protocol version. The
storage constraint requires all of them.

**If reliable bell timestamps arrive that is a NEW protocol version** — rows
scored under this one are never retroactively reinterpreted.

**What the proxy may be called:** the *CFL closing-price proxy* (long form,
*late pre-fight closing-price proxy*). **Never the exact sportsbook closing
line.**

No CLV statistic was computed, and none is computable until a card is captured
under the new path. Nothing renders CLV today; `track-record.html` carries a
placeholder. Legacy `clv_pp` settlement continues on its cron, untouched —
bookkeeping under the old convention, never labelled CLV.

### Product — audited 2026-09-18

A read-only audit of the five active workstreams is at
[`AUDIT_2026-09-18.md`](AUDIT_2026-09-18.md). Nothing was changed to produce
it. Three findings are load-bearing:

1. **Four public claims on `index.html` contradict artifacts in this
   repository** — most seriously "value flags graded at real closing prices",
   which is the claim CLV-001 exists to withhold, and which ships in every
   social unfurl. **Resolved 2026-09-19** under [D-010](DECISIONS.md): all four
   are off the page (T-020, done).
2. **The test suite ran nowhere — fixed.** 624 tests, 4,567 subtests and the
   Node suites guard the frozen hashes, the CLV gate, the proof-gate separation
   and DUR-002's conformance guarantee. All passed, and nothing pulled them.
   **T-010 is merged** (`4f9d4a8`), so every PR is now checked. `cfl_engine/
   requirements.txt` is still unpinned — T-011.
3. **`edges.js` publishes factor strengths with no artifact.** Record claims
   60–72% and measures 55.1% market-even (CI 46.8–63.3); takedown defence
   claims 52–56% and measures 49.3% (CI 43.7–55.0); age, retired in May, is the
   only `real` verdict. **Neither of the first two is yet an exact test of the
   shipped rule** — `factor-rates.json` applies no `willHaveWrestling()` gate
   and bands the raw rather than the smoothed record gap. **The exact
   measurement is owned by the factor-evidence workstream (FE-001), not by this
   line**; T-024 and T-025 sit with it. `computeEdges` has no production
   consumer, but `edges.html` still publishes the ranges as **Active**, so the
   correction is still owed — just not from here.

The trust pages keep their split by owner direction of 2026-09-18:
`track-record.html` is results and history, `proof.html` is evidence, method,
provenance and the publication gates.

### Where the work moves next

Stated in the research register, in priority order:

1. **Market / closing-price capture and CLV** — the biggest statistical
   dependency for showing CFL has an economically meaningful edge. *Active.*
2. Customer monetisation.
3. The win-probability engine.

### Open owner decisions

**DUR-001 amendments.** Nine held clauses — (a) (b) (c) (d) (e) (f) (g) (j) (k)
— remain PROPOSED and each needs an individual vote on its actual clause text.
They are explicitly *not* approved en bloc. Split by risk in the register: six
change data eligibility, scoring, model behaviour or interpretation and get
higher scrutiny; three are governance and monitoring only.

**Owner attribution (T-009).** The governance records name the owner two ways —
"Reed Cannon" and "Michael Cannon". Nothing has been normalised: [D-005](DECISIONS.md)
records Q-14's ratifier exactly as `protocol.json` has it, and D-004 still reads as
written. L3, blocked on the owner; the fix is a new decision entry, never an edit.

**The bout-completions L3 is resolved as a blocker and open as an improvement.**
[`L3_ESCALATION_2026-09-16_bout_completions.md`](../research/clv/L3_ESCALATION_2026-09-16_bout_completions.md).
Amendment 4's tier 4 removed the dependency; completions now buy **lead-time
precision**, not the metric. Doing nothing costs precision, not coverage.
Nothing has been bought, priced or enabled.

**Migration status, corrected 2026-09-19.** (1) below is **APPLIED**, as is
`add_bout_order_migration.sql`, which adds `fights.is_active` and `bout_order` —
two columns `cfl.orderCard` in `_shared.js` had been reading for months against
a schema that did not have them. (2) and (3) are **still unapplied**, and (2)
was deliberately held on the 19th: it creates `odds_api_usage` **empty**, and an
empty ledger reads as *"0 spent, 500 remaining"*, which is false and would send
the credit governor to its finest rung on a wrong premise. Seed it first —
**T-029**.

**Three CLV-001 migrations are written, and the order matters.**
All additive-only — no DROP, no DELETE, no destructive UPDATE, no existing
trigger changed — and all filed outside the repo root so the "apply root `*.sql`"
habit cannot pick them up. None touches `v_fight_start_best`, which lives in a
frozen file and serves DUR-001.

1. [`proposed_2026-09-16_fight_odds_capture.sql`](../research/clv/proposed_2026-09-16_fight_odds_capture.sql)
   — **first.** Ten capture columns on `fight_odds`, copied name-for-name from
   `prop_odds`, which has carried them since DUR-001. Every quote captured before
   this lands is permanently unscorable, so the cost of waiting is measured in
   cards.
2. [`proposed_2026-09-16_event_flow.sql`](../research/clv/proposed_2026-09-16_event_flow.sql)
   — **second.** The running-order and bout-completion ledgers, plus CLV-001's
   own `v_clv_close_reference`. Both tables land empty; nothing backfills them.
3. [`proposed_2026-09-16_clv001_columns.sql`](../research/clv/proposed_2026-09-16_clv001_columns.sql)
   — **last, and only when there is something to write into it.** Nothing is
   computable until a card has been captured under (1) and (2).

**A fifth migration adds one column**,
[`proposed_2026-09-16_snapshot_edge_identity.sql`](../research/clv/proposed_2026-09-16_snapshot_edge_identity.sql)
— `pre_fight_snapshots.edge_model_edge_id`, so a snapshot names the edge it
froze. Additive, order-independent, and it cannot be backfilled, so the sooner
it lands the sooner snapshots stop being ambiguous.

**Every `fight_odds` writer is inventoried, and the one conflict is retired** —
[`FIGHT_ODDS_WRITER_INVENTORY.md`](../research/clv/FIGHT_ODDS_WRITER_INVENTORY.md),
read-only across all five repositories on the account.
`cage-metrics-odds-scrapper`'s `backfill_odds.py` deleted opener/closer rows
before re-inserting them, which an append-only table cannot allow. **Retired by
owner decision (D-004)** and **merged to `cage-metrics-odds-scrapper@af54180`
on 2026-09-17** (PR #1): it prints a notice and exits non-zero, holds
no write verb, deleted nothing, and nothing automated ever invoked it. Seven
other write sites are compatible, and the four UPDATE sites touch only
`is_opener` / `is_closer` — independent confirmation that the trigger's
whitelist is the right cut. **The immutability migration now has no known
repository-based writer conflict**; what a grep cannot see (a SQL editor
session, a Railway console) is why its loud failure still matters, and why it
should land between cards. `cage-metrics-odds-scrapper` has been added to
`CLAUDE.md`'s related-repos list, where it had been missing.

**A fourth migration is written, and it is the one that is NOT additive.**
[`proposed_2026-09-16_fight_odds_immutability.sql`](../research/clv/proposed_2026-09-16_fight_odds_immutability.sql)
makes `fight_odds` observation fields immutable by trigger (R-01) — DELETE and
TRUNCATE refused outright, UPDATE refused for anything but the derived
`is_opener` / `is_closer` flags the legacy closer promotion maintains. It adds
triggers to a table already being written to, so it changes what an existing
writer may do, and is filed separately to be read on its own terms. Apply it
**second**, after the capture columns. Any writer to `fight_odds` outside this
repo must be inventoried first.

**The odds cadence changed with them.** `odds.yml` now wakes every **5 minutes**
and `shouldCaptureNow()` gates each wake: 5 minutes while a card is **in flow**
(budget permitting), hourly on a card day, once daily otherwise.

**Five minutes is a target; the ceiling is a governor.** A card at 5-minute
cadence costs ~123 credits and the measured rate is 3.7 events a month, 6 in the
busiest — enough to break a 500-credit allowance outright. So before each call
the job reads the provider's own `x-requests-remaining` header (persisted in
`odds_api_usage`), counts the cards still to come, reserves each one's floor
cost, and takes the finest rung of 5 → 10 → 15 → 30 that fits. Below a hard floor
it stops. `FORCE` overrides the cadence, never the ceiling.
`build/test-fetch-odds.js` walks months of 1 to 8 cards and asserts none exceeds
the allowance. Degrading to 30 minutes still clears the frozen 45-minute
staleness limit, so the governor costs **lead time, never correctness**.
**No paid tier without an L3.**

All five original CLV L3 questions (Q-05, Q-06, Q-07, Q-08, Q-11) are resolved
and recorded, along with Q-12, Q-13 and Q-14, and Q-02's list is frozen.

### Measurement integrity

**T-027 — closed 2026-09-18, corrected numbers published.**
`build/factor-rates.js` paged with `.range()` and no `.order()`, so pages
overlapped and skipped and the Factor Lab scored 869 market-even fights where
the real cohort is 1,220 — on an identical 8,739-fight denominator. Fixed with
keyset paging, re-run manually, compared, and published under
[D-008](DECISIONS.md) at `f40fd27c`. Seven verdicts moved, one downward. The
artifact shipped is byte-verified against the validation run
([`research/factors/T-027_PAGINATION.md`](../research/factors/T-027_PAGINATION.md)).

**The corrected run is in, and it confirms the diagnosis.** Run manually
2026-09-18: `market_even_cohort` 869 → **1,220**, which is exactly FE-001's
independent figure, while the `fights_scored` control held at 8,739. **7
verdicts moved** (one of them down), 28 buckets gained 30–40% sample. Nothing
was published. Full table in the document above.

**Two factors now survive market control, and they are not interchangeable.**
Age, and the Factor Lab's `ufc_record` — the **raw UFC** win-loss gap, ~58% on
the corrected cohort. `edges.js`'s record factor is a *different* measurement
(Laplace-smoothed, whole-career professional) that FE-001 put at ~50.2%, and it
**remains unsupported**. The publication PR states that distinction on
`stats.html`, `edges.html` and `methodology.html`, corrects `CLAUDE.md`'s "only
age" line, and adds `tests/record-factors-distinct.test.js` to stop the two
collapsing back into one generic "Record" claim.

**Age stays retired.** A standalone base rate says nothing about incremental
value over the engine's 49 covariates, and nothing here reinstates it.

**Open, and the next product question:** `edges.js`'s record and takedown-defence
heuristics are still shipped and still unsupported. FE-001 put the record factor
at ~50.2% market-even and takedown defence on the line. Nothing in T-027
validates either — what to do about them (retire, restate, or leave with the
caveat) has not been decided.

**The publication gate stays shut, and that is what made the correction
reviewable.**
`prerender.yml` used to regenerate and commit `factor-rates.json` every six
hours, so merging the fix would have republished every affected verdict
unattended. It no longer does: regeneration moved to a manual workflow that runs
under `contents: read` and commits nothing. So `factor-rates.json` now goes
stale until someone refreshes it on purpose, and publishing a corrected run is a
deliberate commit — gate #8, still the owner's, but no longer something a merge
can do by accident.

### Site

Plain static HTML/CSS/JS on GitHub Pages; `main` deploys on push. No bundler.
One Node build step (prerender: stubs, sitemap, feed) runs on a 6-hour cron;
the Factor Lab is no longer part of it. Nothing
on the card is gated in the frontend during beta.

**The homepage is the card, and it claims no edge — shipped 2026-09-19 on
UFC 331 night** (T-020 + T-021, [D-010](DECISIONS.md)). The hero names the
current event ("*UFC 331: Van vs. Pantoja 2* — Model vs Market"), the rail
counts what the backend holds (fights, forecasts locked and since when,
sportsbook lines with book range and quote age, big disagreements) and lists
the three widest gaps. Every fight row shows the model's number and the
**sportsbooks-only vig-free** market number (`v_fight_market_vigfree`, book
count and age on the cell, "stale" past three hours on a fight day) — the
15-point suppression that hid real lines is gone from `index.html` and
`event.html` — and the third cell is "Difference: N pts · CFL higher /
market higher / mostly agree", never "Edge". The Value badge, the Value sort,
the parlay strip and the "+N% model over market" figure are gone; the four
contradicted claims from the audit are gone from the meta, hero, track note
and how-to steps; the live record is described and linked, never numbered
beside the simulation (D-007). `tests/model-vs-market.test.js` guards it.
`Verify live site` (`.github/workflows/verify-live.yml`, manual, read-only)
compares served bytes with the checkout and loads the live page in a browser.
**Not shipped:** the rest of `fight-week-v2`, `revenue/trust-funnel-v1`, the
email modal — T-033 to T-035.

**The homepage headline is one record as of 2026-09-18** (T-026,
[D-007](DECISIONS.md), PR #23 at `b1bc881a`). It was computed over the live feed
and the history replay pooled together; it is now the **replay** record only,
matching the `(simulated)` label beside it, and **the published figure moved as
a result**. The live record stays on the Proof Center at its real size under its
own `TOO EARLY` chip until it can stand alone. The arithmetic lives in
`proof-gates.js::headlineFromPicks`, behind the assertion, so the page cannot go
back to computing its own headline — and that assertion now fails closed: a
graded row whose `source` resolves to no record stops the number rather than
being waved past the gate and counted anyway.

**The UFC 331 card is reconciled, 2026-09-19.** UFC removed Moicano–Ortega
(fight 47328); `fights` still carried it, so the card read 13 where the real one
is 12. It is now `is_active = false` — the **only** retired row in the database —
and `cfl.orderCard` drops it with no frontend change. Nothing was deleted: its
snapshot, its model pick and all 40 captured quotes stand, because a prediction
published against a bout later cancelled *was* published. Retired means "not on
the current card", never "did not happen". Doing it by hand is the stopgap;
`STALE_BOOKING_LIFECYCLE.md` §1 wants it falling out of Event Flow's own
`stale_fights` — **T-032**, behind **T-030**.

**T-021 has a concrete, measured case as of 2026-09-19** — found on the live UFC
331 card, documented in [`TASK_QUEUE.md`](TASK_QUEUE.md). `index.html` blanks the
market cell whenever the model sits more than 15 points above the market, then
reports that to the user as *"no consensus line yet"*. The data was verified
healthy **as `anon`**: 8 bookmakers, 235 ms, fresh. So the page hid a real price
and gave a false reason, on 3 of 12 bouts including the main event — and only
ever in the direction that flatters the model. Meanwhile gaps of 4 to 15 points
**ship as green edge percentages** ("+10% model over market"), which is the thing
`CLAUDE.md`'s first rule prohibits and Q-14 explicitly did not touch. Direction
approved: always show the line, remove every edge percentage, replace with
neutral language. Not shipped in the first pass because `value` also drives the
`Value alert` badge and the Value sort — removing the suppression alone would
start touting a +502 underdog at +33.7. **Shipped later the same night with all
three pieces moved together** — see "Site" below and [D-010](DECISIONS.md).

**Trust UX shipped 2026-09-18** (T-022 / T-023, [D-006](DECISIONS.md), PR #25 at
`e91a7da`). The Proof Center is reachable from the nav and footer rather than
from one line inside `track-record.html`. The per-fight bullets are headed
*"What stands out in this matchup"* and carry a line saying they are matchup
context, not the model's reasoning — they come from `fight-insights.js`, an
independent heuristic, and nothing in that file feeds the engine that produces
the percentage.

### The pre-fight record now has a dead man's handle — 2026-10-05

**Two writers put CFL's view on record before every bell. Both had failed in
silence, and both times a person found it weeks later.**

| writer | what happened | cost |
|---|---|---|
| `predictions` (cfl-snapshotter, Railway) | The cron schedule had **never been set**. The service deployed, built cleanly, and ran zero times. Last write 2026-08-03; five batches in five months. | every card from August on |
| `pre_fight_snapshots` (`snapshot.yml`) | The guard round the per-fight loop caught `Exception`; the thing it had to catch was `SystemExit`, which inherits `BaseException`. | **UFC Fight Night: Rosas Jr. vs. Barcelos, 2026-09-26 — 13 fights, 0 rows, permanently.** The table rejects UPDATE and DELETE for every role, so there is no repair after the bell. |

A green build and an empty table look identical from outside. That is now a
build failure and a GitHub issue.

**`cfl-snapshotter` runs again, and the fix was not the one the symptom
suggested.** The reported symptom was "it won't run — the container exits
instantly with no output". That was never a crash: a Railway cron service only
executes on its schedule, the schedule was Friday, and the redeploy was Monday.
The real defects were latent and three deep — the script never called
`process.exit` on success, and under Railway's cron contract a run that does not
exit causes **every later run to be skipped**, so the first Friday would have
hung and nothing would ever have run again; `engines.node` said `>=20` while a
floating `^2.39.0` on `@supabase/supabase-js` had quietly started requiring a
native WebSocket (Node 22); and the whole thing was undiagnosable because it
printed nothing before its first query. All three are fixed, the dependency is
pinned to `~2.117.2` so a minor release cannot break an unattended cron again,
and `test/exit-contract.test.js` spawns the real script against a client that
holds the event loop open and fails if it has to be killed. Verified live:
**12 predictions written for UFC Fight Night: Allen vs. Duncan**, node v22.23.2,
clean exit, cron restored to `0 18 * * 5`.

**The dead man.** `build/check-pre-fight-coverage.js` plus
`.github/workflows/dead-man.yml`, three positions a day straddling both
deadlines. Each writer's deadline is an **absolute instant derived from the card
date** — the pre-fight record at the date boundary, the model picks three hours
earlier — so it does not matter which minute GitHub delivers a run on. The
verdict ladder is `dark` (0 rows, breach) / `thin` (under half the card, breach,
because that shape is a run that died part-way) / `partial` (noted, **not** a
breach: 14 of 15 is what a healthy card looks like, and an alarm that fires on
every card gets filtered to a folder) / `covered` / `pending`.

**It speaks on two channels that already work.** `RESEND_API_KEY` is unset
(T-074), and a watchdog whose only channel is an unset secret has the defect it
was built to catch. So a breach opens a labelled GitHub issue — one per writer
per card, keyed by a hidden marker, never one per run, and **closed
automatically when the record appears** — and reddens the build. It also treats
**"I could not look" as a failure**: no key, a failed query, zero visible cards,
or a read at PostgREST's 1000-row page cap all exit non-zero, because "nothing is
wrong" and "I never looked" are the two things it exists to tell apart.

**What it cannot see is its own silence**, and that is said in the file rather
than papered over: if GitHub throttles the schedule or disables it after 60 days
of repository inactivity, nothing shouts. It reports the gap between its own
recent runs so a run that *does* land names the hole; a real fix needs an
observer outside GitHub (**T-076**). 35 offline tests, including the September 26
card as a fixture.

---

**Scope narrowed by owner decision, 2026-10-05 ([D-021](DECISIONS.md)).** Fixing
`cfl-snapshotter` surfaced that its cron is `0 18 * * 5` — Friday only — so a card
on any other weekday is never reached. Measured: **125 of 128 cards since
2024-01-01 were Saturdays (97.7%)**; the other three were one Sunday, one Tuesday
and one Friday. The owner chose to accept the gap rather than widen the cron,
because `predictions` has **no public consumer** — nothing on any page reads it,
and `closing_odds_american` is NULL in all 72 rows of all six batches ever
written. **T-077 stays open at `proposed`: deferred, not refused.**

That choice *required* the watchdog change that shipped with it. Left alone the
check would have reported every midweek card `dark` — breach, issue, red build —
forever, with nothing anybody could do. An alarm nobody can act on is one people
learn to skip, and that cost would have landed on the Saturday cards. So each
writer now declares `reachableWeekdays` and there is a fifth status,
`out_of_schedule`. **Narrowed, not silenced:** the check is still computed, still
printed with its own tag, still in the JSON, and gets its own heading in the step
summary, because the argument for not alarming is that the gap stays visible.
`pre_fight_snapshots` declares **no** scope — `snapshot.yml` is daily and is the
writer the hard rule is about — and a test asserts that narrowing one writer did
not quiet the other.

### CI — the tripwires are now pulled automatically

**`.github/workflows/tests.yml` runs the whole suite on every push and pull
request** (T-010, 2026-09-18). Before it, seventeen test modules existed and no
workflow ran any of them — the only test invoked anywhere was one `unittest`
module inside `event-flow.yml`. Everything passed; nothing was checking. For the
frozen-file hash check, the CLV publication gate, the L3 gate and
`test_lock_prop0002.py`'s conformance proof, that is the difference between a
guard and a note.

`pytest` runs from the **repo root**, not `tests/`: 624 Python tests, not the 168
under `tests/` alone. The other 456 are `cfl_engine/` and `research/` — the
frozen model path, the CLV-001 scorer, the integrity checks. Two jobs, Python and
Node, so a failure names its suite.

No secret is passed and none is needed, which is what lets it run as
`contents: read` and stay safe on fork pull requests. Two suites are worth
knowing precisely: `test_sql_behaviour.py` builds its own throwaway Postgres with
`initdb` and tears it down, and one test in `cfl_engine/dur001/test_dur001.py`
talks to the **production** Supabase management API, gated on
`SUPABASE_ACCESS_TOKEN`. It skips here and **must keep skipping** — adding a
secret to this workflow would make every fork pull request a production write.

**Residual gap: the engine dependencies are not pinned.** `pytest` is pinned
exactly; `cfl_engine/requirements.txt` is `>=` ranges, so the job can still
redden on an upstream release. Pinning it is a change to the engine's manifest,
not to CI. Queued as **T-011**. Audit:
[`reviews/2026-09-18-claude-ci-audit.md`](reviews/2026-09-18-claude-ci-audit.md).

---

## Refreshing this file

Whoever writes a handoff updates this file in the same commit, and moves the
date. A `STATE.md` that lags the handoff is worse than no `STATE.md`, because
the next reader trusts it.

Keep it to one screen. Detail belongs in the register, the queue, or the
handoff — not here.
