# Product entitlements — proposed structure against what exists

Written 2026-12-14. **Every price here is a proposal.** No price is approved,
no page shows one, nothing is gated, checkout is off. The recorded decisions
this builds on are D-033 (A5, the free/paid boundary) and D-034 (the first
membership preview). The working code is on branch
`claude/loving-dirac-7yzbma-membership`; the earlier boundary document is
[`PRODUCT_BOUNDARY.md`](PRODUCT_BOUNDARY.md).

## The proposal, checked line by line

"Available now" means built and working. "Not switched on" means built but
inactive. "Not built" means it does not exist.

### Free — $0

| promised | status |
|---|---|
| Basic fighter statistics | Available now (about 4,500 fighter pages) |
| Upcoming cards | Available now |
| Basic market overview | Available now. In fact the whole market view is free today |
| Limited research previews | Available on the membership branch (the brief's free section) |
| Free weekly newsletter | **Not switched on.** The sign-up form works; no issue has ever been sent and no email can be sent |

### Market Lab Pro — $7.99 / month (proposed)

| promised | status |
|---|---|
| Historical line movement (older than 14 days) | Built, and **free for everyone today**. The gate is drafted, not applied |
| Each sportsbook's past prices | Same: built, free today, gate drafted |
| Past cards' market history | Not switched on (exists only in the draft) |
| Watchlists | Built, **free for everyone today**. The owner has not approved moving them behind payment, so they are listed as free |
| Market alerts by email | Not switched on: no schedule, no mail service |
| "Advanced sportsbook comparisons" beyond the current table | Not built |

Verdict: a real product once the 14-day gate is applied, but on day one a
buyer gets nothing a free visitor does not already have. It also depends most
directly on The Odds API's "not the primary product being sold" condition.

### Fight Lab Pro — $9.99 / month (proposed)

| promised | status |
|---|---|
| Advanced fighter comparisons | Not built as a paid feature. Fight Lab's comparison is complete and free |
| Historical matchup research | Not built |
| Advanced performance metrics | Not built |
| Proprietary analytical tools | Not built |

Verdict: **nothing to sell.** The preview shows it as "Not on sale yet —
nothing paid-only is built", with no buy button, and the checkout code refuses
it. Either build something for it or fold it into All Access later. Charging
for what is free today would need the owner's explicit approval.

### Intelligence Brief — $14.99 / month (proposed)

| promised | status |
|---|---|
| Weekly fight intelligence package | Pipeline built. **One sample exists (UFC 335), none published.** No weekly routine yet |
| Matchup-specific findings, historical context | Available in the sample: form, opposition faced, round-by-round output, late-round and durability description, market section |
| Commentator-ready talking points | Available in the sample, generated only from measured facts |
| Original statistical research | Partly: Factor Lab findings are referenced. No new studies |
| Downloadable research | Not built |

Verdict: **the most sellable product, and the only one that is new.** Its risk
is the source: nearly every number in it comes from UFCStats.

### All Access — $24.99 / month (proposed)

Everything above. Today that is Market Lab Pro plus the Brief, which cost
$22.98 bought separately, so All Access is currently priced above its parts.
It becomes a discount only when Fight Lab Pro has content.

### Free trial — 14 days of complete access

Built on the membership branch: one per account, no card, end date shown,
returns to free. It only means something once new accounts stop receiving the
blanket beta access they get today; that change is inside the unapplied
migration and needs a decision on the eight existing accounts.

### Single-event brief — $5 once (from the earlier preview)

Not in the new proposal. Kept working and marked "owner to keep or drop". It
undercuts the $14.99 subscription for anyone reading fewer than three cards a
month, and it is the lowest-friction first sale.

## How this compares with earlier work

| | D-033 (October) | D-034 (7 December) | This proposal |
|---|---|---|---|
| Products | one "Pro" | Market, Fight (brief included) | Market, Fight, Brief |
| Monthly prices | deferred | $7 / $12 / $15 all | $7.99 / $9.99 / $14.99 / $24.99 all |
| Trial | none recommended | 14 days | 14 days |
| One-off | none | $5 per event | not mentioned |

The change that matters is splitting the brief away from "Fight". It makes the
brief a clean product and leaves Fight Lab Pro empty.

## Recommendation

Launch with two things for sale, not four: **Intelligence Brief** (monthly) and
the **single-event brief**. Keep Market Lab Pro and Fight Lab Pro on the page as
"not on sale yet". Add All Access when there is a second product worth
bundling. This sells only what exists, takes away nothing that is free, and
puts the first revenue on CFL's own analysis rather than on stored sportsbook
prices.

## Where access is decided

In the database, never in the browser. The draft is
`research/commercial/product_access.DRAFT.sql` on the membership branch: it
cannot be run by accident, and 23 tests run it on a throwaway database. The
pages only draw what the database says.

## What needs the owner

1. The prices (all five, or the two recommended).
2. Whether the single-event brief stays.
3. What Fight Lab Pro is, or that it waits.
4. Whether watchlists stay free. They are free today.
5. Alert limits for free and paid (deferred since October).
6. What happens to the eight existing accounts when blanket beta access ends.
7. A refund policy. None is built.
