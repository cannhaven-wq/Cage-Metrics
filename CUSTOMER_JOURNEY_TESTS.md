# Customer journey tests — 2026-12-14

Three kinds of evidence, kept apart on purpose:

- **LIVE**: checked on cannonfightlab.com or its live endpoints.
- **SIMULATED**: the real pages running against a pretend backend (pretend
  accounts, pretend payments, a clock moved by buttons), 25 steps in a real
  browser, on branch `claude/loving-dirac-7yzbma-membership`. Results file:
  `tools/preview/last-walk-results.json`. Re-run with
  `node tools/preview/build-preview.js` then
  `node tests/browser/membership-preview.walk.js`.
- **DATABASE TEST**: the draft access rules run on a throwaway Postgres.

**Nothing below proves the Stripe integration works.** No Stripe account
exists, so no real or test-mode payment has ever been made. A simulated pass
means the pages and rules behave correctly, not that money can move.

## The main journey

| step | result | evidence |
|---|---|---|
| Visitor lands on the homepage | Pass, with the fixes on the branch | LIVE: loads in about 2 seconds. The page did not say what CFL is; fixed on branch |
| Product discovery: card, market, fight, factor pages | Pass | LIVE |
| Product discovery: event pages | **Fail on live**, pass on branch | LIVE: every event page showed an error. Fixed and verified locally |
| Pricing page | Pass | LIVE: clear that nothing is for sale. SIMULATED: five proposed offers, Fight Lab Pro shown as not on sale |
| Account creation form | Loads; **not submitted** | LIVE. Submitting writes to production, which was not authorised |
| Email verification | **Not tested. Cannot work today** | No mail service is configured |
| Free trial starts, all products, no card | Pass | SIMULATED and DATABASE TEST |
| Premium access during trial | Pass | SIMULATED |
| Purchase in test mode | **Not tested** | No Stripe account. SIMULATED purchase of each offer passes |
| Subscription management | **Not tested**; portal not deployed | SIMULATED pass |
| Cancellation keeps access to period end, then stops | Pass | SIMULATED and DATABASE TEST |
| Access expires correctly | Pass | SIMULATED: day 13 on, day 15 free |

## Additional scenarios

| scenario | result | evidence |
|---|---|---|
| Duplicate registration | Not tested | would write to production |
| Second trial on one account | Refused | SIMULATED, DATABASE TEST |
| Expired trial | Returns to free, "nothing was charged" | SIMULATED |
| Failed payment, first failure | Keeps access to period end | SIMULATED, 53 lifecycle tests |
| Payment never recovered | Access ends at once | SIMULATED |
| Duplicate payment notification | Ignored the second time | SIMULATED. A real bug was found and fixed here in the earlier preview: a retry after a failed write used to be dropped, so a member could pay and get nothing |
| Delayed, out-of-order notification | Ignored | SIMULATED |
| Unauthorised access: signed-out visitor opens a brief | Sees the free section and the paywall only | SIMULATED; the body is never sent |
| Brief-only member tries market history, and the reverse | Each sees only what was bought | SIMULATED, DATABASE TEST |
| Single-event purchase | Unlocks one brief, creates no subscription | SIMULATED, DATABASE TEST |
| Product with nothing to sell (Fight Lab Pro) | No buy button; checkout refuses it | SIMULATED, script test |
| Password reset | Form loads; **not submitted**; no mail can be sent | LIVE |
| Signed-out access to My Book, Watchlist, Account | Redirects to sign-in | LIVE |
| Live checkout endpoint called directly | Refuses: "CFL is not taking payments yet", names both blockers | LIVE |
| Live payment-notification endpoint with a forged signature | Refuses: "not_configured" | LIVE |
| Phone-sized checkout (390 px) | Pass | SIMULATED: pricing, sign-up, trial, checkout |
| Missing data: fighter with no UFC fights | Brief says so in words, shows no numbers | script tests; three such fighters in the UFC 335 sample |
| Stale odds | Every price carries its age and book count | LIVE, by design of `market.js`. Not exercised: no prices exist for upcoming cards today |
| Empty event calendar | Site shows the next card 33 days out with no prices; two monitors raise false alarms | LIVE |
| Prices taken during a fight | **Fail**: shown as the pre-fight market | LIVE, UFC 335. See T-121 |

## Automated checks run

| suite | branch | result |
|---|---|---|
| Script tests (`tests/*.test.js`) | site fixes | all pass, one new |
| Database and unit tests (`pytest tests`) | site fixes | 350 passed, 3 skipped |
| Script tests | membership | 46 of 46 files pass |
| Database and unit tests | membership | 373 passed, 3 skipped |
| Browser walk | membership | 25 of 25 |
| Brief tests | membership | 39 pass; figures for two fighters hand-checked against raw rows |

## Not tested, and why

1. Anything that needs Stripe: no account.
2. Anything that sends email: no mail service.
3. Real sign-up, sign-in, reset and form submissions: they write to the
   production database.
4. The payment functions themselves were not executed locally; their rules are
   tested through a copy that a test keeps identical.
5. Signed-in pages on the live site.
