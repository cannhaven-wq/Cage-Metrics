# Owner actions

Only things that need the owner. Written 2026-12-14. Costs are estimates
unless marked; check the provider's page before paying. Nothing here has been
done on the owner's behalf.

## Blocks the first paid sale

| # | action | why | where | cost | time | recommended |
|---|---|---|---|---|---|---|
| 1 | **Review and merge the site-fix pull request** | Every event page on the live site is broken; the fix is tested but not deployed | GitHub, branch `claude/loving-dirac-7yzbma` | $0 | 10 minutes | Merge now. It also blocks the free site, not only paid |
| 2 | **Decide the data position on UFCStats** | Every fight statistic CFL shows or would sell comes from it, with no licence and no published terms | Read `DATA_RIGHTS_REGISTER.md`; then a lawyer, or a written request to the UFC's statistics provider | Lawyer: likely a few hundred dollars for an hour's opinion (estimate) | 1 to 3 weeks | Get one hour of legal advice before charging. Until then sell nothing whose main content is the raw statistics table; the brief's calculated findings are a stronger position than a data resale |
| 3 | **Ask The Odds API in writing** whether stored price history may sit behind a paid plan | Their terms allow commercial use "provided our data is not the primary product being sold or redistributed" | Email their support | $0; a paid plan may follow (their site lists plans from about $30 a month; check current price) | 15 minutes, then wait | Send it this week |
| 4 | **Terms of Service and privacy review** | Checkout is locked in code until both exist | Drafts are in pull request 102, with 33 questions answered for a lawyer | Lawyer: estimate $500 to $1,500 for a review of both | 1 to 2 weeks | Send the drafts as they are |
| 5 | **Approve prices** | No price is approved; every page says "Price not set" | `PRODUCT_ENTITLEMENTS.md` | $0 | 15 minutes | Start with two: Intelligence Brief $14.99 a month and a single-event brief $5. Hold the others until they have content |
| 6 | **Create a Stripe account in test mode** and set the secrets | No payment has ever been tested against Stripe | Follow `research/commercial/STRIPE_SETUP_RUNBOOK.md` on the membership branch | $0 to open; about 2.9% + 30¢ per charge once live | 45 minutes | Do it in test mode as soon as item 5 is answered. Going live is a separate, later approval |
| 7 | **Approve applying the membership database change** and say what happens to the eight existing accounts | Trials and per-product access do not exist in production until it is applied; new accounts currently get everything free | A yes or no, plus: keep existing accounts on full access, or move them to free | $0 | 10 minutes | Apply between cards. Keep the eight accounts on full access; they are early users |
| 8 | **Set a refund policy** | None is written and none is built | One paragraph for the Terms | $0 | 10 minutes | Full refund on request within 7 days of a first charge |
| 9 | **Move hosting off GitHub Pages before charging** | GitHub's terms do not allow a paid online business on Pages | Any static host; Cloudflare Pages and Netlify have free plans | $0 expected | 1 hour, mostly waiting on DNS | Approve; the move itself can be prepared for you |

## Blocks the newsletter, alerts and the brief being delivered

| # | action | why | where | cost | time | recommended |
|---|---|---|---|---|---|---|
| 10 | **Create a mail service key and verified sender** (Resend) | No email of any kind can be sent. Deferred in October | resend.com, then two repository secrets | Free plan covers early volume (check current limits) | 30 minutes, including DNS records | Do it. It unblocks more than any other single step |
| 11 | **Approve the double opt-in database change and the confirmation email wording** | Approved as a requirement in October; activation deferred | Yes or no | $0 | 5 minutes | Approve with item 10 |
| 12 | **Decide the newsletter form's promise** | The form says "the next Cannon Card Brief lands before the next card" and nothing is sent | Yes to item 10, or approve softer wording | $0 | 2 minutes | Solved by item 10 |

## Blocks trustworthy data on card night

| # | action | why | where | cost | time | recommended |
|---|---|---|---|---|---|---|
| 13 | **Approve a fix for in-fight prices shown as the pre-fight market** (T-121) | UFC 335 pages show moves of 60 and 31 points that are prices taken mid-fight | Approve the investigation and then a change to one database view | $0 | 5 minutes to approve | Approve. This is wrong information on public pages |
| 14 | **Choose a scheduler for card-night price capture** | GitHub delivers the job about twice a day; UFC 335 needed 25 captures started by hand | Open since 2026-12-13. Railway (already paid for) can run it | Likely $0 extra on the existing Railway plan (unverified) | 5 minutes to decide | Use Railway cron for card nights before 2027-01-16 |
| 15 | **Decide the Weekly Scraper switch** | Ready since 2026-12-13, waiting on a yes | `research/ops/WEEKLY_SCRAPER_GITHUB_TRANSITION.md` | $0 | 5 minutes | Leave it on Railway. It works there, and GitHub's lateness is the larger problem |
| 16 | **Stop or license the UFC.com style job** | UFC.com's terms forbid automated collection, and the job fails three days in four | Yes or no | $0 | 2 minutes | Stop it. Keep the styles already stored |

## Blocks marketing

| # | action | why | cost | time | recommended |
|---|---|---|---|---|---|
| 17 | **Show the Intelligence Brief sample to ten people who publish about the UFC** | 26 engaged visitors a month cannot produce $1,000 a month. One podcaster or newsletter paying for the brief is the shortest path to a first customer. Only the owner may contact prospects | $0 | 2 to 3 hours | Do this before any further building. Send `FIRST_INTELLIGENCE_BRIEF.md` or the preview link |
| 18 | **Decide the support address** | The contact page shows no address; the only one in the code contains a first name | $0 | 2 minutes | Use a role address such as support@ |
| 19 | **Share Plausible access or an export** | Traffic sources could not be checked from here | $0 | 5 minutes | Optional |

## Remaining launch cost, summed

| | low | high |
|---|---|---|
| Legal (items 2 and 4) | $500 | $2,000 |
| The Odds API, if a paid plan is required | $0 | about $30 a month |
| Stripe | $0 | per-charge fees only |
| Mail, hosting | $0 | $20 a month |
| **To first sale** | **about $500** | **about $2,000 plus about $50 a month** |

All figures are estimates. The only large item is legal advice.
