# Launch checklist

The running list for the commercial launch sprint that began 2026-12-14. Tick
an item only when it is verified, and say how. Owner items point at
[`OWNER_ACTIONS.md`](OWNER_ACTIONS.md) by number.

Last updated: 2026-12-14

## Done this sprint (on branches, not merged)

- [x] Independent audit of the live site, desktop and phone — `COMMERCIAL_READINESS_AUDIT.md`
- [x] Issues 142 and 143 explained: a five-week gap in the UFC schedule, not lost data
- [x] 30 days of scheduled-job history measured, with the cause of each failure
- [x] Event pages fixed; guard test added (`tests/shared-helpers-exist.test.js`)
- [x] Misleading and stale copy corrected; homepage one-line explanation; phone search layout; `404.html`
- [x] Data rights inventory with quoted terms — `DATA_RIGHTS_REGISTER.md`
- [x] Membership preview updated to the five proposed offers, honest about what exists
- [x] Simulated customer journey, 25 steps — `CUSTOMER_JOURNEY_TESTS.md`
- [x] First Intelligence Brief sample, UFC 335, pre-event data only — `FIRST_INTELLIGENCE_BRIEF.md`
- [x] Scorecard and owner action list

## Stage 1 — the free site is right (target: before 2027-01-16)

- [ ] Merge the site-fix branch (owner 1)
- [ ] After deploy: confirm an event page loads on cannonfightlab.com
- [ ] T-121: stop in-fight prices being shown as the pre-fight market (owner 13 to approve the database change)
- [ ] T-113: correct the swapped baseline on Pereira vs. Pavlovich and find how it happened
- [ ] T-114: stored fighter totals and weight classes
- [ ] Card-night price capture on a scheduler that fires on time (owner 14)
- [ ] Quiet the two false alarms during schedule gaps (small change to a deliberate monitoring rule; needs a yes)
- [ ] Re-run the database security advisor and grants check (not done this sprint)
- [ ] Check signed-in pages: My Book, Watchlist, Account

## Stage 2 — CFL can reach people

- [ ] Mail service key and sender (owner 10)
- [ ] Double opt-in applied; confirmation wording approved (owner 11)
- [ ] One real newsletter sent to a confirmed address, and unsubscribe tested end to end
- [ ] One real alert delivered; alert schedule turned on
- [ ] Support address decided and shown (owner 18)
- [ ] Brief sample shown to ten people who publish about the UFC (owner 17)

## Stage 3 — CFL may lawfully charge

- [ ] Legal opinion on selling analysis built from UFCStats (owner 2)
- [ ] Written answer from The Odds API on paid price history (owner 3)
- [ ] Terms of Service published; privacy policy reviewed (owner 4)
- [ ] Refund policy written and built (owner 8)
- [ ] Hosting moved off GitHub Pages (owner 9)
- [ ] UFC.com style job stopped or licensed (owner 16)

## Stage 4 — payments work in test mode

- [ ] Prices approved (owner 5)
- [ ] Stripe account, test mode, secrets set (owner 6)
- [ ] Membership database change applied; existing accounts decided (owner 7)
- [ ] Payment functions and customer portal deployed
- [ ] `build/stripe-test-e2e.js` passes against Stripe test mode: purchase, renewal, failed payment, cancel, duplicate and late notifications
- [ ] Renumber the membership branch's task ids (T-109 to T-114 collide with `main`) and merge

## Stage 5 — go live (one pull request, owner approval)

- [ ] Remove the two named checkout blockers, enable the buttons, update the billing-refusal check, all in one visible change
- [ ] One real purchase and one real refund by the owner
- [ ] First brief published for a real upcoming card, on a weekly routine
- [ ] Revenue, trial and cancellation counts readable

## Not planned

Replacing the scrapers, new infrastructure, affiliate links, picks of any kind.
