# Moving the Weekly Scraper from Railway to GitHub Actions

Written 2026-12-08 (T-109). Status: **steps 1–3 done, GitHub writes off.**
Railway is still the scheduled writer and is working again: the scraper fix was
merged (`6cba349`) and one Railway run on 2026-12-08 completed 5 of 5 phases
with 0 errors, filling the 2026-12-05 card (14 of 14 results, rounds on all
14). Next is step 4, the three daily source checks.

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
5. **Owner, in Railway: turn the Weekly Scraper's schedule off.** To put it
   back exactly: cron `0 0 * * *`, start command `python -u weekly_refresh.py`,
   restart policy "never". Remove the cron schedule only. **Do not delete the
   service or its variables.** Confirm no run is in progress.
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

## Railway inventory (read from Railway, 2026-12-08)

Six projects. Read-only; nothing was changed.

| project → service | repo | schedule | start command | state |
|---|---|---|---|---|
| Event Scraper → **Weekly Scraper** | `cage-metrics-event-scrapper` | `0 0 * * *` (daily 00:00 UTC) | `python -u weekly_refresh.py` | **Crashing nightly.** Log, 2026-12-08: "still challenged after solve attempts", 0 events. Variables: `SUPABASE_URL`, `SUPABASE_SECRET_KEY`, `REPAIR_MAX_FIGHTS` (the log shows it is 0, so round repair is off there) |
| Event Scraper → `cage-metrics-event-scrapper` | same | none | `python events_scraper.py`, no `INCREMENTAL` (a full rescan) | Dormant. Only deploys when a file named `FULL_RESCAN_APPROVED` changes; last ran 2026-10-15. Merging the scraper fix does not start it |
| humble-integrity → `cfl-snapshotter` | `cfl-snapshotter` | `0 18 * * 5` | — | **Working.** The only healthy job on the account |
| model → `cage-metrics-odds-scrapper` | `cage-metrics-odds-scrapper` | none | — | Dead: every build has failed since 2026-07-01 |
| skillful-transformation → `cage-metrics-odds-scrapper` | same | none | — | Dead: every build has failed since 2026-07-01 |
| radiant-caring → `cage-metrics-scrapper` (fighter scraper) | `cage-metrics-scrapper` | none | — | Dead: build failed 2026-07-01, no schedule |
| odds backfill | — | — | — | Empty project |

What this settles:

- **Railway runs `weekly_refresh.py`, daily at 00:00 UTC.** Merging the scraper
  fix redeploys that service (it follows `main` with no watch pattern) and does
  not trigger the full-rescan service.
- **The Polymarket capture is not on Railway.** An earlier draft of this
  document said it was. Both odds services there have had failing builds since
  July, while Polymarket rows are still being written daily, so that capture
  runs somewhere else (the odds repo's own automation is the likely place; not
  checked, that repo is outside this session).
- **After this job moves, `cfl-snapshotter` is the only thing on Railway doing
  any work.** `predictions` has no public consumer (D-021). Whether to move it
  or retire it is the one decision between the owner and cancelling Railway.
  The four dead or empty services can be deleted with no effect on data.
- **The fighter scraper has not run since July.** Fighter records are being
  kept current only by this job's phase 4 (fighters who fought in the last 14
  days) and by new fighters being added as they appear on cards.
