# Commercial readiness audit — 2026-12-14

Supersedes [`research/commercial/COMMERCIAL_READINESS_AUDIT_2026-10-13.md`](research/commercial/COMMERCIAL_READINESS_AUDIT_2026-10-13.md)
as the current picture. That file stays as the record of what was true in October.

**How to read this.** Every finding is marked **VERIFIED** (checked against the
live site, the live database's public interface, or a workflow log on
2026-12-14) or **NOT VERIFIED** (taken from repository notes, or not checkable
this session). Nothing here was merged, deployed or applied to production.

## The plain verdict

Cannon Fight Lab cannot take a payment today, and the reasons are not
engineering. In order of how hard they are to move:

1. **Almost nobody is there to buy.** 26 engaged human sessions in the last 30
   days; one person started the newsletter form; none finished.
2. **The right to resell the data is unsettled.** Fight statistics are scraped
   from UFCStats with no licence. See [`DATA_RIGHTS_REGISTER.md`](DATA_RIGHTS_REGISTER.md).
3. **There is no lawful way to charge yet.** No Terms of Service, the privacy
   policy has had no legal review, no Stripe account exists.
4. **No email can be sent.** The mail service is not configured, so the
   newsletter, alerts and account confirmations that depend on it do nothing.
5. **Two of the four proposed paid products have little or nothing to sell
   yet.** See [`PRODUCT_ENTITLEMENTS.md`](PRODUCT_ENTITLEMENTS.md).

What is ready: the free site works (after one fix on a branch), the data
pipeline is complete for every recent card, the subscription system is built
and tested in simulation, and the first Intelligence Brief sample exists.

## A. Website (VERIFIED, live site, desktop 1366 px and phone 390 px)

38 pages and 163 links checked. No dead links, no "Cage Metrics" branding, no
sideways scrolling on a phone, no stuck loading states.

| # | severity | finding | status |
|---|---|---|---|
| 1 | **Launch blocker** | **Every event page was broken.** `event.html` showed only "Failed to load this event: cfl.h2hUrl is not a function." The helper was removed when Head-to-Head was retired in October; the event page still called it. Reached from the homepage, every fight and fighter page, about 800 search stubs. | **Fixed on branch**, verified in a browser at both sizes. Not deployed. A new test fails if any page calls a helper that does not exist. |
| 2 | Misleading | Navigation said "MARKET · LIVE" on every page; prices are captured on a schedule and the pricing page itself says they are not live. | Fixed on branch: "MARKET · TRACKED". |
| 3 | Misleading | The Prop Board said projections "post here on fight week" under a banner saying the feature is retired. | Fixed on branch. |
| 4 | Conversion | The homepage did not say what CFL is. The first screen was a card name and filters. | Fixed on branch: one sentence above the card, with links to the card, the newsletter form and "How it works". |
| 5 | Conversion | With no card for 33 days, every fight read "NO LINE YET" with no explanation. | Partly fixed on branch: the empty message now says when prices normally appear. |
| 6 | Conversion | Pricing lists watchlists and alerts as "not built yet". They are built and in the navigation. | Fixed in the membership branch, which rewrites the pricing page. |
| 7 | Phone | Homepage search box overlapped the sort menu. | Fixed on branch. |
| 8 | Polish | No branded "page not found". | Fixed on branch (`404.html`). |
| 9 | Polish | Grammar on Factor Lab ("two actually helps"), "Parlay Builder" vs "Parlay Calculator", four stale share titles, a stale comment in `robots.txt`. | Fixed on branch. |
| 10 | Open | `contact.html` shows no email address; the only one appears in an error message and contains a first name. | **Owner decision** (privacy rule D-033 E2). Not changed. |
| 11 | Open | The newsletter form's success message promises "The next Cannon Card Brief lands before the next card." No email can be sent today. | **Owner decision**: configure mail, or soften the wording. |
| 12 | Open | Sign-up does not say whether a confirmation email follows, and shows no terms or privacy link. | Waits on Terms (T-048). |

Not checked: signed-in pages, real form submissions (they write to production),
behaviour with live prices (none exist until January).

## B. Data reliability

### Issues 142 and 143: a scheduling break, not a failure (VERIFIED)

Both alarms have one cause: **the UFC has no card between 2026-12-12 and
2027-01-16.** The database holds the next six cards (2027-01-16 to 2027-02-20,
51 bouts), so the event scraper is working. Issue 143 fires when no card is
within 14 days. Issue 142's log reads "no events found between 2026-12-14 and
2026-12-24 ... a watchdog cannot tell those apart, so it refuses to report
health." The same alarm fired 2026-11-22 to 11-24, in the gap before the
December 5 card. Neither issue reports missing data. Both will clear by
themselves in early January; until then they fail three times a day.

*Smallest fix, not made (it changes a deliberate monitoring rule):* when the
ten-day window is empty but later cards are readable, report "no card inside
ten days" as healthy.

### Completeness of the last five cards (VERIFIED)

| card | bouts | results | round data | pre-fight record | retired bouts |
|---|---|---|---|---|---|
| 2026-11-07 Cortes Acosta vs. Walker | 14 | 14 | 14 | 14 | 4 |
| 2026-11-14 UFC 334 | 13 | 13 | 13 | 13 | 3 |
| 2026-11-21 Prochazka vs. Stirling | 12 | 12 | 12 | 12 | 0 |
| 2026-12-05 Adesanya vs. Kopylov | 14 | 14 | 14 | 14 | 2 |
| 2026-12-12 UFC 335 | 13 | 13 | 13 | 13 | 3 |

Every pre-fight record was written the night before its card. No upcoming
fighter is booked twice; no duplicate bouts on the six upcoming cards.

### Incorrect figures on public pages (VERIFIED) — launch blocker

**Prices taken while a fight was in progress are being shown as the pre-fight
market.** On UFC 335 the last stored price for each bout steps through the
running order at 30-minute intervals during the event. Three results:

| bout | "market before" | "market now" | shown movement | what happened |
|---|---|---|---|---|
| Hill vs. Dyer | 30% Hill | 90% Hill | +59.8 points | Hill won; the 90% is an in-fight price |
| Green vs. Gordon | 68% Green | 37% Green | −30.6 points | Green lost; in-fight price |
| Pereira vs. Pavlovich | 64% Pereira | 41% Pereira | −23.0 points | A different fault: the starting figure has the corners swapped (already logged as T-113) |

Cause, as far as it could be traced without reading the private price table:
the market view drops a price only when it is flagged as in-play, and that flag
is empty when the bout's start time is unknown, which it is for all 14 bouts
(`bell_at` is empty). An empty flag is treated as "before the fight". Anyone
reading a finished fight's page, or the card during the event, sees these
figures. Logged as **T-121**. The fix is a change to a database view, which
needs the owner's approval to apply; it should be designed against the stored
rows first.

Also still open from the December 8 brief work (T-114, NOT re-verified):
stored fighter win-loss totals disagree with results for several fighters, and
three UFC 335 weight classes were stored wrongly.

### Scheduled jobs, 2026-11-14 to 2026-12-14 (VERIFIED from run history, 671 runs)

| job | runs | succeeded | actual cause of failures |
|---|---|---|---|
| Page stubs, props refresh, prop locks, engine, flag check, settle, digest | 214 | 214 (100%) | none |
| Pre-fight snapshot | 60 | 59 (98%) | one failure 2026-11-29, cause not read |
| Odds capture (scheduled) | 82 | 66 (80%) | one defect, 16 failures 11-16 to 11-21 and 2 on 12-13: a stored-price flag collision. Fixed and merged 2026-12-13 |
| Odds capture (started by hand) | 26 | 24 (92%) | same defect |
| Dead man | 90 | 75 (83%) | all 15 failures are "no card inside ten days" |
| Pipeline health | 58 | 28 (48%) | reports the conditions above; failing is how it reports |
| Fighting style | 29 | 7 (24%) | UFC.com returns "403 forbidden" to the job |
| Site tests on pushes and pull requests | 29 | 20 (69%) | not read; all current branches pass locally |

Two standing weaknesses, both already known to the owner:

- **GitHub does not run schedules on time.** The odds job asks for every five
  minutes and is delivered about twice a day. On UFC 335 night captures had to
  be started by hand (23 of 25 succeeded) and there was a one-hour hole during
  the main card. Card-night capture needs another scheduler; that is an open
  owner decision from 2026-12-13.
- **The fighting-style job is blocked three days in four**, and UFC.com's terms
  forbid it anyway (see the data rights register).

Not verified this session: Railway service health, raw odds rows, sportsbook
counts per capture, duplicate fighters across the whole history, database
security advisor. Sportsbooks tracked: 10 (VERIFIED from the public view).
Latest stored price: 2026-12-14 10:38 UTC (VERIFIED).

**CFL has never observed a sportsbook's opening line.** "Opening odds" cannot
be offered. Closing prices are flagged per book, but with in-fight prices
leaking into the "current" figure the closing flags should be re-checked before
anyone relies on them (NOT VERIFIED either way).

## C. Commercial plumbing

| item | in the repository | in production | still needed |
|---|---|---|---|
| Checkout | Built; five offers on the membership branch | **VERIFIED:** live endpoint refuses with "checkout_disabled" and names the two legal blockers | Terms, privacy review, Stripe account, prices, owner go-live |
| Payment notifications (webhook) | Built, 53 lifecycle tests; a lost-payment bug fixed on the membership branch | **VERIFIED:** live endpoint refuses, "not_configured" | Stripe secret; redeploy the corrected version with the database change |
| Customer portal (cancel, update card) | Built on the membership branch | **VERIFIED: not deployed** | Deploy with Stripe |
| Free trial, per-product access | Built and tested on a throwaway database (23 tests) | **VERIFIED: not applied** (the access view does not exist) | Owner approval to apply the migration; decision on existing beta accounts |
| Failed payment, cancellation, expiry | Rules tested: one failed payment keeps access to period end; cancel keeps access to period end; unknown states end access | Never run against Stripe | Stripe test-mode run |
| Refunds | **Not built.** No refund rule in the lifecycle | — | Owner policy, then build |
| Paid content protection | Decided in the database, not the browser; drafted | Nothing is gated today; every account has full access | Apply after pricing |
| Email sending | Scripts built for the newsletter, alerts and confirmations | **VERIFIED:** last newsletter run says "DRY RUN ... 0 confirmed subscribers". Alerts have no schedule | Mail service key and sender; double opt-in migration; schedule |
| Newsletter signup | Form on the homepage and Fight Lab | Works (verified in October); address count not readable this session | Mail service |
| Unsubscribe | Page exists | NOT VERIFIED this session | Test once mail is on |
| Support | Contact form through a third-party form service | Loads; delivery NOT tested | A visible support address |
| Analytics | Own counter plus Plausible | Working | see section E |

Accounts: 8 as of October, none active in 30 days then (NOT re-verified).

## D. Data rights

See [`DATA_RIGHTS_REGISTER.md`](DATA_RIGHTS_REGISTER.md). The short version:

- **The Odds API** permits commercial use "provided our data is not the primary
  product being sold or redistributed". Market Lab Pro's paid part is stored
  price history, which sits close to that line. Ask them in writing.
- **UFCStats** has no licence and no published terms. Every fight statistic on
  the site and in the Intelligence Brief comes from it. This is the largest
  legal risk to charging money.
- **UFC.com** terms forbid automated collection; one daily job does it.
- **GitHub Pages** terms do not allow running a paid online business on it.

## E. Analytics

| can CFL measure | today? | figure, last 30 days |
|---|---|---|
| Sessions (all) | yes | 2,869, of which 926 declare themselves automated |
| Engaged human sessions | yes | **26** (previous 30 days: 43) |
| Returning (within a browser session marker) | partly | 13 of the 26 |
| From search | yes | 5 |
| Reached a product page | yes | 15 |
| Most visited | yes | landing 2,964, fighter pages 2,607, event pages 609, Card Lab 388, Market Lab 18, Factor Lab 13, pricing 6 (mostly crawlers) |
| Feature use | yes | fight opened 60, sportsbook table opened 41 |
| Newsletter signups | yes | 1 started, 0 completed |
| Registrations | declared, no event recorded | 0 |
| Trials, trial-to-paid, cancellations, revenue | no | nothing exists to measure |
| Unique people across visits | no | by design: no cookies, no cross-visit identifier |
| Plausible dashboard | NOT VERIFIED | no access from this session |

Note: event pages drew 609 views in 30 days while broken.

## What was implemented in this sprint

| branch | what | checks |
|---|---|---|
| `claude/loving-dirac-7yzbma` | Event page fix, the copy and layout fixes above, the eight documents | all script suites pass; 350 database and unit tests pass; pages checked in a browser at two sizes |
| `claude/loving-dirac-7yzbma-membership` | The existing membership preview (PR 137) updated to the five proposed offers, with an honest "available now / not switched on / not built" list per product; the extended Intelligence Brief | 46 script suites, 373 tests, 25-step simulated customer journey, all passing |

One hazard for whoever merges: the membership branch and `main` both use task
numbers T-109 to T-114 for different things. Renumber on merge.
