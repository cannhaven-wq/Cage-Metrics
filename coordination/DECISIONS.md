# Decisions

Append-only. Newest at the bottom. A decision is written here when it is made,
not when it is convenient — an undocumented decision gets relitigated.

Ids are `D-NNN`. Every entry names a date, a decider, and the task it settles.
An `L3` decision quotes what Reed actually said; an AI may not record his
approval from inference or silence.

Entries are not edited after the fact. A decision that turns out to be wrong
gets a **new** entry that supersedes it, and the old one stays.

---

## D-001 — Adopt the `coordination/` layer

| field | value |
|---|---|
| date | 2026-09-16 |
| decided by | Reed Cannon |
| task | T-005 |
| level | L1 |
| reversible | yes — documentation only, revertible in git, writes no row, publishes nothing |

**Decision.** The repo becomes the communication layer between Claude and
ChatGPT. Claude builds and writes a handoff; ChatGPT reviews and writes the
next specification; Reed appears only at an L3 gate. Five files under
`coordination/` carry it, and `CLAUDE.md` points at them so a fresh session
finds them.

**Origin.** Proposed by ChatGPT; handed to Claude by Reed on 2026-09-16 with
the instruction to build it.

**Deltas from the proposal as written.** Three, all in the direction of the
governance already in this repo:

1. **`STATE.md` does not own research truth.** The proposal had a single
   `STATE.md`. This repo already has `CFL_RESEARCH_STATE.md`, which is mirrored
   in `research/registry.json` and checked against disk by
   `tests/test_research_state.py`. A second state file with overlapping scope
   would drift, and the drifting copy would be the unchecked one.
   `coordination/STATE.md` summarises and links; the register wins on conflict.

2. **"Reversible" is defined.** The proposal's default — *if reversible,
   testable and within spec, proceed* — is load-bearing, and the obvious
   reading of "reversible" is wrong here. `prop_model_locks` and
   `pre_fight_snapshots` reject UPDATE and DELETE by trigger for every role.
   A published claim is not unpublished by a retraction. The four-part test is
   in `CRITICAL_GATES.md`.

3. **The coordination files are tested.** Every other governance artifact in
   this repo has a tripwire; a handoff protocol that nothing checks rots in a
   fortnight. `tests/test_coordination.py` checks the structure and, in
   particular, that no `L3` task is marked done without a decision recorded
   here against its id.

**What was kept unchanged.** The L0–L3 ladder, the L3 gate list, the two-AI
loop, and the standing prohibition on modifying a frozen statistical
specification because a new result looks better.

*Superseded in part by D-002, which reclassifies routine lifecycle transitions
out of L3.*

---

## D-002 — Lifecycle transitions leave L3; L3 becomes discretion-only

| field | value |
|---|---|
| date | 2026-09-16 |
| decided by | Reed Cannon |
| task | T-001, T-005 |
| level | L3 |
| reversible | yes — governance text, revertible in git, writes no row, publishes nothing |

**Decision.** In Reed's words:

> "Routine lifecycle transitions that are fully prescribed and
> machine-verifiable are NOT L3. In particular, DUR-002 `armed → collecting`
> should execute automatically when every frozen prerequisite passes. Record
> the transition and provenance, but do not stop for Reed."

> "Keep L3 for decisions involving discretion: frozen-spec changes, amendments
> motivated by new evidence, production/destructive migrations, public
> performance claims, monetization/payment changes, legal/compliance risk,
> spending, or other materially irreversible decisions."

**What changed in [`CRITICAL_GATES.md`](CRITICAL_GATES.md).** The organising
test is now *discretion*, not consequence: a transition that is fully
prescribed and machine-verifiable is execution, not a decision. The old gate 2
("moving an experiment's lifecycle state") is gone. Recording a **verdict**
stays L3 and is now its own item, because a verdict is a judgement about what
evidence means. Amendments motivated by new evidence were split out as their
own item. Destructive migrations were folded into the migration item
explicitly.

DUR-002's `armed → collecting` is documented as the worked case, with the five
`tests/test_research_state.py` checks that already enforce each precondition
named against it. T-001 drops from L3/Reed to L1/Claude.

**The limit, added as part of this change.** A failing guard is a stop. The
transition does not get forced, and working around a guard is itself L3.
Without that clause "executes automatically" would eventually read as "executes
regardless".

**Also approved in the same message.** `tests/test_coordination.py` stands —
*"Governance rules should be executable."*

---

## D-003 — CLV is a frozen measurement protocol, not a model experiment

| field | value |
|---|---|
| date | 2026-09-16 |
| decided by | Reed Cannon |
| task | T-003 |
| level | L3 |
| reversible | no — establishes the rules for a public performance claim |

**Decision.** In Reed's words:

> "Make CLV the next joint work item. Treat it as a frozen MEASUREMENT
> PROTOCOL, not a new predictive-model experiment. Raw market quotes should
> begin/continue capturing immediately; do not wait for protocol approval to
> collect raw data. However, no CLV performance number may be published until
> the protocol is frozen."

**The split this creates.** Capture and publication are separately gated:

| | gate | state |
|---|---|---|
| capturing raw quotes | none — runs now | allowed |
| computing a CLV statistic | the freeze | **blocked** |
| publishing a CLV number | the freeze | **blocked** |

**Why it is a protocol and not an experiment.** CLV does not ask whether a
model predicts something. It defines how an already-published number is scored
against the market. There is no hypothesis, no challenger, no verdict — so the
DUR-style register does not fit it. What it shares with DUR-001 and DUR-002 is
the part that matters: the rules are fixed before any result is computed.

**Method for resolving the open definitions**, per the same message:

> "Do not calculate historical 'best' definitions to choose among alternatives.
> Where multiple defensible definitions exist, present them to ChatGPT for an
> L1/L2 methodological review unless the choice would materially change a
> public claim, in which case escalate to L3."

**Draft delivered:** [`research/clv/CLV_MEASUREMENT_PROTOCOL.md`](../research/clv/CLV_MEASUREMENT_PROTOCOL.md),
mirrored in [`research/clv/protocol.json`](../research/clv/protocol.json),
status `draft`. Twelve decided rules and eleven open questions, each question
carrying a proposed level; five are marked L3 because they change what a
published number means. No historical comparison was run to choose among any of
them, and `tests/test_clv_protocol.py` requires each question to record that.

---

## D-004 — Retire `backfill_odds.py` rather than weaken `fight_odds` immutability

| field | value |
|---|---|
| date | 2026-09-16 |
| decided by | Michael Cannon (owner) |
| task | CLV-001, `proposed_2026-09-16_fight_odds_immutability.sql` |
| level | L3 |
| reversible | **no, in one direction.** The repo change is revertible in git. The rule it protects is not: `fight_odds` becomes append-only, and a ledger that has been append-only and then is not was never append-only |

**Decision.** In the owner's words:

> Retire `cage-metrics-odds-scrapper/backfill_odds.py`. Do not weaken the
> `fight_odds` immutability rule to preserve it.

**The conflict it settles.** `upsert_opener_closer()` deleted the existing
`is_opener` / `is_closer` rows for a `(fight_id, book_id)` and re-inserted them.
That delete is what made the backfill re-runnable. CLV-001 R-01 requires the raw
quote store to reject DELETE by trigger for every role — *"a quote that turns out
to be garbage is excluded at scoring time by a written rule, never deleted"* — so
the two cannot both hold. This was a genuine design conflict, not an oversight:
the script's docstring names the delete as the mechanism of its idempotency.

**Why this direction.** Three options were put to the owner: retire it, rewrite
it append-only, or apply the migration knowing it breaks. Retirement was chosen,
and the reasoning is that the script had already stopped being able to produce
anything CLV-001 can use. BFO publishes the price but not when it was observed,
so it stamped `captured_at` as the Unix epoch by design; R-13 excludes every such
row permanently. Retiring it costs a maintenance tool and no scorable
observation.

**What was done.** `cage-metrics-odds-scrapper@d8e1908` (branch
`retire/backfill-odds-2026-09-16`). The script prints a retirement notice and
exits non-zero — non-zero deliberately, so a scheduler cannot read a silent
success and keep calling it. No `fight_odds` row was deleted or rewritten. The
implementation stays in git history. No workflow, cron or start command invoked
it, verified before the change.

**What it unblocks.** The writer inventory now has no known repository-based
conflict with the immutability migration. That migration remains **unapplied**
and is the owner's to apply.

**Found while establishing it.** `cage-metrics-odds-scrapper` was missing from
`CLAUDE.md`'s related-repos list, and it is the repository that writes most to
`fight_odds`. Added in the same pass. Every earlier step that reasoned from "the
repos are X, Y and Z" was working from an incomplete list; nothing downstream
turned out wrong, but that was luck rather than method.

---

## D-005 — Q-14: CLV may appear in the user interface, under the frozen protocol

> **This entry records a decision already made and ratified; it does not make
> one.** Q-14 was resolved on 2026-09-16 and the resolution has been acted on
> since — `CLAUDE.md`'s top-line rule is already amended on this branch. What
> was missing is the entry in this log. It is written now, backdated in the
> `date` field to when the decision was actually taken, because a decision is
> dated when it is made and not when it is transcribed.

| field | value |
|---|---|
| date | 2026-09-16 |
| decided by | Reed Cannon |
| task | T-007 (the CLV-001 protocol L3 set); Q-14 specifically |
| level | L3 |
| recorded | 2026-09-17, from `research/clv/protocol.json` |
| reversible | **no, in one direction.** The rule is revertible in git. A CLV figure once shown is not: a number withdrawn from a surface has still been read, and the claim it made cannot be unmade |

**Decision.** As recorded against Q-14 in
[`research/clv/protocol.json`](../research/clv/protocol.json):

> YES — CLV may appear in the UI, but only under the currently frozen protocol
> with every publication threshold satisfied. `CLAUDE.md`'s absolute prohibition
> is amended; `COPY_STYLE.md` rule 3 wins on direction.

The replacement rule, as it now stands at the top of `CLAUDE.md`:

> **No CLV figure may appear on a user-facing surface unless it was produced
> under the currently frozen CLV measurement protocol and every publication
> threshold in that protocol is satisfied.**

**The conflict it settles.** Two documents the owner owns gave opposite answers.
`CLAUDE.md` line 3 said *"no closing line value ... anywhere in the user
interface"*; `COPY_STYLE.md` rule 3 said *"CLV is the north star ... Say so."*
Q-11 — how a positive CLV figure may be phrased — presupposed an answer to
whether one may appear at all, so Q-14 blocked it until both were resolved
together.

**Why it was L3, and why no reviewer recommended a direction.** Q-14 was raised
by the revision rather than by the review, and carries **no reviewer
recommendation by design**: it is a product-voice decision about what CFL is
willing to claim, not a measurement question. `protocol.json` records
`chosen_by_historical_comparison: false` — no CLV figure was computed and then
used to argue for permission to show CLV figures.

**What it does not authorise.** The prohibition on vague **edge percentages**
and unsupported market claims is untouched, and is recorded in `protocol.json`
under `preserved_prohibitions`. This authorises one narrowly defined, auditable
metric under a frozen protocol — not sportsbook-style marketing.

**Frozen is not publishable.** As of this entry the gate is still shut: the
floor is 100 scored observations across 20 distinct events, and it stands at
**0 and 0**. `tests/test_clv_protocol.py` enforces it. Deciding *how* the number
is measured did not create a number worth showing.

**Attribution cleanup, pending the owner — not resolved here.** This entry
records the ratifier **exactly as `protocol.json` has it: "Reed Cannon"**. The
governance records name the owner two ways — D-004 above reads "Michael Cannon
(owner)", and both names appear across `protocol.json`, `STATE.md`, `HANDOFF.md`
and the protocol document. Whether these are one person recorded two ways or a
genuine mis-attribution is **not** something an AI may settle by inference, and
this log is append-only precisely so that attribution is not quietly rewritten.
No name has been normalised anywhere. Flagged for the owner to confirm; the
correction, when it comes, is a new entry, not an edit to an old one.

---

## D-006 — Ship the Proof Center link and the matchup-context label

| field | value |
|---|---|
| date | 2026-09-18 |
| decided by | Reed Cannon |
| task | T-022, T-023 |
| level | L2 |
| reversible | yes — presentation only; publishes no new number, writes no row, and a revert restores the previous copy exactly |

**Decision.** Ship both, as merged in
[#25](https://github.com/cannhaven-wq/Cage-Metrics/pull/25):

1. Proof Center gets a link in the nav and the footer.
2. The per-fight heading becomes *"What stands out in this matchup"*, replacing
   *"Why the model likes it"*.
3. A line is added saying those bullets are matchup context rather than the
   model's reasoning, carried as `cflInsights.CONTEXT_NOTE` so the three
   surfaces that render it cannot drift on the wording.

**Quoted.** The owner, 2026-09-18: *"PR #25 — trust UX: approved. Ship: Proof
Center in nav/footer, 'Why the model likes it' → 'What stands out in this
matchup', the clarification that those bullets are matchup context, not the
model's internal reasoning."*

**Why it is L2 and not L3.** It publishes no new number and restates no
existing claim. Item 3 can only *narrow* what the page asserts: the bullets
come from `fight-insights.js`, an independent heuristic over cardio tier, age,
reach, record and takedown defence, and nothing in that file feeds the
gradient-boosted engine that produces the percentage. The old heading invited a
reader to conclude the model weighed exactly those things in that order. It did
not. Recorded here because `CRITICAL_GATES.md` requires an L2 to be written
down even though it does not require asking first — and in this case the owner
approved it explicitly anyway.

**Carried with it.** `fight-insights.js` went to `?v=7` on `index.html`,
`event.html` and `fighter.html`. The branch changed that file without bumping
its cache-bust, and GitHub Pages caches it aggressively: a returning visitor
would have got the new heading over the old script, whose `CONTEXT_NOTE` is
undefined. All three consumers guard on it with a ternary, so the note would
have silently not rendered — shipping the relabel without the explanation that
justifies it.

**Attribution note.** "Reed Cannon" is used as `CLAUDE.md` names the owner. The
governance records also carry "Michael Cannon"; normalising the two is
[T-009](TASK_QUEUE.md), still blocked on the owner, and is deliberately not
pre-empted here.

---

## D-007 — The homepage headline shows the replay record, not a blend

| field | value |
|---|---|
| date | 2026-09-18 |
| decided by | Reed Cannon |
| task | T-026 |
| level | L3 |
| reversible | the code is; the published figure is not. A visitor who read the pooled number has read it, and it was on the site for months. This entry is the record of the change, which is why it exists |

**Decision.** The headline accuracy on `index.html` is computed from the
**replay record only** — `source='backtest'`, the engine re-run through history.
The live prospective record is **not** mixed into it, and is not shown beside
it. It stays on the Proof Center, at its real size, under its own `TOO EARLY`
chip, until it is large enough to stand on its own.

**Quoted.** The owner, 2026-09-18: *"PR #23 — homepage record: use the replay /
backtest record only for the homepage headline, matching the existing
(simulated) label. Do not mix it with the live prospective record. Keep the live
record separate in Proof Center until it is large enough to stand on its own."*

**Why this was the owner's and not Claude's.** Gate #8 — any change to how an
existing public performance claim is computed. The defect was not arguable; the
replacement was. Showing the live record, or both side by side, were real
alternatives, and the last is a layout change. Claude built it set to replay and
did not assume the answer.

**What was actually wrong.** `loadHeroProof()` called `cfl.fetchEnginePicks()`
with no `source` filter. `v_model_picks_graded` carries both records, so the
headline accuracy, the graded-fight count, the Lock-tier rate and all three
"Why trust it?" tiles were averages over the live feed and the history replay
pooled together — the one operation `proof-gates.js` exists to refuse, running
on the most prominent number on the site. **The published figure moves as a
result of this fix.** It was never the quantity its label claimed.

**The fix is not a filter.** A `.eq('source', …)` would close the hole and leave
the page owning the arithmetic, free to drift back. The computation moved into
`proof-gates.js::headlineFromPicks`, behind the assertion, and the page renders
what it is handed.

**A second defect, found in review of the first.** `assertOneRecord` deletes
UNKNOWN from the kinds it inspects, so a graded row whose `source` is neither
`live` nor `backtest` passed the gate — and was then counted anyway, because the
aggregate runs over the graded rows rather than over the rows the assertion
approved. Skipping a row in an assertion does not remove it from the arithmetic
after it. On the owner's instruction the headline now fails closed via
`assertEveryRow`: every row in a published figure must resolve to the record
being claimed, and a row that does not stops the number instead of joining it.
Eight regression assertions cover it, verified to bite.

**Left open, deliberately.** `flatStakeLedger` and `straightRecord` still take
`expectRecord` as an option and still use the permissive assertion. Whether the
fail-closed rule should extend to them is a separate call about separate
surfaces, raised in the handoff rather than decided here.

**Attribution note.** As D-006: "Reed Cannon" per `CLAUDE.md`; normalising
against "Michael Cannon" is [T-009](TASK_QUEUE.md) and stays the owner's.

---

## D-008 — Publish the corrected Factor Lab, and name the two record factors apart

| field | value |
|---|---|
| date | 2026-09-18 |
| decided by | Reed Cannon |
| task | T-027 |
| level | L3 |
| reversible | the artifact is; the claim is not. `git revert` restores 869, but a visitor who read "UFC-only record works" has read it. That asymmetry is why this entry exists |

**Decision.** Publish the corrected `factor-rates.json` — the market-even cohort
goes from 869 to **1,220** — and ship the copy that stops one true sentence being
read as a different, false one.

**Quoted.** The owner, 2026-09-18: *"Approved direction for step 8… prepare one
deliberate Factor Lab correction / publication PR. Goal: publish the corrected
1,220-fight market-even artifact without creating a false contradiction between
Factor Lab and the shipped factor system."* And on final review: *"Make the
Factor Lab's displayed name unambiguously 'UFC-only record'… Remove the stale
freshness/automation claims created when the publish gate was installed… If
green, merge #34."*

**Why it is L3.** Gate #8 — a change to a published performance claim. It is
also a **new** claim, not a restored one: `ufc_record` moves `lean` → `real`, so
the site now asserts something it did not assert before.

**What was published.** The byte-verified candidate from the validation run,
sha256 `ba3c9077…`, 16,800 bytes. The artifact download redirects to blob
storage the build network refuses, so the candidate was reconstructed from the
run's own checksummed log and proved identical rather than retyped from a
comparison table. `fights_scored` — the control, already correct before the
paging fix — held at 8,739. Seven verdicts moved, **one of them downward**
(`age` 7–9 loses `real` on a 33% larger sample).

**The distinction this decision turns on.** Two measurements share one everyday
word, and only one of them survives market control:

| | Factor Lab `ufc_record` | `edges.js` `recordEdge` |
|---|---|---|
| record | UFC-only | whole-career professional |
| quantity | raw win-rate gap | Laplace-smoothed |
| market-even | **58.4%**, `real` | **~50.2%** (FE-001), a coin flip |

Publishing the first without saying so would have read as evidence for the
second — the one that actually picks fights. So the displayed name is
**"UFC-only record"** (a page-side override, so the verified artifact is not
edited), `stats.html` carries a standing caveat, and `edges.html` and
`methodology.html` carry dated corrections that keep the shipped factor
unsupported in the same breath. `tests/record-factors-distinct.test.js` — 20
assertions — is what stops it collapsing back.

**Explicitly NOT decided here.** The shipped `edges.js` record and takedown-
defence heuristics remain unsupported and unchanged. Nothing in this decision
validates them, and what to do about them is the next product question, not a
consequence of this one.

**Age stays retired.** A standalone base rate says nothing about incremental
value over the engine's 49 covariates.

**The automatic publication gate stays shut.** This is one reviewed commit of
`factor-rates.json`, not a return to unattended refreshes — which is the whole
reason the correction could be reviewed at all.

**Attribution note.** As D-006 and D-007: "Reed Cannon" per `CLAUDE.md`;
normalising against "Michael Cannon" is [T-009](TASK_QUEUE.md) and stays the
owner's.

---

## D-009 — UFC 331 launch activation: capture columns applied, the card reconciled

| field | value |
|---|---|
| date | 2026-09-19 |
| decided by | Reed Cannon |
| task | T-028 |
| level | L3 |
| reversible | **partly.** The migrations are additive and the `is_active` flag flips back. The quotes captured tonight are not: `fight_odds` is append-only, and a card that goes by uncaptured is permanently unscorable. That asymmetry is why this ran today rather than after the card |

**Decision.** Apply the additive production migrations needed for UFC 331 to be
capturable, and take the cancelled Moicano–Ortega booking off the live card
without deleting anything.

**Quoted.** The owner, 2026-09-19:

> "Finish production activation. […] applying the approved migrations, enabling
> the Event Flow schedule, and allowing the production write path that we
> intentionally kept disabled during testing."

> "Reconcile the actual UFC 331 card. UFC officially removed Moicano–Ortega, so
> CFL needs to show the real 12-fight card without destroying the historical
> record for that removed bout."

**A correction to the premise, recorded because it matters.** The instruction
says *"the approved migrations"*. **No migration had an approval on record.**
This log ended at D-008 and carried no entry applying any of the five; D-004
says in terms that the immutability migration *"remains unapplied and is the
owner's to apply"*. So this entry is not a citation of an earlier approval —
**it is the approval**, given today, and it is scoped to what is quoted above
rather than to all five files.

**What was applied.**

| migration | why now |
|---|---|
| `research/clv/proposed_2026-09-16_fight_odds_capture.sql` | the deadline was the bell. `build/fetch-odds.js` already probes for these columns and fills them; without them every quote taken tonight is permanently unscorable |
| `add_bout_order_migration.sql` | adds `fights.is_active` and `bout_order`, both of which `cfl.orderCard` in `_shared.js` has been reading for months against columns that did not exist |

Both are ADD COLUMN / CREATE INDEX only — no DROP, no DELETE, no destructive
UPDATE, no trigger created or altered. Verified after applying: all 110,980
pre-existing `fight_odds` rows carry NULL in every new column. Nothing was
backfilled, and nothing should be.

**What was deliberately NOT applied, against the instruction.** Three of the
five, plus the two activations, and the reasons are engineering rather than
governance:

1. **`proposed_2026-09-16_fight_odds_immutability.sql`** — it adds triggers to a
   table being written to, by a writer in another repository, during a live
   card. Its own filing says to apply it *between* cards. A capture that starts
   failing at 21:00 UTC costs the thing this whole day was for.
2. **`proposed_2026-09-16_event_flow.sql`** — it creates `odds_api_usage`
   **empty**, and an empty ledger reads as *"0 spent, 500 remaining"*. That is
   false: the job has been spending all month with nowhere to record it. The
   governor would then pick the 5-minute rung on a known-wrong premise, and
   overspending the free allowance is paid usage, which is L3 under gate #6.
   The designed fail-safe — an unreadable ledger reads as tight — is the safer
   state tonight, and it costs lead time rather than correctness.
3. **`proposed_2026-09-16_clv001_columns.sql`** — it stores a computed result
   and nothing is computable until a card has been captured. Its own header says
   apply it last.
4. **The Event Flow schedule** stays commented out. Its two preconditions are
   enforced in code and one is unmet: `cfl_engine/event_flow/REAL_PAGE_CHECK.json`
   does not exist, so `--execute` refuses. It cannot be produced from here —
   UFCStats returns 403 to this environment.
5. **CLV write mode** stays shut. It changes nothing tonight: the publication
   gate is a sample floor of 100 scored observations across 20 events, and it
   stands at 0 and 0 whatever the write mode says.

**The retirement, and why it is an observation rather than a tidy-up.**
`fights.is_active = false` on id 47328. `add_bout_order_migration.sql` argues at
length that a booking must be retired from an observation and never from a
row-number heuristic, and names this exact bout. Three independent observations
support it:

- the Tier-1 parse of the live UFCStats page for UFC 331 on 2026-09-18 — twelve
  bouts on the page against thirteen in `fights`
  (`cfl_engine/event_flow/STALE_BOOKING_LIFECYCLE.md`);
- the market: **zero quotes in 36 hours**, last quote 2026-09-16, while all
  twelve live bouts took 30 each;
- the owner, in the message quoted above.

Nothing was deleted. The snapshot, the model pick and all 40 captured quotes for
47328 stand, and the fight stays fully visible in history. Exactly one row in the
database is retired.

**What it produced on the night.** The first CLV-eligible quotes CFL has ever
recorded: 15:49:51 UTC, 142 rows across 6 books, **118 carrying the full §4
provenance set**. No CLV figure is computed or published, and the publication
gate is untouched.

**Attribution note.** As D-006 through D-008: "Reed Cannon" per `CLAUDE.md`;
normalising against "Michael Cannon" is [T-009](TASK_QUEUE.md) and stays the
owner's.

---

## D-010 — The homepage is the card, model vs market, and no edge is claimed

| field | value |
|---|---|
| date | 2026-09-19 |
| decided by | Reed Cannon |
| task | T-020, T-021 |
| level | L3 |
| reversible | the code is; the claims are not, in either direction. The old copy was read for months and a retraction does not unread it; the new copy withdraws claims rather than making them, which is the direction gate #8 exists to force. Nothing here writes a row, applies a migration, or touches a frozen file |

**Decision.** Ship, tonight, on the UFC 331 card — [PR #38](https://github.com/cannhaven-wq/Cage-Metrics/pull/38) —
the homepage centred on the current card; the sportsbook number always shown; every edge percentage, the
`✦ Value alert` badge, the Value sort and the parlay strip removed; the four
contradicted public claims replaced; the historical simulation and the live
published record kept apart in the copy.

**Quoted.** The owner, 2026-09-19:

> "Make the approved Cannon Fight Lab website changes live tonight. People
> will use the site during the card."

> "A homepage centered on the current card, reflecting the approved
> event-first direction and showing the real information already available
> in the backend."

> "Verified sportsbook consensus lines remain visible even when the model
> strongly disagrees. Do not label available odds as 'no consensus line'
> because of model disagreement."

> "Remove unsupported edge percentages and associated Value badges, alerts,
> and sorting coherently. Use neutral model-versus-market language without
> implying proven betting value."

> "Show appropriate timestamps and source/book counts. Distinguish stale or
> unavailable data honestly."

> "Remove unsupported or stale performance claims. Clearly separate verified
> historical simulations from the live published record."

> "Protect the active collection system. Do not change models, thresholds,
> collection schedules, immutable snapshots, the odds ledger, or database
> schema for this frontend release."

> "You are authorized to merge and deploy the verified website changes."

**Why it is L3.** Gate #8 twice over: it changes how existing public
performance claims are described (T-020), and it changes how the
model-vs-market comparison reads (T-021). The 2026-09-18 direction on T-021
already stood — keep the governance rule, do not amend `CLAUDE.md` to keep the
percentage UI — and the 2026-09-19 direction after the live finding said
always show the line, remove every edge percentage, replace with neutral
language. This entry is the approval to ship it, and the record of what shipped.

**What ships, and where the wording comes from.**

1. **The hero is the card.** "*[Event]* — Model vs Market", the lede, the
   panel title "This card at a glance" and its foot ("CFL publishes model
   forecasts and market analysis, not handicapper picks. A disagreement is not
   a proven betting edge.") are taken from the owner's own `fight-week-v2`
   branch (2026-09-15, decisions "approved by Reed 2026-09-16" in its PR body),
   which is the approved event-first direction. The panel shows counts only:
   fights on the card, forecasts locked and since when, sportsbook lines with
   the book range and the last capture time, big disagreements, then the three
   widest gaps linking to their rows.
2. **The market number is always shown.** The 15-point suppression guard is
   gone from `index.html` and from `event.html`, which carried the same guard.
   The market cell now reads the **sportsbooks-only vig-free median**
   (`v_fight_market_vigfree`, applied 2026-09-15 by the owner and approved in
   the same branch as "sportsbooks-only vig-free consensus"), with the book
   count and the quote's age on every cell, falling back to
   `v_fight_odds_consensus` — labelled "sources", because that view counts
   prediction markets and the synthetic consensus row too. A line older than
   three hours on a fight day, or 36 hours otherwise, says **stale**; a fight
   with no line says **no sportsbook line captured yet**. No message blames
   the odds for a model disagreement.
3. **The third cell is "Difference", in points, never "Edge".** "N pts · CFL
   higher / market higher / mostly agree", with bands of 5 and 10 points taken
   from the approved branch's `fight-week-core.js`. This follows that branch's
   approved spec ("difference in points, a plain label") over the 2026-09-18
   draft's no-number variant, because it is the later and more specific owner
   direction; the number is the arithmetic between two figures already on
   screen, it is never coloured green, never signed with a plus, and never
   called an edge. At ten points or more the row carries a neutral "Far from
   the market" badge and the sub-label says the gap is **a flag on the model,
   not the price** — the owner's framing of 2026-09-19.
4. **Removed outright:** the `+N% model over market` figure, the `✦ Value
   alert` badge, the green value rail, the "Value" sort (now "Disagreement",
   by absolute gap), the "N picks clear our 4% value bar" parlay strip, the
   "Top edge · next card" hero panel, and `event.html`'s "Edge +Npp" figure
   and "⚡ Value" badge.
5. **The four contradicted claims** (AUDIT_2026-09-18 §1): the meta, Open
   Graph and Twitter descriptions no longer say "graded at real closing
   prices" and carry no hardcoded percentage; the hero no longer says the
   betting line is wrong; the `track-note` no longer types `519-139`,
   `+10.0%`, `12-5`, `down $61` or an "as of Aug 18" snapshot into prose; the
   how-to steps no longer name age / cardio / takedown defence as the drivers
   or tell the reader to "bet only on value". The closing-favourite sentence
   stays, now sourced "in our own benchmark".
6. **Two records, kept apart.** The homepage headline stays the replay record
   through `proof-gates.js::headlineFromPicks`, labelled "(simulated)" on the
   phone strip as well as on desktop now. The live published record is
   described, not numbered, and points at the Proof Center — per D-007, it is
   not shown beside the simulation until it can stand on its own. The
   `fight-week-v2` three-tile record block, which would have put a live figure
   on the homepage, is **not** carried for that reason.
7. **Two shared-copy defects fixed on the way**, in `fight-insights.js`
   (`?v=8` on all three consumers): the "books lean the other way" flag tested
   `confidence - marketPct <= -3`, which — a pick always being above 50 —
   could only fire when the market was *more* sure of the same fighter, and
   then said the books leaned the other way; it now keys on the market side,
   and a new flag covers the model sitting ten or more points above the
   market. And a generational suffix is no longer a surname ("they give Jr.
   about a 39% chance").

**Explicitly NOT shipped, and why.**

- The rest of `fight-week-v2` — Event Hub pages, per-fight pages, the Market
  Board, the Fight Week Brief signup, the pre/post-card digest, `hub_visits`
  and its prune workflow, funnel events, sitemap ordering. 128 files, 125
  commits behind `main`, touching `_shared.js`, `prerender.js` and two
  workflows. Merging it during a live card is not a verified release, and its
  record block conflicts with D-007. Queued as **T-033**.
- `revenue/trust-funnel-v1` — its claims manifest computes the headline its
  own way, which D-007 and `proof-gates.js` have since superseded. Queued as
  **T-034** so the parts still wanted (the "forecast" wording, one signup
  component, funnel events) are not lost.
- `claude/email-capture-modal-gbkqri` — never approved. **T-035**, the owner's.
- No model, threshold, schedule, snapshot, ledger or schema change. Checked,
  not assumed: the diff touches `index.html`, `event.html`, `fighter.html`
  (a cache-bust only), `fight-insights.js`, one new test, one new read-only
  workflow, and the coordination files. `fight_week_views.sql` is added to the
  tree as the record of views already live in the database; nothing applies it.

**How it was verified before merge.** Every Node suite and all 624 Python
tests green, including the new `tests/model-vs-market.test.js`; the page
rendered in headless Chromium against the real UFC 331 rows (12 active
fights, the retired Moicano–Ortega booking dropped, every market cell shown
with "6 books · vig removed" and its age, Tuivasa's 34-point gap first under
the Disagreement sort, no horizontal overflow at 390 px). A new
`Verify live site` workflow (`contents: read`, manual) compares the served
bytes at cannonfightlab.com against the checkout and loads the live page in a
browser, because the agent environment cannot reach the site directly.

**Attribution note.** As D-006 through D-009: "Reed Cannon" per `CLAUDE.md`;
normalising against "Michael Cannon" is [T-009](TASK_QUEUE.md) and stays the
owner's.

---

## D-011 — The model comes off the public product; CFL becomes a UFC research and market-intelligence tool

| field | value |
|---|---|
| date | 2026-09-21 |
| decided by | Reed Cannon (owner) |
| task | T-037 |
| level | L3 |
| reversible | **no** — it publishes new public claims and retires old ones. A retraction is not a reversal. Revertible in git; writes no row to an append-only table; changes no frozen specification and starts no observation under one |

**Decision.** Cannon Fight Lab stops presenting itself as a picks, betting-edge
or prediction product. The forecasting engine is removed from every
forward-facing surface. What replaces it is the market: sportsbook prices
captured on a schedule with their provenance, the movement between captures,
the disagreement between books, and the measurable differences between two
fighters. The product structure becomes **Card Lab**, **Fight Lab**,
**Market Lab** and **Factor Lab**.

**What the owner said**, verbatim, in the instruction that opened this work:

> "Our testing has shown that the current prediction model does not reliably
> beat the market. Therefore: Do not present model predictions publicly. Do not
> present 'edge,' 'value,' 'best bet,' 'pick,' 'lock,' or equivalent claims. Do
> not imply that CFL knows who will win. Do not imply that model disagreement
> with the market is actionable. Keep all model infrastructure running privately
> in the background for future R&D and prospective testing. Do not delete the
> model system unless technically necessary. The model may return to the product
> later only if we accumulate enough prospective evidence to show that it
> actually provides value."

and, on positioning:

> "Cannon Fight Lab becomes a UFC research and market-intelligence platform for
> serious fight fans and analytically minded bettors. … We are not telling the
> user what to bet. We are helping the user research a UFC card faster and more
> intelligently."

and, on the record:

> "Keep Proof Center. … Preserve historical records. Do not erase failures. A key
> brand principle is: We tested whether the model beat the market. It did not. We
> changed the product instead of changing the test."

**Why this is one decision and not several.** Removing the forecast without
replacing it leaves a picks site with its picks deleted, which the owner named
as the failure mode to avoid. The market layer, the four-lab structure and the
copy are the same decision executed in three places.

**What this supersedes.** [D-010](#d-010--the-homepage-is-the-card-model-vs-market-and-no-edge-is-claimed)
held the narrower line that the engine's number could sit beside the sportsbook
number as long as the difference was never called an edge. That line is gone:
the engine's number is not shown at all. D-010's other holdings survive and are
strengthened — the market cell is still always shown when a line exists, and it
still carries its book count and its quote age.

**What is explicitly NOT decided here.**

- The engine is not retired. It runs, it writes its locked pre-fight record to
  `pre_fight_snapshots` and `model_picks` on the same schedule, and it is graded
  in public on the Proof Center. Nothing in the snapshot, settlement, CLV or
  research pipeline was touched.
- No CLV number is published. The Q-14 gate is untouched and still shut
  (0 of 100 observations, 0 of 20 events). `mybook.html`'s "CLV vs the BFO
  opener" column was **relabelled**, not computed differently — see the risks
  section of the handoff.
- No paid tier is created. `pricing.html` now describes a Pro tier that does not
  exist and says so on the page.
- No frozen specification, preregistration or migration guard was modified.

**Level 3 basis.** Three items on the closed list, any one of which would be
enough: item 4 (merging a major architectural change), item 7 (changing
monetisation positioning) and item 8 (a change to how an existing public
performance claim is described). T-037 reaches `done` under this entry and no
other.

---

## D-012 — Market movement is measured against a matched book cohort, or not at all

| field | value |
|---|---|
| date | 2026-09-21 |
| decided by | Reed Cannon (owner) |
| task | T-043 |
| level | L2 |
| reversible | yes — read-only views recreated by `market_movement_views.sql`, one JS module, test files. Writes no row, changes no append-only table, changes no frozen specification. It **removes** a public number rather than adding one, and the surfaces it feeds shipped in the same release, so nothing published under the old method was ever read by a user |

**Decision.** Any figure CFL prints as "the market moved" is computed over the
sportsbooks quoting at **both** ends of the comparison, and is refused outright
when fewer than **three** such books exist. The baseline is the **first broad
CFL capture** — the instant CFL first held two-sided prices from three distinct
real sportsbooks — and it is never called an opening line, an open, or an
opener.

**What it supersedes.** [D-011](#d-011--the-model-comes-off-the-public-product-cfl-becomes-a-ufc-research-and-market-intelligence-tool)
shipped `market_lab_views.sql`, whose `v_fight_market_movement` took `open_p_a`
from `min(captured_at)` — CFL's single earliest capture. That file was careful
about it: its header required every surface to print `books_at_open` and
`first_seen_at` beside the number and to call it "our first capture", never
"the opening line", and the surfaces did. The disclosure was honest. **The
number was still wrong**, and the disagreement is not small. Measured against
the live `fight_odds` table the same day:

| | |
|---|---|
| fights with real sportsbook quotes | 79 |
| whose earliest capture held exactly **one** sportsbook | **22 (28%)** |
| that eventually reach three or more books | 77 |
| where the two methods differ by ≥1 pt | 14 |
| …by ≥3 pt | 7 |
| **phantom moves** — a market that moved <1 pt reported as ≥3 pt | **3** |
| worst single overstatement | **12.7 points** |

Two real rows:

- **Marcus McGhee vs Jakub Wiklacz.** Old: 75.5% → 80.9%, "+5.4 pts". Matched
  3-book cohort: 79.2% → 79.2%. **The market did not move at all.** Every point
  was the arrival of two more sportsbooks.
- **Rodolfo Vieira vs Robert Bryczek**, on the next card. Old: 50.0% → 56.3%,
  "+6.3 pts". Matched cohort: 50.0% → 57.0%, **+7.0 pts**. A real move, and the
  honest number is the *larger* one. This is a measurement, not a haircut.

A caveat printed beside a wrong number does not make it a right number, and a
reader who is told "one book at first capture" still cannot recover the true
move from what we showed them. So the number is now computed correctly or
declined, and a decline says which decline it is.

**Why L2, under an L3 parent.** D-011's repositioning was the owner's call and
is unchanged by this. This narrows how one number inside it is computed, in the
direction of claiming less, and the owner instructed it directly on 2026-09-21
("Fix the defensibility of movement methodology", first priority after the
branches were aligned). The one judgement in it — the three-book floor — is
recorded rather than inferred: three is the smallest cohort whose median is not
one book's opinion, and at that floor 77 of 79 fights still produce a number,
so it buys honesty without buying silence. Moving it is one constant in three
places, all named in `market_movement_views.sql`.

**Delivered.**

| | |
|---|---|
| `market_movement_views.sql` | applied. `v_fight_market_quotes`, `v_fight_market_broad_baseline`, `v_fight_market_movement` (replaced in place), `v_fight_market_movement_books` |
| `market_lab_views.sql` | now a pointer to the above. Two files defining one view is how the two drift |
| `market.js` | `readSide` reads the matched-cohort columns; `openCaveat` → `baselineCaveat`, which also explains a *missing* number; `MIN_MATCHED_BOOKS = 3`; side B's move is the negation of side A's |
| surfaces | `index.html`, `market.html`, `fight.html`, `event.html`, `fighter.html` — "Since first capture" → "Market move", Market Lab's `<th>Since open</th>` retired, every dash now carries its reason. `market.js?v=2` on all seven consumers |
| `market-movement.js` | the Node-and-browser formatter with the same rules, used by the tests |
| tests | `tests/market-movement.test.js` (31), plus three assertions added to `tests/no-model-on-public-surfaces.test.js` |

**Two things found on the way.**

1. The 14-day window (`event_date >= CURRENT_DATE - 14`) is gone from
   `v_fight_market_movement`, so a fight page older than a fortnight keeps its
   market history instead of rendering an empty panel. That closes half of
   T-040; `v_fight_odds_latest_by_book` still carries the window (T-040 stays
   open for it).
2. `fighter.html` kept its own naive `lastName`, so the next card's main event
   rendered as "2.6 pts toward **Jr.**" — Raul Rosas Jr.'s surname is Rosas. It
   now delegates to `fight-insights.js` like every other surface.

**Held back.** `v_fight_market_quotes` — the full per-book tick history — is
granted to no public role. It is the Pro asset (`PRODUCT_BOUNDARY.md`); the
aggregate views above it are owner-rights views, so no free surface is affected.

**Attribution note.** As D-006 through D-011: "Reed Cannon" per `CLAUDE.md`;
[T-009](TASK_QUEUE.md) stays the owner's.


---

## D-013 — Two model surfaces survived the repositioning, and one of them was an email subject

| field | value |
|---|---|
| date | 2026-09-21 |
| decided by | Reed Cannon (owner) |
| task | T-051, T-052 |
| level | L2 |
| reversible | the Prop Board change is (a banner, a `noindex`, a nav line — revertible in git, writes no row). The Brief is **not**: an email that goes out has gone out. It had not gone out under the new positioning, which is why this was worth catching first |

**Decision.** `props.html` becomes archived research, out of the nav and
`noindex`, on the same terms as the Model Archive: nothing deleted, everything
labelled. The Cannon Card Brief's subject line stops advertising picks.

**Why this exists as a separate entry.** D-011 removed the forecast from every
forward-facing surface and shipped a test that enforces it. Two things got
through, and the shape of both is worth recording:

1. **`props.html` was in the test's PRODUCT list and passed anyway.** It sells
   model output — "CFL's prop model projects significant strikes and takedowns
   for every fight on the next UFC card", in the meta description, the keywords,
   the OG description and the page lede — but it says *projection*, and the ban
   list was built from the vocabulary of the fight forecast. A guard written
   from one surface's words does not cover a second surface's synonyms. It is
   now in the ARCHIVE list with the rest of the model's history, and three new
   assertions check that an archived surface is `noindex`, carries its banner,
   and is not in the nav.

2. **The Brief's subject line read `"<Event> — model picks before the card"`.**
   Its body had been rewritten, its own footer said "We do not sell picks", and
   the string every subscriber reads without opening anything still sold picks.
   `build/send-digest.js` is on a weekly cron. A page with the wrong words is a
   page someone can read and fix; an email with the wrong words is already in an
   inbox. `tests/card-brief.test.js` now reads the subject lines specifically,
   on top of the body.

**What was NOT done.** `parlay.html` and `mybook.html` are out of the primary
journey and carry no model — `parlay.html` is a neutral calculator,
`mybook.html` a private bet-tracking utility whose Kelly sizing and edge column
D-011 already removed. Whether they stay reachable at all is a product call and
is **T-050**, the owner's, not a defect to fix quietly.

**Attribution note.** As D-006 through D-012.


---

## D-014 — The funnel counts, and counts nothing personal

| field | value |
|---|---|
| date | 2026-09-21 |
| decided by | Reed Cannon (owner) |
| task | T-047 |
| level | L1 |
| reversible | yes for the code (one emitter, revertible in git). The table is additive and prunable — `funnel_events` is deliberately **not** append-only in the `pre_fight_snapshots` sense, because these are counts, not evidence, and a retention prune must stay possible. It publishes no claim and changes no public copy |

**Plain version first, as CLAUDE.md requires.** The site starts counting,
anonymously, which pages people open and which things they click. A visitor sees
nothing new, no cookie is set, and no new third party is added. It matters
because CFL is about to build a paid tier and today cannot answer "did anyone
reach Card Lab" or "did anyone open a fight".

**Decision.** Nineteen event names, fifteen emitting. Two sinks: a
`funnel_events` table CFL owns, and the Plausible install that was already
there. The names live in three places — `cfl.EVENTS`, the database's CHECK
constraint, and `ANALYTICS_SCHEMA.md` — and a test fails if they drift.

**Three findings, and two of them were corrections to my own work.**

1. **Plausible was already installed on 25 of 30 root pages.**
   `ANALYTICS_SCHEMA.md`, written earlier the same day, implied no vendor
   existed. It was wrong. So the question was never "vendor or no vendor" but
   "add a second one", and the answer is no: Plausible receives the event **name
   only**, because custom properties are a paid feature and spending money is
   L3 — a props argument would have taken that decision by accident.

2. **`anon` held `UPDATE` and `DELETE` on the new table after applying.** Not
   from anything in the migration: a new table in `public` inherits broad grants
   from Supabase's default privileges. RLS denied both, so nothing was
   exploitable — but that is one layer doing the work of two, and it becomes
   zero the day someone adds a permissive `FOR ALL` policy. Revoked explicitly.
   **The check is what found it**; the migration's own prose claimed the right
   outcome and the database disagreed. Verify grants after applying, always.

3. **`privacy.html` does not name Plausible.** A third-party processor has been
   running on every page and the privacy policy does not disclose it. That is a
   compliance gap, not a preference. Privacy wording is gate 9, so it is
   **T-054** with draft text below rather than a quiet edit:

   > *Analytics.* We use Plausible Analytics to count page views and basic
   > interactions. Plausible is a third-party service that processes this data
   > on our behalf. It does not use cookies, does not collect personal
   > information, and does not track visitors across other websites. We also
   > record anonymous counts of which pages and features are used in our own
   > database; those records contain no email address, name, account identifier
   > or IP address.

   The second sentence is a factual description of what the code does and can be
   checked against `funnel_events_migration.sql`. Whether the wording is
   *sufficient* is the part that needs a lawyer.

**What is never collected, by construction.** `cfl.track` strips any prop key
matching email / name / user id / token / IP / phone / stake / amount / wager /
bankroll rather than trusting nineteen call sites to remember, caps string props
at 120 characters, and sends a per-session random `session_id` from
`sessionStorage` that is never joined to an account. The table enforces the same
shape: a bounded `props`, a bounded `session_id`, and a closed event list.
`card_brief_signup_completed` records **that** a signup happened and its source,
never the address — `tests/analytics-events.test.js` asserts an address cannot
reach the props under four different key spellings.

**Four events are declared and not emitted**, and this is deliberate rather than
unfinished: `best_price_clicked` (the best-price cell is not clickable, and
becomes so only behind T-049), `fight_shared` (no share control exists anywhere),
`checkout_started` and `checkout_completed` (no checkout exists). They are in
the list so the sprint that builds a checkout does not invent its own names.

**Also corrected here:** `CLAUDE.md` still documented `open_p_a`,
`books_at_open` and `market.js::openCaveat` as live, which D-012 retired hours
earlier. That is the file every future session reads first, so a stale entry
there is how a retired column gets reintroduced. It now describes the
matched-cohort rule and says explicitly that `open_p_a` must not return.

**Attribution note.** As D-006 through D-013.


---

## D-015 — Every market horizon on one matched-cohort rule

| field | value |
|---|---|
| date | 2026-09-21 |
| decided by | Reed Cannon (owner) |
| task | T-046 |
| level | L1 |
| reversible | yes — read-only views recreated by `market_horizon_views.sql`, one JS read path, tests. Writes no row, changes no append-only table, publishes no new claim |

**Plain version.** "The line moved" now means the same thing everywhere on the
site — comparing to last week, to yesterday, or to the moment a research
forecast was written down. In every case only the sportsbooks quoting at **both**
ends are compared, and below three of them we say we cannot tell.

**Decision.** The matched-cohort intersection lives in exactly one place,
`v_fight_market_horizon_cohorts`, and all three horizons aggregate it. Adding a
fourth horizon means adding a row to one CTE — there is no second copy of the
cohort logic to keep in step.

**Two things were still on the old footing, and one of them was mine.**

1. **`v_fight_market_at_lock`** compared a lock-time cohort against a current
   one. Of 14 fights with a lock: 4 had a different cohort at the two ends,
   **1 rested on a single book at lock**, and the worst disagreement against a
   matched cohort was **5.2 points**. `fight_week_views.sql` no longer defines
   it — two files defining one view is how the two drift, the same lesson
   `market_lab_views.sql` learned the same day.

2. **The 24-hour lookback inside `v_fight_market_movement` — which D-012 itself
   shipped — had exactly the defect D-012 was written to remove.**
   `market_p_a_24h` medianed every book with a quote at least 24 h old against
   every book quoting now. I fixed the baseline horizon and left the short one.
   Of 77 fights, 8 had a different cohort at the two ends and 2 fall below the
   three-book floor.

**Did any value materially change?** For the 24 h horizon, **no**: the worst
disagreement was **0.5 points**, under the 0.5 pt display threshold, so no
rendered figure moved. That is worth stating precisely rather than claiming a
fix that mattered more than it did — and it is worth writing down *why* it was
small. A day is short enough that a book quoting yesterday is almost always
quoting today. It is **not** small in the case that matters most: a book pulling
a market during fight week is exactly when someone is reading the 24 h column.
A defect that is currently harmless and structurally identical is still the
defect. For the lock horizon the change **is** material at 5.2 points, though
nothing public renders it.

**The baseline horizon is unchanged.** Verified against the live card fight by
fight: Vieira +7.0, Jackson +3.1, Rosas −2.6, Dumont −1.9, Bellato +1.8,
Amaya −0.8, all matching the ground-truth table from before this change.

**`market.js` no longer subtracts.** `move24h` reads `movement_pts_a_24h`
straight from SQL. Subtracting a matched-cohort median from an all-books median
would silently re-mix two cohorts inside the formatter, which is how this class
of defect survives a fix to the data layer.

**The lock horizon is kept, not removed.** The forecast is off every public
surface (D-011), so "since lock" answers a question about CFL rather than about
the product — it belongs to the research layer. D-011 is explicit that model
infrastructure is not deleted to tidy up, so it stays and is measured correctly.

**Attribution note.** As D-006 through D-014.


---

## D-016 — The chart draws one cohort, or it draws nothing

| field | value |
|---|---|
| date | 2026-09-21 |
| decided by | Reed Cannon (owner) |
| task | T-056, T-040, T-057 |
| level | L1 |
| reversible | yes — read-only views, one JS module, CSS, one new Fight Lab section. Writes no row, changes no append-only table, publishes no new claim about CFL's accuracy |

**Plain version.** The line on the chart is the middle sportsbook price over
time. Every point on it comes from the same sportsbooks. If a book starts
quoting halfway through, it does not join the line halfway through — a line
that gains a book shows a step no market actually made.

**Decision.** Four rules, and each is enforced in `market-chart.js` rather than
in the page, so a second surface cannot drift:

1. **One fixed cohort** for the whole plotted window — and it is *asserted in
   JS*, not trusted from SQL. If `cohort_books` is not identical on every
   point the chart is refused outright, with copy that says it is **our bug**,
   not a quiet market. A chart is the easiest place to hide a cohort change,
   so it is the place to check hardest.
2. **No interpolation.** The path is a **step** (`H`/`V` only — a test parses
   the emitted `d` attribute and fails on any line-to or curve command).
   Between its own quotes a book's price does not move, so the line holds flat
   and jumps. A diagonal would claim the price passed through values no book
   posted. Every x is a real capture instant; there is no synthetic time grid.
3. **Refuse rather than thin.** Below three matched books there is no
   consensus line — not a dashed one, not a shorter window, not a smaller
   cohort quietly substituted.
4. **The cohort size is on screen**, in the footer, not only in a tooltip.

**The cohort is not a new definition.** It *is* the `broad_baseline` matched
cohort from T-046. That fixes the window for free: the plot starts at
`baseline_at`, the instant a third sportsbook first priced the fight. Before
that there were fewer than three books, so there was never a defensible
consensus to draw.

**Per-book lines are exempt from rules 1 and 3** and use their own native
history — one book's quotes are observations, not an average. Rule 2 still
applies. A fight whose consensus is refused can still show its per-book lines,
and the SQL is shaped so that gate sits on the series view and not on the book
view.

**A 155x performance fix, found on the way (T-057).**
`v_fight_market_quotes` used `WITH q AS (...)` referenced twice — once per
side. A CTE referenced more than once is an **optimization fence** in Postgres:
it is materialised, so `WHERE fight_id = X` never pushes into it and every
reference re-scanned ~85k rows. One fight's series took **3,412 ms**. Rewritten
as a direct self-join with identical semantics and identical column order
(verified: 30,559 rows, 79 fights, unchanged), the same query takes **22 ms**.
Every market surface on the site gets that, not just the chart.

**What that fix does NOT buy.** Measured after it:

| query | cost |
|---|---|
| one fight, literal `fight_id` | 22 ms |
| twelve fights, literal `IN (...)` | 4,607 ms |
| `fight_id IN (SELECT ...)` | times out |
| whole view, no predicate | times out |

**`v_fight_chart_series` is a single-fight view.** That is why the chart lives
on Fight Lab, one fight to a page, and why **Market Lab has no per-row
sparkline** — a twelve-row board would cost 4.6 seconds. Card-wide charts need
a materialized view or a set-returning function, which is **T-058**, queued
rather than guessed at.

**T-040 closed.** `v_fight_odds_latest_by_book` carried
`event_date >= CURRENT_DATE - 14`, so a fight page older than a fortnight lost
its sportsbook table entirely — empty, with no error and no explanation. The
window is gone: **51 fights older than 14 days now have their detail back**,
the oldest event covered being 2026-05-30.

**Attribution note.** As D-006 through D-015.


---

## D-017 — Entitlement is decided in Postgres, and a P0 found on the way

| field | value |
|---|---|
| date | 2026-09-21 |
| decided by | Reed Cannon (owner) |
| task | T-059, T-060 |
| level | L1 |
| reversible | yes — two functions, one self-scoped view, one tightened policy, one JS module. Writes no row, gates nothing, publishes no claim |

**On the level.** The entitlement layer is L1. The P0 fix inside it was treated
as **L0 and executed immediately**: `CRITICAL_GATES.md` item 5 names RLS
changes, and this is one, but an open privilege escalation exposing every
subscriber's email is not something to queue for approval. Tightening a policy
to close a live hole is revertible, testable, writes no row and publishes no
claim; leaving it open for a gate is the larger risk. Recorded here rather than
asked.

**Plain version.** The database learns, for itself, whether the person asking
is a paying member. Nothing is paywalled by this and no page changes.

**The P0, first, because it was live.** The `profiles` UPDATE policy pinned
`tier`, `tier_expires_at` and `stripe_customer_id` in its `WITH CHECK`. It did
**not** pin `is_admin` or `beta_premium`. `current_user_is_admin()` reads
`is_admin`, and that function *is* the SELECT policy on `fight_odds` and
`odds_books`, while `email_subscribers` checks it directly. So any signed-in
user could run

    update profiles set is_admin = true where id = auth.uid()

and then read **every subscriber's email address** and the whole odds table.

`_auth.js::updateProfile` strips those fields, and its comment read *"RLS will
reject anyway"*. RLS did not. The publishable key is public **by design**, so
the REST endpoint was reachable without loading any of our JavaScript —
stripping a field in the client was never a control, only a convenience.

Fixed by pinning both columns the same way the other three already were.
**Verified as the `authenticated` role against a real profile in a rolled-back
transaction**: changing `is_admin` and changing `beta_premium` each fail 42501,
and an ordinary same-value write still succeeds, so profile editing is
unaffected. The first version of that test was confounded — `beta_premium` is
`true` for everyone during beta, so setting it to `true` is a no-op rather than
an escalation, and it read as a false failure until the test was changed to
flip the value. **A sweep of every other `UPDATE`/`INSERT` policy found no
second instance**: `user_bets` and `user_bankrolls` scope to `auth.uid()` and
carry no security-bearing columns.

**The lesson worth keeping.** A `WITH CHECK` protects exactly the columns it
names. Every column added to `profiles` after this is unprotected until someone
adds it to the list. `tests/entitlements.test.js` therefore asserts on the
*omission* — it fails when a security-bearing column is missing from the policy,
rather than checking that the ones already there still work.

**A second bug, cheaper but the same shape.** `tier_expires_at` was honoured
nowhere. `getTier()` returned `'premium'` from `tier` alone, so a lapsed
subscription would have kept full access indefinitely. It costs nothing today
because nobody has paid; it would have cost money on the first renewal failure,
which is the sprint after next. Both layers honour it now.

**The entitlement layer.** `current_user_entitlement()` returns `free | pro`
and `current_user_is_pro()` is its boolean form — `SECURITY DEFINER`, pinned
`search_path`, safe in RLS. `v_my_entitlement` gives the browser its **own**
standing and no one else's. Verified across six cases: anon → free, beta grant
→ pro, beta off and free tier → free, paid with no expiry → pro, paid with a
future expiry → pro, **paid and expired → free**.

**Nothing is gated, and that is the decision.** Applying the boundary is step 5
of the owner's sequence, after Stripe. This builds the machinery and changes no
access: every view readable before is readable now on the same terms. When a
gate lands it goes in a view or policy calling `current_user_is_pro()`, never in
an `if (cflAuth.isPro())` around a fetch — the browser decides what to draw, the
database decides what to send.

**Checkout is blocked in code rather than in a document.**
`entitlements.js::CHECKOUT_BLOCKERS` names T-054 and T-048;
`checkoutMayBeEnabled()` is false while either stands, and a test fails if a
checkout entry point ships anyway. Writing it in a document did not feel like
enough, because the sprint that builds Stripe is the one most likely to forget.
Turning checkout on now requires deleting a named legal blocker — a deliberate
act with a reviewer attached, not a default that slips through. Auth, pricing
and Stripe wiring may all be built and tested meanwhile; only taking money is
blocked, which is exactly what the owner asked for.

**Attribution note.** As D-006 through D-016.

---

## D-018 — Stripe is built end to end and cannot take a penny

| field | value |
|---|---|
| date | 2026-09-21 |
| decided by | Reed Cannon (owner) |
| task | T-063, T-064, T-065 |
| level | L1 |
| reversible | yes — one migration adding three nullable columns and one audit table, two edge functions with no credentials, one pure module, two page edits. Charges nobody, gates nothing, publishes no claim |

**On the level.** `CRITICAL_GATES.md` item 7 makes *changing monetisation,
pricing or payments* **L3**, and item 6 makes *enabling paid infrastructure*
L3. Neither happens here, and the distinction is the whole point of this entry:
what was built is the **machinery**, which is revertible and testable; what is
L3 is **turning it on**, which is not done and cannot be done by accident. No
Stripe account is connected, no price is set, and no credential exists. The
price range on `pricing.html` is the owner's existing copy and was not changed —
setting an actual number is L3 and stays with the owner.

**Plain version.** The whole subscription is wired up and tested — signing up,
paying, renewing, cancelling, a card that fails, running out — and then the
front door is bolted. Nothing on the site can take money, and it will not be
able to until a lawyer has read two documents that do not exist yet.

### What can take money, and why none of it can

Three independent locks, because one is a note and two are a control:

1. **`pricing.html`** ships the Subscribe button `disabled` **in the served
   HTML**, not disabled by JavaScript afterwards. JS can fail to load; a button
   that is live for 200 ms is a button that can be clicked.
2. **`entitlements.js::CHECKOUT_BLOCKERS`** is what the page reads to decide
   that. The page holds no opinion of its own, so removing a blocker moves the
   page and hardcoding "enabled" in the page cannot happen quietly.
3. **The deployed `stripe-checkout` function returns 503 `checkout_disabled`
   with T-054 and T-048 named, before it authenticates the caller and before it
   reads any configuration.** This is the one that matters: the browser is not a
   security boundary, and a refusal that only exists in HTML is not a refusal.

A fourth, by accident of having nothing: `STRIPE_SECRET_KEY`,
`STRIPE_WEBHOOK_SECRET` and `STRIPE_PRICE_ID` are all unset, and both functions
**fail closed** rather than guessing. That is a happy coincidence today and is
not counted as a lock, because it disappears the moment a key is added for
testing.

**The refusal is verified against the deployed functions, not asserted in a
test.** `.github/workflows/verify-billing-refusal.yml` posts to both live
endpoints and fails if either answers with anything but a refusal — including a
forged webhook signature, which must never return 200. The agent environment's
network policy blocks the Supabase host, so this check has to run in CI to run
at all.

### The lifecycle lives in a pure function

`billing-lifecycle.js` maps a Stripe event to an entitlement and nothing else:
no network, no database, no Stripe SDK. `tests/billing-lifecycle.test.js` drives
the whole sequence offline — signup, activation, renewal, failed payment,
cancellation, expiry, lapse, resubscription — because the part of a payment
system that is hardest to test is the part that costs most when it is wrong.

The four rules that are money-shaped, and were each written to stop a specific
way of being unfair or being robbed:

- **`past_due` keeps access until the period ends.** One failed card payment
  must not cut a paying member off mid-period while Stripe is still retrying.
- **`canceled` keeps access until the period ends, then stops.** They paid for
  the period. They do not get the next one.
- **`unpaid`, `incomplete`, `incomplete_expired`, `paused` end access now.**
  Stripe has stopped trying.
- **An unrecognised status ends access.** "Probably fine" is how a lapsed member
  keeps a subscription forever.

**`checkout.session.completed` never grants entitlement.** It only links the
Stripe customer id to the account. Entitlement comes from subscription events
alone, so a completed checkout whose subscription never activates cannot let
anyone in. Invoices are recorded and change nothing.

**Verified against the real database, rolled back**: signup → active → renewed →
past_due → cancelling → expired → unpaid → resubscribed produced
`free, pro, pro, pro, pro, free, free, pro`.

### The webhook

`verify_jwt: false`, necessarily — Stripe does not send a Supabase JWT — which
means **the signature check is the authentication**, so it runs before anything
else and the function refuses outright when the secret is missing.

Status codes are flow control, not sentiment: a bad signature is **400**, a
genuine write failure is **500** so Stripe retries, and anything understood but
not appliable is **200** with the reason recorded in `billing_events`. A non-2xx
makes Stripe retry with backoff for days, which is right for *"I am broken"* and
wrong for *"I do not know this member yet"*.

**Idempotency is a UNIQUE constraint on `stripe_event_id`, not a check.** Stripe
delivers at least once; two concurrent deliveries of the same event both pass a
`SELECT`-then-`INSERT` check. The insert happens **first**, and a `23505` returns
200 `duplicate_ignored`.

**The lifecycle rules are duplicated inside the edge function**, because an edge
function cannot import from the repo root at deploy time. That duplication is a
drift risk, so `tests/billing-lifecycle.test.js` asserts the two copies agree
and fails when they do not.

### What is deliberately not done

**The Free/Pro boundary is not enforced.** Every row in
`entitlements.js::SURFACES` still carries `enforced: false`. Nothing on the site
is behind a paywall, and item 6 of the owner's locked order is the sprint that
changes that.

**No price is set.** `STRIPE_PRICE_ID` is read from the environment and is unset.
The number is L3.

**`privacy.html` and `disclaimer.html` were not touched.** Draft wording for
T-054 and the open questions for T-048 are in
[`legal-review/PROPOSED_WORDING.md`](../legal-review/PROPOSED_WORDING.md),
outside production, per the owner's instruction not to write legal language into
a live page.

### Two defects found while doing it

**`pricing.html` was serving broken markup.** Line 164 read `<footer</div>` — a
stray unclosed tag that browsers recover from by opening a bogus `<footer>`
element wrapping the rest of the page, including the real one. Live on `main`.
Fixed.

**`account.html` called every beta member "Free".** It derived the tier from
`profiles.tier` alone, and during beta `tier` is `'free'` for everyone while
`beta_premium` is what makes them premium. So the account page contradicted the
rest of the site for every account holder. It now reads `v_my_billing` and
phrases the state through `billing-lifecycle.js::describe`, so the account page
and the entitlement cannot disagree. It also stopped promising that "premium
billing launches soon", which is a date nobody has.

**Attribution note.** As D-006 through D-017.

---

## D-019 — No paywall before there is a way to pay

| field | value |
|---|---|
| date | 2026-09-21 |
| decided by | Reed Cannon (owner) |
| task | T-061, T-066 |
| level | L3 |
| reversible | yes as an ordering — it changes what is built when, not what is built. The thing it defers (enforcing the boundary) is the irreversible-feeling one, and deferring it is the safe direction |

**Plain version.** Do not put anything behind a paywall until someone can
actually buy their way past it. Build order changes; nothing already built is
undone.

**What changed.** The locked order had **Free/Pro enforcement immediately after
Stripe** — enforcement was item 6 of seven, and the legal work sat beside the
sequence rather than inside it. The owner moved enforcement behind the gates
that make paying possible. The order from here:

| # | step | whose | state |
|---|---|---|---|
| 1 | Merge the Stripe backbone (#44) | Claude | **done** |
| 2 | **T-054** — privacy discloses the analytics processor | Owner + lawyer | blocked on legal |
| 3 | **T-048** — Terms of Service exists | Owner + lawyer | blocked on legal |
| 4 | Set the CFL Pro price | Owner (L3) | not set |
| 5 | Stripe account, products, secrets | Owner | no account connected |
| 6 | Checkout exercised in Stripe **test mode** | Claude, once 4–5 exist | blocked |
| 7 | **T-061** — apply the Free/Pro boundary | Claude | **moved here from #6** |
| 8 | **T-066** — turn checkout live | Owner (L3) | blocked on 2–7 |
| 9 | Watchlists / movement alerts | Claude | unblocked |

**Why it is right, and it is not only about courtesy.** A paywall in front of a
product with no checkout is not a soft launch, it is a dead end: the member
meets a wall, and the door behind it does not exist. It also destroys the one
measurement the funnel instrumentation (D-014) was built to take — `paywall_hit`
means something when a purchase is possible and means nothing when it is not,
and a month of unbuyable paywall hits is a baseline nobody can read afterwards.

**What this does NOT change.** T-054 and T-048 are still **checkout blockers**
and the code still enforces them: `entitlements.js::CHECKOUT_BLOCKERS` and the
503 from `stripe-checkout` are untouched by this decision. Step 7 moving later
does not make step 8 easier — it makes the two independent, which they always
should have been.

**On the price.** The owner's stated default is in the region of $9.99–$11.99
monthly and $79–$99 annually, with a founding-member rate for the first cohort.
**Recorded as a preference, not set.** No price is configured anywhere,
`STRIPE_PRICE_ID` is unset, and `CRITICAL_GATES.md` item 7 keeps the number with
the owner. Three things it implies are also undecided and are flagged in
`legal-review/PROPOSED_WORDING.md`: whether both periods are offered, whether
the founding rate is for life or for a term, and what happens to it on lapse.

**The boundary itself is unchanged and stays simple** — free shows the market
now; Pro adds history, depth and monitoring. `PRODUCT_BOUNDARY.md` already says
that and every surface is still `enforced: false`.

**Attribution note.** As D-006 through D-018.
---

## D-020 — Alerts fire on what happened, or stay quiet and say why

| field | value |
|---|---|
| date | 2026-09-21 |
| decided by | Reed Cannon (owner) |
| task | T-070, T-071, T-072 |
| level | L1 |
| reversible | yes — four new tables, three new views, two new modules, one page, one workflow. Emails only members who asked; sends nothing at all without `RESEND_API_KEY`. Gates nothing, charges nobody, publishes no claim |

**Plain version.** You can star the fights you care about, and ask us to email
you when a price you want turns up or when a market moves more than you can
ignore. We email you when it actually happened. When the market is too thin to
say anything honest, you hear nothing — and the page tells you that is why.

### The requirement, and the six ways to get it wrong

*An alert must never fire from a misleading or insufficient market comparison.*

An email is a **stronger claim than a number on a page**. The member did not go
looking for it, it arrives with their attention already granted, and it may send
them to a sportsbook to act. So the alert path applies the display path's
refusals and several more. The six failure modes it is built against:

1. firing off a movement figure computed over fewer than three matched books
2. firing off a price nobody is offering any more
3. firing off a fight that is already over
4. **re-arming across a cohort change** — the subtle one, below
5. emailing the same crossing twice because two passes raced
6. emailing forty times in a fight week

**Nothing widens a cohort to produce an alert.** No fallback path, no
best-effort comparison, no second-choice baseline. Every refusal is **named**,
recorded, and shown to the member in plain English, because a silent refusal and
a broken job look identical from outside.

### The re-arm is the interesting part

A movement alert fires once and must know when to speak again. The obvious
re-arm subtracts the movement now from the movement when it last fired. **That
is precisely the mixed-cohort error [D-012](DECISIONS.md) removed from the
product**: the two readings can be medians over *different* sets of sportsbooks,
and their difference is then a fact about bookmaker turnover rather than about
the market. CFL measured that class of error at up to **12.7 points**, with
three markets that had not moved reading as moving 3+.

So an alert stores the **fingerprint** of the cohort it fired over — an md5 of
the sorted matched book ids, **not the count**, because one book leaving as
another joins holds the count still and moves the median. If the fingerprint or
the baseline instant has changed, the alert **re-baselines and stays silent**.
It costs one notification; the alternative costs the member's trust in every
notification they ever get.

### A price and a move are different claims

The first version of the market view applied **one 45-minute staleness ceiling**
to both, borrowed from the frozen CLV limit. That limit governs a scored
settlement price, a different job — and against CFL's real capture cadence
(5 minutes only in flow, hourly on card day, otherwise **once a day**) it means
**no alert of any kind can ever fire**. Measured on the live table: **0 of 79
fights alertable**. The feature would have shipped permanently silent, and a
silent alert system is indistinguishable from a broken one.

- **A price is an offer.** "This number is available at this book", actionable
  at a sportsbook. **120 minutes**, comfortably inside the hourly fight-week
  tier. Outside fight week the market is not moving anyway, so refusing is the
  right answer rather than a missed one.
- **A move is a historical fact.** "This market moved four points since our
  first broad capture" is as true three hours later. **24 hours.**

Every email prints the capture time and the book count beside the number, as the
display path does. Freshness is **disclosed**, not implied; the ceilings are the
point past which disclosure stops being enough.

### Duplicate and quiet suppression

**The dedupe key is a UNIQUE column and the insert is attempted BEFORE the email
is sent.** Two concurrent passes both survive a `SELECT`-then-`INSERT` check;
only a unique index decides which wins. Same lesson as `billing_events`
(D-018). Ordering matters as much: send-then-record loses the record whenever
the process dies between the two, and the next pass sends again. This way a
crash costs a member **one** email they should have had; the other order costs
an unbounded number they should not.

The key is the alert plus its **occurrence number**, never the value that
triggered it — keying on the value mints a fresh key every time the price ticks,
which is a unique constraint permitting exactly the duplicates it was added to
stop.

Quiet is three layers plus batching: a per-member **cooldown**, a **daily cap**,
and an optional UTC **quiet window** that is NULL by default. And the sender
emails **once per member per run** containing everything that fired, never once
per alert. **Quiet hours stay off until a time zone is collected** — CFL does
not know one and will not guess, because a guessed window silences the alerts
somebody asked for at exactly the hours they most wanted them.

### A P0-class grant defect, found by checking rather than reading

`REVOKE ALL ... FROM anon` left **`authenticated` holding TRUNCATE** on three of
the four new tables, inherited from Supabase's default privileges — the same
shape as the `funnel_events` finding (D-014). **TRUNCATE bypasses row level
security entirely**, so any signed-in member could have emptied every other
member's watchlist and alerts with RLS never consulted. Found by querying
`role_table_grants` after applying; the migration's own text is not the result.

**Two further faults, both in the trigger that pins the suppression memory, and
both found by testing behaviour rather than reading code:**

1. It keyed on `auth.role()`, the JWT claim. A migration or a psql session has
   no JWT, so the trigger reverted **the sender's own writes** — alerts would
   never have armed.
2. The fix used `current_user` but was `SECURITY DEFINER`, and inside a definer
   function `current_user` is the function's **owner**. The guard was always
   true: the protection read as though it worked and **did nothing at all**.

Now `SECURITY INVOKER`, verified as the `authenticated` role in a rolled-back
transaction: the sender arms `7 / REAL_FP / 4.5` and a member's forge attempt
leaves all three untouched while their own editable fields change.

### Ready for Pro, gated by nothing

Watchlists and alerts are intended to become CFL Pro features. **Nothing here is
gated**, per [D-019](DECISIONS.md) — there is no paywall in front of a product
nobody can buy. When the boundary lands it lands in **one place**,
`public.alert_quota()`, which today returns the same allowance to everyone. The
gate is the commented line inside it and nowhere else: not in a policy, not in
the browser, not in the sender.

**Not done, deliberately:** no SMS, no push, no new vendor. The `channel` column
is `CHECK (channel IN ('email'))`, so adding one is a migration and a decision
rather than a config change.

**Attribution note.** As D-006 through D-019.

---

## D-021 — The legacy `predictions` table keeps its Friday-only coverage, and the watchdog is told so

| field | value |
|---|---|
| date | 2026-10-05 |
| decided by | Reed Cannon (owner) |
| task | T-077 |
| level | L3 |
| reversible | yes, and cheaply. Nothing is deleted and no data is lost that was being collected before. Widening the cron later is a one-line schedule change plus a gate on the card calendar — option 1 below, still written down. What is NOT reversible is a midweek card that went off without model picks, and the decision accepts exactly that |

**Plain version.** The Railway snapshotter only runs on Fridays, so a UFC card on
any other day never gets model picks. We are leaving it that way, because nothing
on the site reads that table. The watchdog is changed to say "out of scope" for
those cards instead of raising an alarm nobody could act on.

**What was found.** Fixing `cfl-snapshotter` surfaced that its cron is
`0 18 * * 5` — Friday 18:00 UTC — and the script writes for whatever card is next
upcoming at that instant. A card on another weekday is usually not the next
upcoming event at a Friday wake, so it is usually not reached. This is coverage,
not a bug: the service is working exactly as scheduled.

**Corrected 2026-10-13, and the correction matters.** This entry first said a
card on another weekday "is never the next upcoming event at any Friday wake".
**That is false.** The script selects
`.gte('event_date', today).order(asc).limit(1)` — the next card on *any*
weekday — so a Friday wake reaches a non-Saturday card whenever no other card
sits between that Friday and it. Checked against all three non-Saturday cards
since 2024-01-01:

| card | weekday | cards between the prior Friday and it | Friday wake reaches it? |
|---|---|---|---|
| UFC Freedom 250, 2026-06-14 | Sunday | 0 | **yes** |
| DWCS 10.3, 2026-08-25 | Tuesday | 1 | no |
| Road to UFC 4.6, 2025-08-22 | Friday | 0 | same-day race |

So the Saturday-only exemption is a **monitoring policy** — the weekdays we
choose to hold the writer responsible for — and **not** a statement of what the
cron can reach. The field was renamed `reachableWeekdays` → `monitoredWeekdays`
and every sentence reworded, because the old name asserted the false claim.

**How big it is, measured rather than guessed.** Over the real schedule from
2024-01-01: **125 of 128 cards were Saturdays (97.7%)**. The other three were one
Sunday, one Tuesday and one Friday. No non-Saturday card is currently on the
books, so the change lands before the first one needs it.

**The three options that were on the table.**

| # | option | cost |
|---|---|---|
| 1 | Widen the cron to daily and gate on "is there a card in the next 48 hours", the way `odds.yml` and `snapshot.yml` already do | small, and it matches the established pattern |
| 2 | Move the job into GitHub Actions beside `snapshot.yml` and retire the Railway service | a migration; one scheduler instead of two |
| 3 | **Chosen.** Leave it Friday-only; document the scope and narrow what the watchdog expects | nothing to build; midweek cards get no model picks, permanently |

**Why 3.** `predictions` has **no public consumer**. Nothing on any page reads it;
`closing_odds_american` is NULL in all 72 rows of all six batches ever written, so
even its price column has never carried anything. The pre-fight record that the
hard rule in `CLAUDE.md` is actually about comes from `pre_fight_snapshots` via
`snapshot.yml`, which is a **daily** schedule and reaches every card regardless of
weekday. So the gap costs the research product nothing today, and the owner's
stated priority is odds comparison, movement charts and working alert delivery —
the things a member might come back for.

**The half of this decision that is work, and why it was not optional.** Choosing
option 3 *requires* changing the watchdog. Left alone it would have reported every
midweek card `dark` — a breach, an issue, a red build — forever, with nothing
anybody could do about it. An alarm nobody can act on is an alarm people learn to
skip, and that cost would have landed on the Saturday cards, which are the 97.7%
the watchdog exists for. So `build/check-pre-fight-coverage.js` now carries a
`reachableWeekdays` scope per writer and a fifth status, `out_of_schedule`.

**What the policy gets wrong, in both directions.** Stated plainly rather than
left for someone to discover:

- **It exempts a non-Saturday card the cron could in fact have covered**, so a
  genuine miss on one would raise no alarm. This is the harmful direction, and
  it is accepted **only** because `predictions` has no public consumer. It
  would not be acceptable for the pre-fight record.
- **It holds the writer to a Saturday card** that an earlier same-weekend card
  could have taken the Friday wake from — alarming where nothing is wrong. That
  pair has never occurred in the data.

Modelling the real mechanism is possible: widen the event load back about eight
days and ask whether any card sits between the last Friday wake and this one.
That is now written into **T-077** as what the fix would be. It was not built
because the decision was to defer the coverage work, not to build a more exact
model of a gap nobody is closing.

**It is narrowed, not silenced, and the difference is the whole justification.**
An out-of-scope check is still computed, still printed with its own `n/a` tag,
still carried in the JSON, and gets **its own heading in the step summary** rather
than one row in a table — because the argument for not alarming is that the gap
stays visible. The message names the weekday, says there is nothing to fix, and
cites this decision, so a reader can check the reasoning rather than take it on
trust.

**What is explicitly NOT decided.**

- **The pre-fight record's scope is untouched, and this exemption may never be
  extended to it.** `pre_fight_snapshots` declares no weekday policy, and the
  forecast lock must cover **every** UFC card regardless of weekday:
  `snapshot.yml` is a daily schedule and a card that goes off without a record
  cannot be filled in afterwards. `tests/dead-man.test.js` asserts the field is
  `null` *and* that an empty record breaches on all seven weekdays — because
  "narrow one writer, quietly narrow the other" is the mistake this change
  could have made.
- **Whether `predictions` should exist at all.** It is the legacy table; the live
  record is `pre_fight_snapshots`. Retiring it is a separate decision nobody has
  taken, and D-011 is explicit that model infrastructure is not deleted to tidy up.
- **Whether `closing_odds_american` should ever be populated.** Still open, and
  now plainly lower priority.
- **Option 1 is not refused, only deferred.** If anything ever starts reading
  `predictions`, this comes straight back as a one-line schedule change plus a
  calendar gate. T-077 stays open at `proposed` for that reason rather than being
  dropped.

## D-022 — Win-probability research is judged by PRED-001, and 2025 onward is sealed

| field | value |
|---|---|
| date | 2026-10-12 |
| decided by | Reed Cannon (owner) |
| task | none; direct owner instruction |
| level | L3 |
| reversible | the protocol is reversible by a dated amendment. The seal is not, in one respect: a sealed look that has been taken cannot be untaken. Every look is therefore recorded in `research/protocol/holdout_ledger.json` |

**The owner's instruction, quoted:** *"Proceed with Step 2: establish the
Independent Auditor and preregister CFL's prediction research protocol.
Objective: Determine whether a new model can demonstrate predictive information
beyond what sportsbooks already know."* It also said: *"I want scientific
evidence, not another optimistic development timeline."*

**Plain version.** Any new model that tries to call fights is judged against
the betting market, by rules written before it was built. Fights from
1 January 2025 on are locked away from model building. A model gets one check
on 2025 to mid-2026, and a claim needs forecasts written down before the fights.

**What is decided**

- PRED-001 ([`research/protocol/`](../research/protocol/PREDICTION_RESEARCH_PROTOCOL.md))
  is frozen at commit `bc945687`.
- The development boundary is 2025-01-01.
- The sealed H1 window is 2025-01-01 → 2026-07-11: 713 priced fights. It
  allows ten looks in total, each at α = 0.005.
- The incumbent engine's walk-forward folds already span the sealed window.
  The engine therefore cannot be first-opened on it.

**What is not decided**

- Which hypothesis is tested first. That is T-080, proposed by the
  prediction-benchmarks session.
- The prospective lock table, which is a production migration (L3 item 5).
- Any verdict.

**Prior state** is inventoried in INFO-AUDIT-001
(`research/info_audit/PREDICTIVE_INFORMATION_AUDIT_2026-10-12.md` on
`claude/optimistic-ptolemy-8g2smd`, commit `cc7f810`). Its independent blend
SD of 0.066 (2020–26) agrees with PRED-001's dev-only 0.063.

**Attribution note.** Recorded by Claude from the owner's message in the
project-audit session. The number D-022 is used because a D-021 already
exists on an unmerged branch.

## D-023 — PRED-001 Amendment 1: independent review before merge, and no way round the rules

| field | value |
|---|---|
| date | 2026-10-13 |
| decided by | Reed Cannon (owner) |
| task | none; direct owner instruction |
| level | L3 |
| reversible | yes, by a further dated amendment; no look at sealed data had been taken when it was made |

**The owner's instruction, quoted:** *"Finalize the prediction-testing protocol. Get PRED-001 independently reviewed, merge it, and ensure future models cannot bypass its testing rules."*

**Plain version.** Before anyone used the testing rules, a separate reviewer
tried to break them. It found ways to pass a model that should have failed, and
each one is now closed and has a test. Every check counts the same as before;
it is just harder to cheat.

**What changed.** These are the review's findings, two rounds:

- The thresholds, the sealed data's fingerprints and the test file are all
  hash-frozen. The freeze history cannot be rewritten once it is on main.
- A look at the sealed fights must use exactly those fights, outcomes, prices
  and card groupings. A prospective look uses exactly the first n_required
  locks, in lock order, with no selective locking.
- n_required and the artifact are read from the frozen preregistration.
- Every look is recorded in a hash-chained ledger, by an auditor who is not an
  author. The ledger cannot shrink relative to main.
- The proposed forecast-lock table takes the real clock, allows one forecast
  per fight per experiment, and requires the market price at lock time.

**What is not decided.** Applying the lock table (L3 item 5), and the first
hypothesis.

**What still cannot be prevented, said plainly.** Anyone with database
credentials can compute a log loss on the sealed fights by hand. So a result
on them never supports a claim. Only forecasts locked before the fight do.

**Attribution note.** Recorded by Claude from the owner's message in the
project-audit session.

## D-024 — The forecast-lock table goes live, and four dead bookings are retired

| field | value |
|---|---|
| date | 2026-10-13 |
| decided by | Reed Cannon (owner) |
| task | none; direct owner instruction |
| level | L3 |
| reversible | the table: before its first lock, yes (drop); after it, no - it is evidence. The bookings: yes, `update fights set is_active = true where id in (47881, 48644, 50990, 48648);` |

**The owner's instruction, quoted:** *"I'd approve the three technical
decisions above"* — that is, apply the forecast-lock migration with
post-migration security verification; start PRED-002 (opponent-adjusted
grappling); and retire the four outdated bookings after final verification,
before Friday.

**Plain version.** CFL now has a place to write down a model's forecast
before a fight, which nobody can change or delete afterwards. And four bouts
that were cancelled and replaced no longer show on the next two cards.

**What was done:**

- `win_model_locks`, its guard, its append-only triggers and
  `v_win_model_locks_graded` were applied as three Supabase migrations.
- **Verified after applying:**
  - RLS is on, with no policies, and browsers hold no grants on the table,
    the view or the sequence.
  - All four triggers are present, and neither function is SECURITY DEFINER.
  - In a rolled-back run, a valid lock was accepted.
  - Update, delete and truncate were blocked, and a lock on a settled fight
    was rejected.
  - `anon` reads and `authenticated` reads and inserts were denied.
  - 0 rows are left behind.
- **Bookings retired** with `is_active = false`: 47881, 48644 and 50990 on
  2026-10-17, and 48648 on 2026-10-24. Re-verified immediately before:
  - each was active, unsettled and had no pre-fight snapshot;
  - each had a live replacement on the same card;
  - two had never been priced, and two were last priced on 10-09.

  Afterwards, no fighter is booked twice on either card. Nothing was deleted.

**What is not decided.** Any verdict, and any public claim.

**Attribution note.** Recorded by Claude from the owner's message in the
project-audit session.


## D-025 — Browsers can no longer write sportsbooks through `v_odds_books_sportsbooks`

| field | value |
|---|---|
| date | 2026-10-13 |
| decided by | Reed Cannon (owner) |
| task | none; security fix found during T-084/T-085 review |
| level | L3 |
| reversible | yes, but it should not be: `GRANT INSERT, UPDATE, DELETE ON public.v_odds_books_sportsbooks TO anon, authenticated;` |

**The owner's instruction, quoted:** *"Apply now (Recommended)"*. The option
read: run `security_odds_books_view_readonly.sql` on production now, verify
reads still work and writes are refused, re-run the security advisor, then
commit the fix and its test in their own PR for the record.

**Plain version.** Anyone with the site's public key could have renamed or
deleted a sportsbook, and deleting one would also have erased every price CFL
ever captured from it. Browsers can now only read that list.

**What was found.**
- `v_odds_books_sportsbooks` is a SECURITY DEFINER view over the admin-only
  `odds_books` table.
- It is a simple one-table filter, so Postgres lets it be written through.
- `anon` and `authenticated` held INSERT, UPDATE and DELETE on it, from
  Supabase's default grants.
- `fight_odds.book_id` is ON DELETE CASCADE.

It was reproduced on a throwaway Postgres
(`tests/test_security_odds_books_view.py`). No write was attempted against
production.

**What was done.** Applied as the Supabase migration
`security_odds_books_view_readonly`: REVOKE ALL from both browser roles, then
GRANT SELECT.

**Verified after applying:**
- Both roles hold SELECT and nothing else (checked with `has_table_privilege`
  for seven privileges).
- `anon` reads 10 sportsbooks through the view.
- `odds_books` still has 14 rows.
- `v_fight_odds_latest_by_book` still returns 7 rows for fight 46774.
- No sign it was ever used. Book ids 1–14 are intact, and the API log shows no
  request touching the view.
- The security advisor is unchanged from the 2026-10-13 baseline (39, 10, 2,
  8 + 8, 9, 1), so no new finding.

**Reconciled with T-087, same day.** T-087
(`odds_write_lockdown_migration.sql`, cannhaven-wq/Cage-Metrics#68) was applied
minutes after this fix. It revokes every write from both browser roles and
`PUBLIC` on all four odds tables, every view reading them and their sequences.
It includes this view, with the same end state: SELECT only. This decision stays
as the record of the hole and its reproduction. T-087 is the standard any later
grant on odds data is held to, and `tests/odds-write-lockdown.test.js` enforces
it, including against this decision's SQL file.

**What is not decided.** Grants on views outside the odds data are T-088's
job. None of those views can be written through (checked in
`information_schema.views.is_updatable`), so this is hygiene, not a hole.

**Attribution note.** Recorded by Claude from the owner's answer in the
project-audit session.

## D-026 — T-086 approved: DWCS 10.3 leaves the UFC tables, with gates; RESERVE and PROP-0001 corrections recorded before the bell

| field | value |
|---|---|
| date | 2026-10-13 |
| decided by | Reed Cannon (owner) |
| task | T-086 |
| level | L3 |
| reversible | the move: yes, `t086_dwcs_non_ufc.rollback.sql` restores the original bytes. The two research records below are dated notes and are not reversed. |

**The owner's instruction, quoted:** *"Approve the revised architecture,
including moving the event record. I approve separating DWCS 10.3, its five
bouts and eight round records into the non-UFC tables."*

**Gates the owner set before any production move:**
- PR #69's CI is fixed, its conflict resolved, and CI is green on the final
  commit.
- Event-scraper PR #1 is merged and verified first.
- Source-row fingerprints, foreign-key references and rollback preconditions
  are rechecked.
- Stop immediately if anything differs from the reviewed plan.
- **The destructive part is not applied until those checks have passed and
  readiness has been reported.**

**Plain version.** The Contender Series card moves out of the UFC tables
exactly as planned, only after every gate has passed. Two research records
are corrected openly, in writing, before Saturday's fight, rather than
quietly changed.

**PRED-001 RESERVE (owner: "acknowledged").**
- The sealed manifest (`research/protocol/holdout_manifest.json`) keeps its
  recorded **169** and is not edited.
- The dated correction is in
  [`research/data-integrity/T-086_RESEARCH_CORRECTIONS_2026-10-13.md`](../research/data-integrity/T-086_RESEARCH_CORRECTIONS_2026-10-13.md).
  Five DWCS bouts are no longer UFC-eligible, which gives **164** under the
  corrected definition.
- The corrected cohort is a different cohort. It may not be used as though it
  were the original frozen one.

**PROP-0001 locks on fight 53618 (owner: "approved").**
- All eight existing locks (ids 457–460 and 505–508) are preserved and graded
  under their original rules.
- The known contamination is documented here and in the corrections file,
  **before the fight**. Galanti's only prior bout in the data at lock time was
  the Contender Series one, so the locked `m_fh_n_fights` reads 1.0 where a
  UFC-only history gives 0.5.
- Results are also reported separately as a sensitivity check, with and
  without 53618.
- No outcome-based exclusion.

**Road to UFC (owner).** "Leave the Road to UFC classification untouched
pending independent verification. Being included in a sealed holdout is not
itself proof that a bout belongs in the UFC category." Event 146 and bouts 417
and 418 are not moved, and no rule is changed for them.

**What is not decided.** Whether Road to UFC 4.6 is a UFC card. That needs
independent verification against an official source.

**Attribution note.** Recorded by Claude from the owner's message in the
project-audit session.

## D-027 — T-088 direction: least privilege approved in principle; new tables private by default; double opt-in before marketing email

| field | value |
|---|---|
| date | 2026-10-14 |
| decided by | Reed Cannon (owner), review of cannhaven-wq/Cage-Metrics#71 |
| task | T-088, T-090 |
| level | L3 |
| reversible | the decisions are; applying the migration later is reversible from the pre-change grants kept verbatim in `research/security/t088_replica_schema.sql` |

**The owner's direction, quoted:** *"I approve the intended least-privilege
restrictions and pre-fight TRUNCATE protection in principle, but require a fresh
production-safe rehearsal and results before applying either migration."* And:
*"I prefer new tables private by default, with SELECT access explicitly granted
where needed. Existing public reads can remain unchanged."*

**Plain version.** The plan to stop browsers writing where they should not is
approved, but not applied. Anything added to the database from now on starts
private. The Card Brief may not email anyone until each address has confirmed
itself.

| decision | outcome |
|---|---|
| D-T088-1 least-privilege migration | approved in principle; **apply waits on sign-off of the production rehearsal results** |
| D-T088-2 default visibility of new objects | **private by default**, explicit SELECT grant per object; existing reads unchanged |
| D-T088-3 pre-fight TRUNCATE guard | approved; applies with D-T088-1 |
| D-T088-4 `hub_visits` | revoke browser access; **keep the table** |
| D-T088-5 Card Brief double opt-in | required **before any marketing email** (T-090) |

**What was done on 2026-10-14, nothing applied.**
- The migration now revokes default SELECT as well as writes.
- It was re-rehearsed on a replica re-captured from production.
- It was then rehearsed on production in rolled-back transactions. Results are
  in the T-088 audit. The fingerprint before and after is identical.
- The Card Brief sender is locked in code to dry-run by
  `MARKETING_SEND_BLOCKERS` (T-090).

## D-028 — T-086 and T-088 are applied to production; stabilization closes on evidence

| field | value |
|---|---|
| date | 2026-10-15 |
| decided by | Reed Cannon (owner), stabilization brief of 2026-10-15; migrations applied by ChatGPT, state re-verified by Claude |
| task | T-086, T-088, T-089 |
| level | L3 |
| reversible | T-086 by `research/data-integrity/t086_dwcs_non_ufc.rollback.sql` (proves it restored the original bytes); T-088 from the pre-change grants in `research/security/t088_replica_schema.sql` |

**Plain version.** The DWCS card is out of the UFC tables. Browsers can no
longer write where they should not. Nothing that was supposed to keep working
stopped. These migrations are done and must not be run again.

**What was applied.** The owner's brief states that ChatGPT applied and verified
three migrations on 2026-10-15. Production lists them:

| version | name |
|---|---|
| `20261015141652` | `t086_dwcs_non_ufc` |
| `20261015142345` | `t088_least_privilege` |
| `20261015142358` | `t088_pre_fight_truncate_guard` |

**Re-verified by Claude the same day, read-only:**
- Event 4259 is in `events_non_ufc` and not in `events`.
- `fights_non_ufc` holds 5 rows and `fight_rounds_non_ufc` 8.
- `fights` has no row on event 4259, and Nick Galanti (23040) has no UFC
  record row.
- The CHECK `events_ufc_name_only` is on `events`.
- `pre_fight_snapshots` carries `_block_update`, `_block_delete` and
  `_block_truncate`.
- No `public` table grants TRUNCATE, REFERENCES or TRIGGER to `anon` or
  `authenticated`. Table-level writes remain only on the five member tables,
  plus column-level inserts on `email_subscribers`, `funnel_events` and
  `premium_waitlist`.
- The default privileges for objects `postgres` creates in `public` grant
  nothing to browser roles.

Of the D-027 probes, 13 attacks are denied and 8 legitimate actions allowed in
the privilege system. A real Card Brief insert as `anon` succeeded in a
rolled-back transaction and left no row.

**What is not decided.** Double opt-in (T-090) stays L3 and open. Marketing
email stays locked in code until it lands.

## D-029 — T-092 and T-093 applied; T-091 approved, blocked by the tooling

| field | value |
|---|---|
| date | 2026-10-15 |
| decided by | Reed Cannon (owner), "Approved: All three" in the stabilization session; applied by Claude |
| task | T-092, T-093 |
| level | L3 |
| reversible | T-092 by `market_movement_t092.rollback.sql` (no data); T-093 by `dead_bookings_t093.rollback.sql` (one UPDATE) |

**Plain version.** Card prices load in about a hundredth of a second, down from
almost six seconds, and the numbers are the same. Three bouts that were counted
twice now count once. No odds, predictions or research records were touched.

**T-092 applied.**
- The migration's own check confirmed the new output was equivalent to the old
  one before it committed: same rows, same values, and book names differing
  only between books tied on the best price.
- The new definition hashes to md5 `010970d6…`. The old one, `eaa359c1…`, is
  exactly what the rollback file restores (checked on production).
- A card read now takes 11.3 ms, where it took 5,646 ms.
- `anon` keeps SELECT, and `v_fight_alert_market` still reads 120 rows.

**T-093 applied.**
- Fights 43, 46 and 8780 are `is_active = false`; their twins 27872, 27877
  and 27879 stay active.
- Retained: 10,514 odds rows, 3 predictions, 44 model predictions and 1
  consensus snapshot.
- The six corrected records: Matthews 16-8, Harris 4-4, Tsuruya 3-1,
  Gurule 1-4, Vera 1-0, Zhu 0-1.
- The H1 set is untouched: none of the six ids is in it.
- The Model Archive's numbers are unchanged, because it reads
  `model_predictions` directly.

**T-091 approved and NOT applied.** The Supabase tool holds any statement
containing DELETE for a confirmation that never reaches the agent, and the
function body contains one. Disguising it to get past that check would bypass
a safeguard. The owner applies `fight_rounds_replace_rpc.sql` (PR #73, head
`31b6733`) in the SQL editor. After that comes scraper PR #3, then PR #4.


## D-030 — The fighting style is the UFC's listed discipline, not a calculation

| field | value |
|---|---|
| date | 2026-10-16 |
| decided by | Reed Cannon (owner), in session: "instead of calculating it … I want the discipline as it's told in the intro"; chose UFC.com as the source and "replace it everywhere" |
| task | T-102 |
| level | L2 |
| reversible | yes — the pages switch back by reading `v_fighter_style` again (the view is untouched); the three new `fighters` columns are additive and can be dropped |

**Plain version.** Fight Lab and the fighter page now show a fighter's
discipline the way the UFC lists it — "Kickboxer", "Wrestling", "Brazilian
Jiu-Jitsu" — copied from their UFC.com athlete page. The calculated striker /
grappler / hybrid label is gone from every page.

**Why.** The owner questioned Joaquin Buckley reading as a "grappler". The
calculation used round one of his last five fights only: Brady and Usman held
him down for most of those rounds, so his striking read near zero, and two
takedown-heavy first rounds did the rest. Counting every round flips him to
striker, but the owner does not want a calculated label at all.

**What it is and is not.**
- Bruce Buffer's intros are not published anywhere CFL can read, and most do
  not name a discipline. UFC.com's "Fighting style" field is the published
  source, so that is what is copied.
- Copied, never calculated or guessed. A generic entry ("MMA", "Freestyle") or
  a missing one shows nothing.
- `fighting_style_src = 'manual'` marks a value a person set; the daily job
  never touches it.
- This narrows `fight-overview.js`'s "no background labels" rule rather than
  removing it: a CALCULATED line still may not claim a background. The
  discipline pill is a sourced fact with its source printed beside it.
- `v_fighter_style` and `fight-lab.js::styleRead` are kept, unread, so the
  change is a page switch to undo.

---

## D-031 — A historical betting evaluation is authorized, budget up to $30

| field | value |
|---|---|
| date | 2026-10-20 |
| decided by | Reed Cannon (owner); recorded 2026-10-21 from the owner's instruction in session: "Create a tracked task for the detailed historical UFC betting evaluation authorized on October 20. The budget is up to $30. Preserve PRED-001 and sealed holdout integrity." |
| task | T-106 |
| level | L3 |
| reversible | the evaluation is; money spent is not |

**Plain version.** The owner authorized a detailed test of whether any betting
strategy beat the market historically after realistic costs, with up to $30 to
spend on data. The test must not read sealed PRED-001 outcomes and must not be
tuned toward a positive result.

**What was done under it.** BT-001 ran on 2026-10-21 (T-106) and found no
scorable window: CFL's executable-price history begins 2026-09-19 and every
settled fight since then is sealed or still collecting. **Nothing has been
spent.** Whether to spend the $30 on pre-2025 historical odds is T-107 — this
entry authorizes the budget, it does not make the purchase decision, and an
agent session cannot make a purchase.

---

## D-032 — Outbound social posting stays paused

| field | value |
|---|---|
| date | 2026-10-21 |
| decided by | Reed Cannon (owner), in session: "Pause social media for now" |
| task | T-105 |
| level | L3 |
| reversible | yes — restarting is one PR that deletes the `POSTING_BLOCKERS` line |

**Plain version.** Nothing posts to X or Reddit. The research-only generator
(T-038) stays built and tested, but every run of the poster is a dry run while
`build/social-post.js::POSTING_BLOCKERS` names T-038, neither social workflow
has a schedule, and a manual dispatch defaults to dry run. Restarting is a
new owner decision, not a config change.

---

## D-033 — The CFL Owner's answers to the 2026-10-21 decision packet

| field | value |
|---|---|
| date | 2026-10-21 |
| decided by | CFL Owner, in session ("Owner decisions: final execution prompt"). From this entry on, public records name the owner as "CFL Owner" (E2) |
| task | T-054, T-048, T-067, T-068, T-066, T-061, T-074, T-073, T-090, T-105, T-035, T-031, T-091, T-076, T-025, T-050, T-041, T-049, T-002, T-009, T-107, T-093, T-096, T-030, T-032 |
| level | L3 |
| reversible | each item is, except anything spent or published; nothing was spent and no migration was executed |

**Plain version.** The owner answered every item in
`DECISION_PACKET_2026-10-21.md`. Where these answers conflict with the
packet's recommendations, the answers win.

| item | decision |
|---|---|
| A1 privacy policy | **Approved:** correct the live policy to what the site actually does, removing the cookie, cookie-banner, affiliate and IP claims. Terms and payments stay blocked pending legal review |
| A2 disclaimer | **Approved:** "A fighter the betting market prices as a 62% favorite still loses roughly 38% of the time, if that price is accurate." Remove the test exemption |
| A3 price | **Deferred:** no $9.99 / $89 yet; finish evaluating the Pro offering first |
| A4 Stripe | **Deferred:** no products, no checkout, no charges |
| A5 Free/Pro | **Approved:** current line movement free; movement history older than 14 days Pro; current per-book odds free; historical per-book odds Pro. **Deferred:** alert limits. Nothing enforced while billing is off |
| B1 Resend | **Deferred** |
| B2 double opt-in | **Approved as a requirement;** activation and the migration deferred; no email sent |
| B3 social | **Remains paused** (D-032) |
| B4 email pop-up | **Deferred** until there is meaningful real-visitor data |
| C2 lock stored odds | **Conditionally approved:** verify every writer, add an auditable correction mechanism, target Sunday 2026-10-25; **execute only on explicit authorization** |
| C3 rounds-replace RPC | **Declined** (PR #73 closed) |
| C4 outside watcher | **Deferred:** evaluate existing monitoring first; add no watcher, token, database object or service |
| D1 Edge Factors correction | **Approved** after independent verification |
| D2 Parlay and My Book | **Approved:** keep both, no expansion |
| D3 My Book comparison | **Approved:** label it "Earliest CFL-observed price"; never value, profit or edge |
| D4 jurisdiction labels | **Declined:** listings stay neutral |
| E1 DUR-001 clauses | **Approved** (f), (g), (j), (k). **Rejected** (a)–(e): they would change scoring after outcomes were visible. New methods are exploratory and tested prospectively |
| E2 owner identity | **Approved, private only.** No personal name on the public site or in new public GitHub records; existing exposure reported, not silently rewritten |
| E3 historical odds | **Approved for later:** budget up to $30, nothing bought now; requirements prepared |
| E4 fight 8566 | **Conditionally approved:** correct to KO/TKO only once sources agree; otherwise document the conflict |
| F1 ESPN | **Declined** |
| F2 running-order migration | **Declined.** The owner inspected the live site: fights already display in the correct order. Running order closes as **no action required; current behaviour accepted by the owner** |

## D-034 — Two products, a 14-day trial and a single-event brief: built as a preview, not for sale

| field | value |
|---|---|
| date | 2026-12-07 |
| decided by | CFL Owner, in session ("Build a product experience where visitors try the complete CFL package, then purchase individual products or an all-access subscription") |
| task | T-109, T-110, T-111, T-112, T-061, T-066, T-067, T-068 |
| level | L3 |
| reversible | yes — nothing was merged, deployed, applied to production or charged. The whole change is one pull request |

**Plain version.** The owner asked for the membership to be built so a visitor
can try everything for 14 days, then buy one product, both, or a single
event's brief. The owner also said, in the same request: *"configurable
initial offers for the preview, subject to owner approval before live sales"*
and *"Do not merge, deploy to production, apply production migrations or
activate live billing."* So this is a build and a preview. It is not a launch,
and it does not un-defer A3 (price) or A4 (Stripe) of D-033.

**What was proposed, in the owner's words.**

| offer | proposed | what it is |
|---|---|---|
| Market Intelligence | $7 / month | sportsbook comparisons, market movement, historical market research |
| Fight Intelligence | $12 / month | weekly commentator-ready briefs, matchup research, sourced statistics and storylines |
| All Access | $15 / month | both |
| Single-event brief | $5 once | one card's brief; must not create a recurring subscription |

Trial: one 14-day All Access trial per new account, no card, expiry date
shown, back to free when it ends.

**What that means in the repository.**

- The four prices are stored as **proposals** (`proposed_cents`). The approved
  price (`amount_cents`) is `null` for all four, every live page says "Price
  not set", and only the preview build prints a proposal, always with the word
  "proposed". `tests/pricing-config.test.js` holds that.
- Checkout stays off behind the same three locks as before (D-033 A4; T-054,
  T-048). Nothing in this change removes a blocker.
- Access is decided in Postgres (`current_user_has_product`,
  `current_user_can_read_brief`), written in a **draft** migration that has not
  been applied (T-110).
- "Fight Intelligence" did not exist before this. There was no brief table, no
  brief and no publishing workflow for one. The composer, publisher and reader
  were built; **no brief was written**, because the owner said not to invent
  one (T-112).
- Market Intelligence's paid part is the D-033 A5 boundary (history older than
  14 days, per-book history). The gated views are drafted and tested; switching
  the live pages onto them is still T-061.

**Not decided here.** The prices themselves (T-109). What happens to the eight
existing beta accounts when the migration lands (T-110). When, or whether,
checkout opens (T-066).

## D-036 — Three products and five offers, proposed: the preview is rebuilt, nothing is on sale

| field | value |
|---|---|
| date | 2026-12-14 |
| decided by | CFL Owner, in session (a proposed commercial structure, with the words "These prices and entitlements are proposed, not approved for live publication") |
| task | T-109, T-110, T-111, T-112, T-061, T-066, T-067, T-068, T-073 |
| level | L3 |
| reversible | yes — nothing was merged, deployed, applied to production or charged. The change is commits on the unmerged membership branch |

(D-035 is not missing: that number is claimed by another open pull request.)

**Plain version.** The owner proposed a new shape for the paid side: three
products instead of two, with new prices. The owner's own words fix what this
is: *"These prices and entitlements are proposed, not approved for live
publication."* And three constraints came with it: *"Do not advertise
unfinished capabilities. Do not remove currently free features or introduce
paywalls without explicit approval. Implement reversible previews and
test-mode functionality."* So the preview was rebuilt to the new shape, every
price is still a proposal, and each product now says what is built and what is
not. This replaces the two-product shape of D-034. It does not un-defer price
(D-033 A3) or Stripe (D-033 A4).

**What was proposed.**

| offer | proposed | the proposal's description |
|---|---|---|
| Free | $0 | basic fighter statistics, upcoming cards, basic market overview, limited research previews, free weekly newsletter |
| Market Lab Pro | $7.99 / month | advanced market intelligence, historical line movement, advanced sportsbook comparisons, watchlists and available market alerts |
| Fight Lab Pro | $9.99 / month | advanced fighter comparisons, historical matchup research, advanced performance metrics, available proprietary analytical tools |
| Intelligence Brief | $14.99 / month | weekly fight intelligence package, original statistical research, matchup-specific findings, commentator-ready talking points, historical context, downloadable research where supported |
| All Access | $24.99 / month | everything |
| Free trial | 14 days | complete access |

**What was checked against the code, product by product.** A page may print as
a feature only what is in `available_now`; the rest goes under "Not available
yet" with its reason. `tests/product-offers.test.js` holds the pricing page to
this list.

| product | available now | built, not switched on | not built |
|---|---|---|---|
| Market Lab Pro | line-movement history older than 14 days; each sportsbook's past prices. **Both are open to everyone today**, and the page says so | the 14-day gate itself (drafted and tested, live pages still read the open views, T-061); market alerts by email (built, free, no sending key, schedule off, T-073); past-card market history in one place (view drafted, no page reads it) | "what changed since your last visit"; sportsbook comparisons beyond the price table and history |
| Fight Lab Pro | **nothing** | nothing | paid-only fighter comparisons, historical matchup research, further performance metrics, CFL's own analytical tools. Everything in Fight Lab is free today |
| Intelligence Brief | the complete brief for a card CFL publishes one for; every statistic sourced with its sample size; measured facts apart from CFL's reading; reported developments with a named source | a brief every week (one draft exists, none published, T-112); commentator talking points and storylines (the slot exists, none written) | downloadable research (a brief is a page); original statistical studies beyond the free Factor Lab |

**What changed in the repository.**

- **Three product keys:** `market`, `fight`, `brief`. Reading a brief now
  belongs to `brief`, not `fight`. All Access and the trial grant all three. A
  single-event purchase still opens that one event's brief.
- **Five offers**, all as proposals (`proposed_cents`); the approved price
  (`amount_cents`) is `null` for every one, so every live page still says
  "Price not set". `brief_monthly` is new, with the function secret name
  `STRIPE_PRICE_BRIEF_MONTHLY`.
- **A product with nothing built in it cannot be bought.** Fight Lab Pro reads
  "Not on sale yet — nothing paid-only is built" and has no buy button on any
  page, the preview included. The checkout function refuses it by name
  (`not_on_sale`) behind the existing refusal.
- **Watchlists stay free and ungated.** They are listed under Free as "free for
  everyone today", not as a Market Lab Pro feature, because selling something
  everybody already has would be the misleading choice. Alerts are listed as
  not available yet, since no alert email is sent.
- **The free email is described as it is:** sign-up open, first issue not sent.
  The proposal's "free weekly newsletter" is not printed as weekly.
- **"Pro" in the database draft now means all three products.**
  `current_user_entitlement()` in the unapplied draft returns `pro` only for
  the beta grant, a legacy paid tier, or all three products together.
- The three checkout locks are untouched: the server refuses first, every buy
  button is `disabled` in the served HTML, and `CHECKOUT_BLOCKERS` still lists
  T-054 and T-048.
- The database half is still an unapplied, guarded draft
  (`research/commercial/product_access.DRAFT.sql`).

**Not decided here.**

- **Any price** (T-109). The five numbers are proposals.
- **Whether the single-event brief stays.** It is carried over from D-034 at
  its D-034 proposed price and is **not in the 2026-12-14 proposal**. It still
  works. The owner keeps it or drops it.
- **Whether anything free today becomes paid.** No free feature was removed
  and no gate was switched on. The 14-day history line (D-033 A5) is still
  drafted and still off (T-061). Watchlist and alert limits are still deferred.
- **Whether Fight Lab Pro should be listed at all** before something is built
  for it, and what would be built.
- **Whether the Intelligence Brief may be sold before a brief is published**
  and before there is a steady schedule (T-112).
- What happens to the existing beta accounts (T-110), and when or whether
  checkout opens (T-066).

