# Moving the Weekly Scraper from Railway to GitHub Actions

Written 2026-12-08 (T-109). Status: **built, not switched on.** Railway is
still the scheduled writer. Nothing in this document has been executed past
"merge the two pull requests", and that is for the owner to do.

## In one paragraph

The job that keeps cards, cancelled bouts, results, fighter records and
round-by-round statistics current runs on Railway and has failed on every run
since UFCStats rebuilt its website. The same script now also runs from GitHub
Actions (`.github/workflows/weekly-refresh.yml`), with the script fixed to read
the rebuilt site. GitHub's copy reads UFCStats every day and writes nothing
until the owner sets one repository variable. The two must never write at the
same time, so the switch-over has an order.

## What was wrong (the defect would have followed the job to GitHub)

Railway was not the problem. `weekly_refresh.py` could no longer read UFCStats
from anywhere:

| what changed at UFCStats | what the script did | effect |
|---|---|---|
| The "Checking your browser" page writes its difficulty as `target="00"` instead of `new Array(2+1).join('0')` | did not recognise it, never solved the challenge | every page came back as the challenge page |
| `http://` now redirects to `https://` | posted the challenge answer to `http://`, where the redirect turns it into a GET | would have failed even with the first fixed |
| links are relative (`/fight-details/…`) | used them as written | fetch error; and stored keys would have changed form |
| card rows carry `data-href`, not `data-link` | looked for `data-link` | every card would read as zero bouts |
| each "Round N" heading is its own `<tbody>` | read only the first `<tbody>` | every fight would read as zero rounds |
| an unknown event id answers HTTP 200, "Untitled event" | would have stored it as a non-UFC card | now treated as a failed read |

So every run saw zero events and exited non-zero by design (the guard added in
`d7e12e6`). Railway reports a non-zero exit as a crash: that is the daily
alert. Issue #136 is the same fault seen from the data: the 2026-12-05 card has
no results because no run since has read a page.

When it broke: the last bout the nightly job added is dated 2026-11-26, and the
2026-11-21 card has all its results. The rebuild landed between 2026-11-26 and
2026-12-08. Reproduced on 2026-12-08 against the live site with the unpatched
code (`still challenged after solve attempts`, zero events) and cleared with
the patched code.

Two older defects, found while reading, also fixed in the scraper:

- **A green run did not mean a complete run.** The only failing condition was
  "zero events in every phase". A run that could not read the upcoming list, or
  lost half its pages, exited 0. It now fails on an empty upcoming list, any
  error, or a phase that did not finish, after printing its counts.
- **Each fighter refresh erased three fields.** The parser has never been able
  to read `division` or `last_fight_date` from the fighter page (and reads no
  nickname when there is none), and wrote NULL over whatever the roster scraper
  had stored, for every fighter who had just fought. It now leaves a field
  alone when it could not read it.

`events_scraper.py`, the repo's default start command, got the same fixes in
the same pull request, so the repair does not depend on which of the two
scripts the Railway service starts. It also now fails a run that read nothing;
before, it finished green. (That is a hint about Railway: only
`weekly_refresh.py` exited non-zero on an empty scrape, so the crash alerts
suggest that is the script Railway runs. A hint, not a confirmation.)

Not fixed, because they are not scheduled jobs: `backfill_winners.py` and
`verify_all_winners.py` still use the old selectors. And `cage-metrics-scrapper`
(the Railway fighter scraper) has its own copy of `challenge.py` with the old
difficulty pattern, so it is almost certainly failing the same way.

## What was built

| piece | where | writes? |
|---|---|---|
| Scraper fixes, run verdict, JSON report | `cage-metrics-event-scrapper` `weekly_refresh.py`, `challenge.py` | — |
| `source_check.py`: the real parsers against ~10 live pages | same repo | **cannot**: no database client is built without a key, and it refuses to start if one is present |
| `weekly-refresh.yml`, job `source-check` | this repo | **cannot**: the job is given no secret |
| `weekly-refresh.yml`, job `refresh` | this repo | yes, **only** when `WEEKLY_REFRESH_WRITES` = `enabled` |

Schedule: daily at 09:23 UTC, plus a manual trigger (default mode is the
read-only check). One run at a time (`concurrency: weekly-refresh`, never
cancelled mid-run). The scraper is checked out at a pinned commit, so the code
handed the service key is the code that was reviewed. The key is the existing
`SUPABASE_SERVICE_ROLE_KEY` secret; no new secret is needed.

Preserved, because it is the same script: upcoming cards and late replacements
(phase 1), cancelled-bout retirement with its guards (`card_sync.py`), results
and round statistics for the last 14 days (phase 2), unresolved fighter ids
(phase 3), fighter refreshes (phase 4), round-stat repair, 60 per run (phase 5).

## Switching over

Each step names who does it. Stop at any step that does not match what it says.

0. **Owner, in Railway: read the Weekly Scraper's start command and cron** and
   write them down. Both scripts are fixed, so either will work; what matters
   is knowing which one production runs, and `events_scraper.py` without
   `INCREMENTAL=true` is a full rescan of every card (hours, not minutes).
1. **Owner: review and merge the scraper pull request** in
   `cage-metrics-event-scrapper`. Then start the Railway job once by hand (or
   wait for its next run) and check that the 2026-12-05 card has 14 results
   and 14 fights with rounds before going further. Railway deploys from that repo's `main`, so
   **this alone should stop the Railway crash alerts and let Railway fill in
   the 2026-12-05 results on its next run**. That is the safest first move: the
   writer that is already on gets fixed, and nothing new is switched on.
   If the merge is a squash, the commit id changes; go to step 2.
2. **Claude: point `SCRAPER_REF`** in `weekly-refresh.yml` at the merged commit
   on the scraper's `main` (one line, in the workflow pull request).
3. **Owner: merge the workflow pull request** in this repo. From then on the
   read-only source check runs daily. Nothing writes.
4. **Wait for at least three daily source checks to pass** (Actions → "Weekly
   refresh" → each run's summary table). GitHub's runners were served a
   challenge page for every request on 2026-10-21 (T-093); the check passing
   once is not the same as passing reliably.
5. **Owner, in Railway: confirm what the Weekly Scraper service actually is,
   then turn its schedule off.** Note first, so it can be put back exactly:
   the cron expression, the start command (the repo default in `nixpacks.toml`
   is `python events_scraper.py`; the script's own header says
   `python weekly_refresh.py`), and the variable names. Remove the cron
   schedule or pause the service. **Do not delete the service or its
   variables.** Confirm no run is in progress.
6. **Owner, in GitHub:** Settings → Secrets and variables → Actions →
   Variables → new repository variable `WEEKLY_REFRESH_WRITES` = `enabled`.
7. **Owner or Claude: start one run by hand**, mode `refresh`. Read the summary
   table: phases completed 5 of 5, errors 0, a non-zero "fights upserted".
   The first run after a gap is the slow one.
8. **Claude: check the data** — the latest completed card has results and
   rounds; the next card's bouts match UFCStats; no fighter appears twice;
   issue #136 closes itself on the next pipeline-health run.
9. **Claude: tell the monitor who the writer is now** (small pull request):
   add `weekly-refresh.yml` to `WORKFLOWS` in `build/check-pipeline-health.js`
   (36 h), and change the two messages there that say "The Railway event
   scraper". Not done before the switch because it would be untrue.
10. **After two clean weeks, owner:** delete the Railway Weekly Scraper
    service. Not before; it is the rollback.

## Rollback

At any point after step 6:

1. Delete the variable `WEEKLY_REFRESH_WRITES` (or set it to anything else).
   The next run does the read-only check and skips the write job. If a refresh
   is running, let it finish or cancel it in the Actions tab; every write is an
   upsert on a UFCStats id, so a cancelled run leaves no half-written row that
   the next run does not correct.
2. Confirm in the Actions tab that no "Weekly refresh" run is in progress.
3. Restore the Railway schedule noted in step 5.

Nothing in the switch-over changes a database schema, and the workflow can be
removed by reverting its pull request.

## One thing to settle before step 6: is there a third writer?

On 2026-12-03 18:14, 2026-12-05 14:14 and 2026-12-07 14:05 UTC, card changes
for the 2026-12-05 and 2026-12-12 cards were written — new bouts with correct
UFCStats ids, and replaced bouts retired. Each batch carries one identical
timestamp, which the scraper cannot produce (it writes one row per request),
and they are not at the nightly job's hour. Something or someone else is
maintaining cards by hand or by another job. It is harmless beside the
scraper (same ids, so the scraper updates those rows rather than duplicating
them), but the owner should know what it is before calling the writer count
"one".

## Railway inventory: the account cannot be cancelled yet

Railway is not visible from GitHub or from the agent, so this is assembled
from the repositories and from what the database shows was written. The owner
should check it against the Railway dashboard.

| Railway service | repo | evidence it is alive | replaced by this work? |
|---|---|---|---|
| Weekly Scraper (`weekly_refresh.py`) | `cage-metrics-event-scrapper` | failing since the UFCStats rebuild | **Yes, once switched on** |
| Event scraper (`events_scraper.py`, the repo's default start command) | `cage-metrics-event-scrapper` | unknown whether it exists as a separate service; the monitor describes "the event scraper at 00:00 UTC" while `weekly_refresh.py` documents 06:00 on four days | Fixed in the same pull request, but **not** moved to GitHub. If it is a second service, it is a second writer to turn off at step 5 |
| Fighter scraper (`scraper.py`, nightly) | `cage-metrics-scrapper` | builds were failing from July; its `challenge.py` has the old pattern | **No** |
| Odds scraper + Polymarket capture (`odds_scraper.py`, `polymarket/`) | `cage-metrics-odds-scrapper` | **alive**: Polymarket rows written 2026-12-08 15:08 UTC | **No.** `odds.yml` covers The Odds API only; nothing on GitHub captures Polymarket |
| `cfl-snapshotter` (cron `0 18 * * 5`) | `cfl-snapshotter` | **alive**: wrote 16 rows on Friday 2026-12-04 18:02 UTC | **No** |

At least two Railway services are doing work that nothing else does. Cancelling
the account now would stop the Polymarket capture and the Friday `predictions`
snapshot. Each needs its own decision (move it, or retire it on purpose).
