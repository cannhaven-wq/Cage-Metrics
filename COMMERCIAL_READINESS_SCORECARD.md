# Commercial readiness scorecard — 2026-12-14

Scores are judgements out of 100, each with its evidence. "Initial" is
production as found this morning. "After this sprint" assumes the two
development branches are merged; **nothing has been merged, so production is
still at the initial score.** Detail and evidence:
[`COMMERCIAL_READINESS_AUDIT.md`](COMMERCIAL_READINESS_AUDIT.md).

| category | weight | initial | after this sprint | evidence |
|---|---|---|---|---|
| Data reliability | 20% | 60 | 60 | Results, round data and pre-fight records complete for the last five cards (verified). Against that: in-fight prices shown as the pre-fight market on UFC 335, one swapped baseline, stale stored fighter totals, and price capture that needs a person on card night. Not fixed this sprint |
| Product functionality | 15% | 55 | 72 | Every event page broken on live; fixed and browser-checked on branch. Everything else loads |
| Billing and subscriptions | 15% | 30 | 40 | Built, 25-step simulated journey passes, live endpoints refuse correctly (verified). **Stripe: unverified, no account exists.** No refunds, portal not deployed |
| Customer experience | 10% | 50 | 62 | Homepage now says what CFL is; phone layout fix; honest empty states; branded not-found page. Signed-in pages unverified |
| Commercial data rights | 10% | 15 | 25 | Now inventoried with quoted terms. Still unresolved: UFCStats has no licence, UFC.com terms forbid one job, hosting terms forbid a paid business |
| Security and privacy | 10% | 55 | 55 | **Unverified this session** (database security advisor and grants not re-read). Score carried from the October privilege audit; checkout locks verified live |
| Customer acquisition infrastructure | 10% | 15 | 20 | 26 engaged human sessions in 30 days; newsletter never sent; no email can be sent; social posting paused by decision. Homepage now links to the newsletter form |
| Analytics and reporting | 5% | 60 | 60 | Human, automated and engaged sessions, page and feature use all measurable (verified with figures). No revenue or trial measures exist; Plausible unverified |
| Content delivery | 5% | 15 | 45 | A complete Intelligence Brief sample now exists with a free preview and a paywalled view. No delivery, no publishing routine |
| **Weighted total** | | **42** | **50** | |

## Critical launch blockers

A total score does not override these. Each one alone stops a paid launch.

| blocker | state |
|---|---|
| Broken event pages on the live site | Fixed on branch, **not deployed** |
| In-fight prices shown as the pre-fight market (T-121) | **Open** |
| No licence for the fight statistics being sold | **Open**, owner and lawyer |
| No Terms of Service; privacy policy not legally reviewed | **Open**, owner and lawyer |
| No Stripe account; payments never tested | **Open**, owner |
| No email delivery | **Open**, owner |
| Hosting terms do not allow a paid business | **Open**, owner |

## Verdicts

| | verdict | condition |
|---|---|---|
| **Public free launch** | **Yes, already live — after one merge.** | Merge the event-page fix. Fix T-121 before the 2027-01-16 card |
| **Private customer beta** (invited, free, to get feedback on the brief) | **Yes, now.** | Share the brief sample by hand. No payment, no gating, no mass email |
| **Paid commercial launch** | **No.** | Needs every open blocker above cleared. Realistic earliest: three to four weeks, set by legal review, not engineering |
| **Broader marketing campaign** | **No.** | Nothing to convert visitors into: no email delivery, no paid offer. Revisit after the first ten conversations and the first sent newsletter |

## The honest read against the goal

First paying customer: reachable inside the sprint only as a direct sale of the
brief to someone the owner speaks to, invoiced by hand, and only once the data
question is answered. $1,000 a month is about 67 Intelligence Brief
subscribers; the site currently sees about 26 engaged visitors a month. The gap
is audience, and no amount of further building closes it.
