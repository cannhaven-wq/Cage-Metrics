// =============================================================================
// build/fetch-odds.js — pull current UFC moneyline odds from The Odds API and
// write per-book snapshot rows into Supabase `fight_odds`.
// =============================================================================
// This writes the SAME snapshot shape the cage-metrics-odds-scrapper Railway
// cron uses — one row per (fight, side, book, captured_at):
//
//   { fight_id, fighter_id, book_id, side:'A'|'B', american_odds, implied_prob,
//     captured_at, source_url }   (is_opener / is_closer default FALSE)
//
// so the existing `v_fight_odds_consensus` view and the parlay/event/index
// pages read it with no other changes. (The previous version of this file wrote
// a one-row-per-fight `american_odds_a/b` shape that collided with the live
// table — that's why the workflow was disabled. Fixed here.)
//
// Runs in CI via .github/workflows/odds.yml. Requires two secrets:
//   - ODDS_API_KEY              (the-odds-api.com)
//   - SUPABASE_SERVICE_ROLE_KEY (Supabase → Project Settings → API; legacy JWT
//                                service_role key, NOT the sb_secret_ format)
//
// The service-role key bypasses RLS so we can write without an auth session.
// Keep it in GitHub Secrets only — never commit it.
//
// Cost: ONE API request per run (regions=us, markets=h2h) = 1 credit, and it
// returns the whole MMA slate at once. Free tier is 500/mo.
//
// CADENCE (changed 2026-08-30): the workflow now wakes HOURLY, but this script
// decides whether the run is worth a credit before spending one — see
// shouldSpendCredit(). A price captured once a day is not a closing price: with
// the old every-2h-on-paper schedule the freshest line we held going into a
// bell could be ~24h stale, which makes CLV a guess. Now:
//
//   * card today or tomorrow (UTC) -> capture every hour, so the last line we
//     hold before any bell is at most ~60 minutes old
//   * no card in that window       -> one baseline capture a day (08:00 UTC) to
//     keep openers and slow line movement on file
//
// Budget: ~8 card-adjacent days/month x 24 + ~22 quiet days x 1 = ~215 credits,
// well inside the 500 cap and far denser where it actually matters. Quiet-hour
// runs exit BEFORE the API call, so they cost nothing.
// =============================================================================

const { createClient } = require('@supabase/supabase-js');

const ODDS_API_KEY = process.env.ODDS_API_KEY;
const SUPABASE_URL = 'https://uftancejftcryfvbggll.supabase.co';
// CI sets SUPABASE_SERVICE_ROLE_KEY; local Windows env uses SUPABASE_SECRET_KEY.
// Either works (both must be the legacy JWT service_role key to bypass RLS).
const SUPABASE_SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SECRET_KEY;
const SOURCE_TAG = 'the-odds-api:mma_mixed_martial_arts';
// DRY_RUN=1 → fetch + match + build rows but DON'T write. For safe local testing.
// A fixture replay is always a dry run: synthetic quotes must never be stored.
const DRY_RUN = !!process.env.DRY_RUN || !!process.env.ODDS_FIXTURE;

// Which feed and response shape produced a row. Bumped when the request or the
// parsing changes in a way that could shift timings without changing a price —
// CLV-001 §4 item 6 exists because that has to be detectable afterwards.
const FEED_VERSION = 'odds-api-v4:h2h:2026-09-16';

// Credentials are checked inside main(), not at module load, so this file can be
// require()d by build/test-fetch-odds.js to exercise the pure row builders with
// no key and no network. A script that cannot be tested without credentials
// tends not to be tested.
function requireCredentials() {
  if (!ODDS_API_KEY && !process.env.ODDS_FIXTURE) {
    console.error('ODDS_API_KEY missing. Set it in GitHub Secrets (or env for local runs).');
    process.exit(1);
  }
  if (!SUPABASE_SERVICE_KEY) {
    console.error('SUPABASE_SERVICE_ROLE_KEY (or SUPABASE_SECRET_KEY) missing.');
    process.exit(1);
  }
}

const sb = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY || 'no-key-required-for-require', {
  auth: { persistSession: false, autoRefreshToken: false }
});

// -----------------------------------------------------------------------------
// Helpers
// -----------------------------------------------------------------------------

// Casing, apostrophes, accents, punctuation, and generational suffixes all vary
// between the Odds API and our `fighters` table. Normalize aggressively, and
// strip trailing jr/sr/ii/iii/iv/v so "Kai Kamaka III" == "Kai Kamaka" and
// "Khalil Rountree Jr" == "Khalil Rountree". Applied to BOTH sides so it stays
// symmetric.
function normalizeName(name) {
  return String(name || '')
    .toLowerCase()
    .normalize('NFD').replace(/\p{Diacritic}/gu, '')
    .replace(/'/g, '')
    .replace(/[^a-z0-9 ]/g, ' ')
    .replace(/\b(jr|sr|ii|iii|iv|v)\b/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function americanToImplied(american) {
  if (american == null) return null;
  if (american > 0) return 100 / (american + 100);
  return -american / (-american + 100);
}

function impliedToAmerican(p) {
  if (p == null || p <= 0 || p >= 1) return null;
  return Math.round(p >= 0.5 ? (-100 * p) / (1 - p) : (100 * (1 - p)) / p);
}

// The synthetic consensus "book": one row per (fight, side) per run holding the
// median implied probability across all real books in that snapshot. Gives the
// models a single canonical price series — and, via the is_opener flag below, a
// locked opening price — even though the underlying book set varies run to run.
const CONSENSUS_BOOK_NAME = 'CFL Consensus (Odds API)';

// -----------------------------------------------------------------------------
// 0. Cadence gate — is this hourly wake-up worth a credit?
// -----------------------------------------------------------------------------
// Runs against `events` only (free), before any Odds API call. FORCE=1 (set by
// workflow_dispatch) always spends, so a manual run is never silently skipped.

const BASELINE_HOUR_UTC = 8;

// CLV-001's staleness limit is 45 minutes, and it was derived from a MEASURED
// 30-minute near-card capture interval plus 15 minutes of grace. An hourly
// capture cannot satisfy it: a bell at :59 leaves the freshest quote 59 minutes
// old, and the observation is unscored on a stale price.
//
// So near a bell the job captures every 30 minutes, which is the cadence the
// frozen limit already assumes. Worst case becomes 29 minutes and change, and
// the limit is satisfiable by construction rather than by luck.
//
// The workflow wakes every 15 minutes; shouldCaptureNow() decides, before any
// API call, whether the wake is worth a credit. Quiet wakes cost nothing.
const NEAR_BELL_WINDOW_H = Number(process.env.NEAR_BELL_WINDOW_H || 3);
const NEAR_BELL_INTERVAL_MIN = 30;

// -----------------------------------------------------------------------------
// Credit budget — the hard ceiling (CLV-001 Amendment 4)
// -----------------------------------------------------------------------------
// Five-minute capture through a live card is what makes the late pre-fight proxy
// worth having: the last price before the card starts is then five minutes old
// rather than thirty. It is also expensive enough to break the free tier if it
// runs unchecked.
//
// Measured, 2025-01 to 2026-08: 3.7 UFC events a month on average, 6 in the
// busiest month. At 5-minute cadence a single card costs roughly 93 h2h credits.
// Six of those plus the daily baselines is ~640 — over a 500-credit allowance.
//
// So the cadence is a TARGET and the ceiling is a GOVERNOR. Before each call the
// job asks how many credits are left this month, how many cards are still to
// come, and picks the finest cadence on the ladder that fits. When the budget is
// tight it degrades 5 -> 10 -> 15 -> 30 rather than stopping, because a
// thirty-minute-old price still clears the frozen 45-minute staleness limit; and
// below a hard floor it stops entirely rather than spending a credit that does
// not exist.
//
// No paid tier, ever, without an L3. The governor exists so that stays true
// without anyone having to watch it.
// THE APPROVED FREE ALLOWANCE. A hard constant, deliberately not configurable
// upward.
//
// Any spend above this is money, and money is an L3 decision. An automated job
// must never be able to authorise one — not through an environment variable, and
// not by noticing that the provider is willing to sell more. Both of those look
// like "more headroom" to a naive governor and neither is permission.
//
// So: env may LOWER the cap (useful for a dry month or extra caution) and can
// never raise it, and a provider quota reading above the ceiling is clamped to
// it and flagged rather than spent.
const FREE_TIER_CREDIT_CAP = 500;

function resolveMonthlyCap(envValue) {
  const requested = Number(envValue);
  if (!Number.isFinite(requested) || requested <= 0) return FREE_TIER_CREDIT_CAP;
  if (requested > FREE_TIER_CREDIT_CAP) {
    console.warn(`[budget] ODDS_MONTHLY_CAP=${requested} exceeds the approved ` +
      `free allowance of ${FREE_TIER_CREDIT_CAP} — ignoring it and holding at ` +
      `${FREE_TIER_CREDIT_CAP}. Raising the ceiling is an L3 decision, not an ` +
      `environment variable.`);
    return FREE_TIER_CREDIT_CAP;
  }
  return requested;
}

const MONTHLY_CREDIT_CAP = resolveMonthlyCap(process.env.ODDS_MONTHLY_CAP);
// Standing reserve: one baseline capture a day for a whole month (~30) plus
// headroom for retries and manual FORCE runs. Held back before any card is
// budgeted, so a busy month cannot eat the days between cards.
//
// 75, not 45. Walked across months of 1 through 8 cards, a 45-credit reserve
// goes eight credits over the allowance at seven cards; 75 leaves a worst case
// of +19. The cost of the larger reserve is that a busy month coarsens its
// cadence sooner — lead time, not correctness.
const APPROVED_CREDIT_RESERVE = 75;

// Env may RAISE the reserve (spend less) and never lower it. Lowering a reserve
// is the same act as raising a cap wearing a different hat: it frees credits the
// governor had been told to hold back.
function resolveReserve(envValue) {
  const requested = Number(envValue);
  if (!Number.isFinite(requested) || requested < 0) return APPROVED_CREDIT_RESERVE;
  if (requested < APPROVED_CREDIT_RESERVE) {
    console.warn(`[budget] ODDS_CREDIT_RESERVE=${requested} is below the ` +
      `approved reserve of ${APPROVED_CREDIT_RESERVE} — ignoring it. Lowering ` +
      `the reserve frees credits the governor was told to hold back, which is ` +
      `the same decision as raising the cap.`);
    return APPROVED_CREDIT_RESERVE;
  }
  return requested;
}

const CREDIT_RESERVE = resolveReserve(process.env.ODDS_CREDIT_RESERVE);
const CREDIT_HARD_FLOOR = 10;
const LIVE_CADENCE_LADDER = [5, 10, 15, 30];
const WAKE_INTERVAL_MIN = 5;              // must match the cron in odds.yml
const TOTALS_MIN_INTERVAL_MIN = 30;       // DUR-001 keeps its density, not more

// What one card costs at the COARSEST rung — 30-minute flow capture plus the
// card day's hourly captures outside the flow window. Measured by walking a card
// day through shouldCaptureNow at the 30-minute rung.
//
// It has to be reserved for every card still to come, not just averaged in.
// Without it the governor spends generously on the first cards of a busy month
// and arrives at the last one with nothing — which is how a six-card month went
// eight credits over the allowance in testing before this line existed.
const MIN_CARD_COST = 35;

// A card day also costs hourly captures outside the flow window — the hours
// before the lead-in opens and after the card is over. Measured at ~15. The
// projection has to include it: budgeting only the flow calls understates a
// card by that much, and four cards' worth of understatement is a blown
// allowance.
const CARD_DAY_HOURLY_TAIL = 15;

// The finest affordable cadence for the rest of this card, or null to stop.
// Pure — build/test-fetch-odds.js walks whole months through it.
function planLiveCadence({ creditsRemaining, cardsRemaining, minutesRemainingInCard }) {
  if (!Number.isFinite(creditsRemaining)) {
    // Unknown budget is treated as tight, not as unlimited. The usage ledger is
    // unreadable on a fresh database and on the first run of the month, and
    // guessing generously there is how a free tier turns into a bill.
    //
    // The coarsest rung is safe here without a fit check, and provably so: a
    // month spent entirely at 30 minutes costs ~35 credits a card, so even eight
    // cards plus daily baselines sit far inside the allowance. The test
    // 'the coarsest rung alone can never exhaust the allowance' pins that, which
    // is what makes this branch defensible rather than hopeful.
    return LIVE_CADENCE_LADDER[LIVE_CADENCE_LADDER.length - 1];
  }
  if (creditsRemaining <= CREDIT_HARD_FLOOR) return null;
  // What this card may spend: what is left, less the standing reserve, less the
  // floor cost of every card that still has to happen after it.
  const laterCards = Math.max(0, (cardsRemaining ?? 1) - 1);
  const perCard = Math.max(
    0, creditsRemaining - CREDIT_RESERVE - MIN_CARD_COST * laterCards);
  for (const minutes of LIVE_CADENCE_LADDER) {
    const calls = Math.ceil(Math.max(0, minutesRemainingInCard) / minutes)
      + CARD_DAY_HOURLY_TAIL;
    if (calls <= perCard) return minutes;
  }
  // NOTHING on the ladder fits. Stop.
  //
  // This used to fall through to the coarsest rung, which quietly converted "we
  // cannot afford any cadence" into "spend at 30 minutes anyway" — a ceiling
  // with a hole in it, and the hole opened exactly when the budget was tightest.
  // A ceiling that yields under pressure is not a ceiling.
  //
  // Stopping loses the rest of this card's capture. Overspending would mean paid
  // usage, which is an L3 decision and not one a scheduled job gets to make.
  return null;
}

// How long after a card's scheduled start it can still be running. Prelims to
// main event is about five hours; seven is a generous ceiling that bounds the
// spend if a completion signal never arrives. It is a CAPTURE bound, not a
// measurement rule — it decides how much data exists, never what a number means,
// so it is tunable without an amendment.
const EVENT_FLOW_MAX_H = Number(process.env.EVENT_FLOW_MAX_H || 7);

// -----------------------------------------------------------------------------
// Event flow (CLV-001 Amendment 3)
// -----------------------------------------------------------------------------
// A card is one scheduled start and then a queue. The published commence time
// belongs to the FIRST bout; every later bout begins when the one before it
// ends. So "capture near the bell" cannot mean "capture near the one timestamp
// we were given" — that timestamp is right for one fight out of thirteen.
//
// Instead the card enters FLOW at its scheduled start and stays in flow until
// its last bout is done (or the ceiling above, whichever comes first). Through
// the flow the job captures every 30 minutes, which is what gives each fight in
// the queue a quote inside the 45-minute staleness limit of its own start.
//
// The previous bout ending is a TRIGGER here and nothing more. It sharpens which
// fight we are capturing for; it does not decide any fight's closing price. The
// close is the last valid pre-live quote for the upcoming fight, decided in
// cfl_engine/clv/scoring.py against v_clv_close_reference.

// Is a card currently running? Lead-in counts too: NEAR_BELL_WINDOW_H before the
// scheduled start, so the opening bout has a fresh quote of its own.
//
// ONLY a real schedule counts. DUR-001's v_fight_start_best always answers,
// falling back to the event date at 18:00 UTC, so a caller reading start_at
// without start_basis would burst-capture against a placeholder for every fight
// ever recorded.
function nearBellWindow(candidateFights, now = new Date(), windowH = NEAR_BELL_WINDOW_H) {
  const t = now.getTime();
  return (candidateFights || []).some(f => {
    if (!f.start_at) return false;
    if (!['bell_at', 'provider_commence'].includes(f.start_basis)) return false;
    const s = new Date(f.start_at).getTime();
    if (f.card_complete) return false;          // the night is over, stop spending
    // Lead-in before the scheduled start, then the whole flow window after it.
    return s > t - EVENT_FLOW_MAX_H * 3600000 && s < t + windowH * 3600000;
  });
}

// Which fight the capture is currently FOR, given what has finished. Used for
// logging and for stamping bout_started_at; it does not gate anything, because
// the job captures the whole slate in one request either way.
//
// `completed_at` comes from the fight_bout_completions ledger and is only ever
// an EXACT observation — never the result scraper's "we first saw a winner at
// T", which is completion plus unknown lag. An upper bound used here would mark
// the next fight as started too late and admit in-play quotes as its close.
function currentBout(cardFights, now = new Date()) {
  const ordered = (cardFights || [])
    .filter(f => Number.isInteger(f.bout_order))
    .sort((a, b) => a.bout_order - b.bout_order);
  if (!ordered.length) return null;
  const t = now.getTime();
  for (const f of ordered) {
    if (!f.completed_at || new Date(f.completed_at).getTime() > t) return f;
  }
  return null;                                   // every bout on the card is done
}

// WHEN THIS FIGHT ACTUALLY BEGAN — a fact, or null.
//
// Only a confirmed bell qualifies. This field, and the is_live flag keyed to it,
// are claims about what happened; nothing else may fill them.
//
// It used to fall back to the previous bout's completion, which asserted that
// fight N+1 began the instant fight N ended. It did not — the walkout sits
// between them — so that was a manufactured fact in a column whose only job is
// to hold real ones. CLV scoring never needed it: it excludes quotes at or after
// the frozen cutoff directly, against proxyCutoffAt below.
function boutStartedAt(fight) {
  if (fight && fight.bell_at) return new Date(fight.bell_at).toISOString();
  return null;
}

// THE FROZEN OPERATIONAL CUTOFF for this fight — CLV-001 v1.0.8.
//
//   bout 1      the card's scheduled start
//   bout 2..N   the exact completion of the immediately previous bout
//
// A cutoff, not a start. For later bouts it precedes the bell by the walkout
// interval, which is exactly why it is stored under its own name rather than
// borrowing bout_started_at's.
function proxyCutoffAt(fight, prevCompletedAt, scheduledFirstBoutAt) {
  if (fight && fight.bout_order === 1) {
    return scheduledFirstBoutAt ? new Date(scheduledFirstBoutAt).toISOString() : null;
  }
  if (fight && fight.bout_order > 1 && prevCompletedAt) {
    return new Date(prevCompletedAt).toISOString();
  }
  return null;
}

// Minutes of card still to run — how much 5-minute capture is still owed. Used
// only by the budget governor, so an over-estimate costs cadence, never data.
function minutesRemainingInCard(candidateFights, now = new Date()) {
  const t = now.getTime();
  let latest = 0;
  for (const f of candidateFights || []) {
    if (!f.start_at) continue;
    if (!['bell_at', 'provider_commence'].includes(f.start_basis)) continue;
    const end = new Date(f.start_at).getTime() + EVENT_FLOW_MAX_H * 3600000;
    if (end > latest) latest = end;
  }
  return latest <= t ? 0 : Math.round((latest - t) / 60000);
}

// How much early a wake may be and still count as due. Absorbs scheduler jitter
// so a cadence polled at 29.98 minutes does not slip a whole rung. One minute
// cannot meaningfully move the spend: at the 30-minute rung it is worth under
// two extra calls across a seven-hour card.
const DUE_TOLERANCE_MIN = 1;

// Is a capture DUE, measured from when we last captured rather than from where
// the wall clock happens to sit?
//
// The phase test in shouldCaptureNow (`min % cadence < WAKE_INTERVAL_MIN`) is
// only correct if the cron really fires every WAKE_INTERVAL_MIN minutes.
// GitHub Actions does not promise that, and on this repository it does not
// deliver it: a `*/5` schedule is throttled to a handful of runs a day at
// arbitrary minutes. Measured 2026-09-19, the wakes landed at :43, :30, :35 and
// :35 — not one inside minutes 0-4 — so the hourly tier's gate never opened.
// UFC 331 was a card day and this job captured NOTHING; the only moneyline rows
// on file for it that morning came from another writer.
//
// Elapsed time is what the cadence was always trying to express, and it is
// robust to an unreliable wake. It also cannot spend faster than the ladder
// already permits — a capture still needs `cadenceMin` minutes to have passed —
// so the credit ceiling is untouched and no rung is widened.
//
// Returns true/false when the last capture is known and null when it is not, so
// the caller falls back to the phase test. A missing or unreadable ledger
// therefore degrades to the OLD behaviour, never to "capture on every wake".
function dueSinceLastCapture(lastCaptureAt, now, cadenceMin) {
  if (!(lastCaptureAt instanceof Date)) return null;
  const t = lastCaptureAt.getTime();
  if (!Number.isFinite(t)) return null;
  const elapsedMin = (now.getTime() - t) / 60000;
  // A last capture in the future is clock skew or a bad row, not a fresh
  // capture. Do not trust it to suppress a capture; fall back instead.
  if (elapsedMin < 0) return null;
  return elapsedMin >= cadenceMin - DUE_TOLERANCE_MIN;
}

// The cadence decision for one wake-up. Pure, so build/test-fetch-odds.js can
// walk whole months through it and count the credits.
//
// `budget` is { creditsRemaining, cardsRemaining }. Omit it and the governor
// treats the budget as unknown, which means tight — see planLiveCadence.
//
// `lastCaptureAt` is when THIS job last wrote a quote, or null/undefined when
// that is unknown. Supplied, the tiers below become elapsed-time gates;
// omitted, they keep the original wall-clock phase behaviour exactly.
function shouldCaptureNow(candidateFights, now, hasCardInWindow, budget = {},
                          lastCaptureAt = null) {
  const min = now.getUTCMinutes();
  if (nearBellWindow(candidateFights, now)) {
    const cadence = planLiveCadence({
      creditsRemaining: budget.creditsRemaining,
      cardsRemaining: budget.cardsRemaining ?? 1,
      minutesRemainingInCard: budget.minutesRemainingInCard
        ?? minutesRemainingInCard(candidateFights, now),
    });
    if (cadence === null) {
      return { yes: false, cadence: null,
               why: `no cadence fits the remaining budget ` +
                    `(${budget.creditsRemaining ?? 'unknown'} credit(s) left, ` +
                    `${budget.cardsRemaining ?? 1} card(s) still to cover) — ` +
                    `capture stopped rather than spending past the free allowance` };
    }
    const flowDue = dueSinceLastCapture(lastCaptureAt, now, cadence);
    if (flowDue === null ? (min % cadence < WAKE_INTERVAL_MIN) : flowDue) {
      return { yes: true, cadence,
               why: `card in flow — ${cadence}-minute cadence` +
                    (cadence === LIVE_CADENCE_LADDER[0] ? '' : ' (budget-degraded)') };
    }
    return { yes: false, cadence,
             why: flowDue === null
               ? `card in flow but off the ${cadence}-minute beat`
               : `card in flow, ${cadence}-minute cadence not due yet` };
  }
  if (hasCardInWindow) {
    const hourlyDue = dueSinceLastCapture(lastCaptureAt, now, 60);
    if (hourlyDue === null ? (min < WAKE_INTERVAL_MIN) : hourlyDue) {
      return { yes: true, cadence: 60, why: 'card today or tomorrow — hourly cadence' };
    }
    return { yes: false, cadence: 60,
             why: hourlyDue === null
               ? 'card window but not the top of the hour'
               : 'card window, hourly cadence not due yet' };
  }
  // The daily baseline is ONE capture per baseline day, where a day runs from
  // BASELINE_HOUR_UTC to the same hour tomorrow. Any wake whose last capture
  // falls before the most recent boundary takes it.
  //
  // Corrected 2026-12-09. This used to need a full 24 hours since the last
  // capture AND a wake at or after the anchor hour. GitHub delivers this
  // workflow about twice a day at drifting times, so a wake 22 hours after the
  // last capture skipped, the next one landed before the anchor hour and
  // skipped too, and prices sat for two days (measured: 30 h and climbing when
  // a manual run ended it). Still one credit a day; no longer dependent on
  // when the wake happens to arrive.
  const knownLast = dueSinceLastCapture(lastCaptureAt, now, 0) !== null;
  const boundary = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(),
    now.getUTCDate(), BASELINE_HOUR_UTC));
  if (boundary > now) boundary.setUTCDate(boundary.getUTCDate() - 1);
  if (!knownLast
        ? (now.getUTCHours() === BASELINE_HOUR_UTC && min < WAKE_INTERVAL_MIN)
        : lastCaptureAt < boundary) {
    return { yes: true, cadence: 1440, why: 'daily baseline capture' };
  }
  return { yes: false, cadence: null,
           why: knownLast
             ? 'no card today or tomorrow and today\'s baseline is already captured'
             : 'no card today or tomorrow and not the baseline hour' };
}

// The authoritative credit count is the Odds API's own x-requests-remaining
// header. Each run stores it so the NEXT run — a separate Actions invocation
// with no shared memory — can gate BEFORE calling. An unreadable or empty ledger
// yields null, which planLiveCadence treats as tight rather than unlimited.
// A provider quota larger than the approved free allowance means somebody has a
// paid plan attached — deliberately or by a provider promotion. Either way it is
// NOT permission for this job to spend more.
//
// Clamping ALONE was a bug, and it is the one this rewrite fixes. Clamping a
// 19,500-credit balance to 500 on every run makes the budget read 500 every
// time: it never declines, the governor never degrades, and the ceiling is
// decorative. The clamp is now only the second half of the answer — the first is
// `spentThisMonth`, our own count, which nothing upstream can reset.
function clampToFreeAllowance(remaining) {
  if (!Number.isFinite(remaining)) return undefined;
  if (remaining > MONTHLY_CREDIT_CAP) {
    console.warn(`[budget] the provider reports ${remaining} credits remaining, ` +
      `above the approved free allowance of ${MONTHLY_CREDIT_CAP}. A larger quota ` +
      `is not authorisation to spend more — raising the ceiling is an L3 ` +
      `decision. Using our own month-to-date count instead.`);
    return MONTHLY_CREDIT_CAP;
  }
  return remaining;
}

// What WE have spent this month, counted from our own append-only ledger. One
// row per API call, each carrying what that call cost (h2h alone is 1 credit;
// h2h+totals is 2).
//
// This is the authoritative side of the budget, precisely because it cannot be
// reset from outside. The provider's remaining-balance header is a cross-check
// and is believed only when it is SMALLER — it catches calls we made but failed
// to log, while never handing us headroom our own count says we have spent.
function spentThisMonth(rows) {
  return (rows || []).reduce(
    (total, r) => total + (Number(r.credits_charged) || 1), 0);
}

// The budget the governor plans against: whichever of the two accounts is
// tighter.
//
// An EMPTY ledger with no provider reading is unknown, not "nothing spent"
// (T-029). A freshly created odds_api_usage table — or one we have never
// written to this month — would otherwise read as the full allowance and send
// the governor to its finest rung on a false premise. Unknown reads as tight;
// the first capture records the provider's own balance, and from then on the
// ledger seeds itself.
function remainingCredits(ledgerRows, providerRemaining) {
  const byOurCount = MONTHLY_CREDIT_CAP - spentThisMonth(ledgerRows);
  const clamped = clampToFreeAllowance(providerRemaining);
  if (!Number.isFinite(clamped)) {
    return (ledgerRows || []).length ? byOurCount : undefined;
  }
  return Math.min(byOurCount, clamped);
}

async function readCreditBudget(now) {
  const monthStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1))
    .toISOString();

  // Every call WE made this month, with what each cost. The provider resets the
  // allowance monthly, so the window starts at the first of the month.
  const { data: rows, error } = await sb
    .from('odds_api_usage')
    .select('credits_charged, requests_remaining, observed_at')
    .gte('observed_at', monthStart)
    .order('observed_at', { ascending: false });
  if (error) {
    console.warn(`[budget] odds_api_usage unavailable (${error.message}) — ` +
      `treating the budget as unknown, which means tight. Apply ` +
      `research/clv/proposed_2026-09-16_event_flow.sql.`);
    return { creditsRemaining: undefined, cardsRemaining: 1, spent: undefined };
  }

  const spent = spentThisMonth(rows);
  const providerRemaining = rows && rows.length
    ? Number(rows[0].requests_remaining) : undefined;
  const creditsRemaining = remainingCredits(rows, providerRemaining);

  // How many cards still have to be paid for out of what is left.
  const monthEnd = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 0))
    .toISOString().slice(0, 10);
  const { data: rest } = await sb
    .from('events')
    .select('id')
    .gte('event_date', now.toISOString().slice(0, 10))
    .lte('event_date', monthEnd);
  const cardsRemaining = Math.max(1, (rest || []).length);

  return { creditsRemaining, cardsRemaining, spent };
}

// Record what the provider says we have left. Append-only; a failure here must
// never take the capture down, but it does mean the next run flies blind and
// therefore conservatively.
async function recordCreditUsage(used, remaining, creditsCharged) {
  const { error } = await sb.from('odds_api_usage').insert([{
    requests_used: used == null ? null : Number(used),
    requests_remaining: remaining == null ? null : Number(remaining),
    credits_charged: creditsCharged,
    observed_at: new Date().toISOString(),
  }]);
  // A failed write means this call is invisible to the next run's count, which
  // would UNDER-state the month's spend. Loud, because the ledger is the
  // authoritative side of the budget.
  if (error) {
    console.error(`[budget] could not record usage (${error.message}) — this ` +
      `call will not be counted against the month's allowance. The provider's ` +
      `own remaining balance is the only backstop until the next successful ` +
      `write.`);
  }
}

// When did THIS job last write a quote for one of the candidate fights?
//
// Scoped to rows carrying `feed_version`, which only this script sets, so the
// other writers to `fight_odds` — the Railway scraper and the Polymarket
// capture — cannot suppress our cadence. Their rows are not CLV-eligible (they
// carry none of the §4 capture fields), so treating one as "we just captured"
// would trade a scorable observation for an unscorable one.
//
// Any failure returns null, and a null puts shouldCaptureNow back on the
// wall-clock beat. That is the conservative direction: the old behaviour
// under-captures, it never overspends.
async function readLastCaptureAt(candidateFights) {
  const ids = (candidateFights || []).map(f => f.id).filter(id => id != null);
  if (ids.length === 0) return null;
  const { data, error } = await sb
    .from('fight_odds')
    .select('captured_at')
    .in('fight_id', ids)
    .not('feed_version', 'is', null)
    .order('captured_at', { ascending: false })
    .limit(1);
  if (error) {
    console.warn(`[cadence] could not read our last capture (${error.message}) — ` +
      `falling back to the wall-clock beat. Apply ` +
      `research/clv/proposed_2026-09-16_fight_odds_capture.sql if feed_version ` +
      `is missing.`);
    return null;
  }
  if (!data || !data.length || !data[0].captured_at) return null;
  const d = new Date(data[0].captured_at);
  return Number.isFinite(d.getTime()) ? d : null;
}

async function shouldSpendCredit(candidateFights) {
  const now = new Date();
  if (process.env.FORCE) {
    // FORCE overrides the CADENCE, never the CEILING. A hand-fired run is
    // allowed to ignore the beat so "is this thing on?" is never a silent skip;
    // it is not allowed to spend a credit the allowance does not have.
    const { creditsRemaining, spent } = await readCreditBudget(now);
    if (Number.isFinite(creditsRemaining) && creditsRemaining <= CREDIT_HARD_FLOOR) {
      console.error(`[cadence] FORCE set, but only ${creditsRemaining} credit(s) ` +
        `remain — at or below the hard floor of ${CREDIT_HARD_FLOOR}. Refusing: ` +
        `the ceiling is not overridable, and going past it means paid usage.`);
      return false;
    }
    console.log(`[cadence] FORCE set — capturing regardless of schedule ` +
      `[${creditsRemaining ?? 'unknown'} credit(s) left; ${spent ?? '?'} spent ` +
      `this month]`);
    return true;
  }
  const today = now.toISOString().slice(0, 10);
  const tomorrow = new Date(now.getTime() + 86400000).toISOString().slice(0, 10);

  const { data: near, error } = await sb
    .from('events')
    .select('name, event_date')
    .gte('event_date', today)
    .lte('event_date', tomorrow);
  if (error) throw new Error(`cadence events check: ${error.message}`);

  const budget = await readCreditBudget(now);
  const lastCaptureAt = await readLastCaptureAt(candidateFights);
  const decision = shouldCaptureNow(
    candidateFights, now, !!(near && near.length), budget, lastCaptureAt);
  console.log(`[cadence] ${decision.yes ? 'capturing' : 'skipping (0 credits)'} — ${decision.why}` +
    ` [budget: ${budget.spent ?? '?'} of ${MONTHLY_CREDIT_CAP} spent this month, ` +
    `${budget.creditsRemaining ?? 'unknown'} left, ` +
    `${budget.cardsRemaining} card(s) still to cover` +
    `; last capture ${lastCaptureAt ? lastCaptureAt.toISOString() : 'unknown (wall-clock beat)'}]`);
  return decision.yes;
}

// -----------------------------------------------------------------------------
// 1. Fetch raw odds from The Odds API (one request = whole MMA slate)
// -----------------------------------------------------------------------------

// DUR-001 (2026-09-14): the same request also carries the fight TOTALS market
// (over/under rounds) when wantTotals() says so. Each extra market costs one
// more credit per call (quota = markets x regions), so totals ride along only
// where a close can actually form — see wantTotals(). Totals rows go to the
// private, append-only `prop_odds` ledger; the moneyline path is unchanged.
let lastQuota = { used: null, remaining: null };

async function fetchOddsFromApi(markets = 'h2h') {
  // ODDS_FIXTURE=<path.json>: replay a saved/synthetic Odds API payload instead
  // of spending a credit. Forces DRY_RUN semantics upstream (see main) so a
  // fixture can never reach the database. Used by the DUR-001 ingestion check.
  if (process.env.ODDS_FIXTURE) {
    const fs = require('fs');
    const events = JSON.parse(fs.readFileSync(process.env.ODDS_FIXTURE, 'utf8'));
    console.log(`[odds-api] FIXTURE ${process.env.ODDS_FIXTURE}: ${events.length} events (markets=${markets}; no credit spent)`);
    return events;
  }
  const url = 'https://api.the-odds-api.com/v4/sports/mma_mixed_martial_arts/odds' +
    `?regions=us&markets=${encodeURIComponent(markets)}&oddsFormat=american&dateFormat=iso` +
    `&apiKey=${encodeURIComponent(ODDS_API_KEY)}`;

  // Retry transient failures (network, 429, 5xx) — a lost run here can cost a
  // fight's opener, since openers are first-capture. 4xx (bad key/params) is
  // not retried: the answer won't change and failed calls still show quota use.
  let lastErr;
  for (let attempt = 1; attempt <= 3; attempt++) {
    let res;
    try {
      res = await fetch(url);
    } catch (netErr) {
      lastErr = netErr;
      await new Promise(r => setTimeout(r, 2000 * attempt));
      continue;
    }
    console.log(`[odds-api] HTTP ${res.status} quota: used=${res.headers.get('x-requests-used')}, ` +
      `remaining=${res.headers.get('x-requests-remaining')}, last=${res.headers.get('x-requests-last')}`);
    // The provider's own count is the only authoritative budget. Store it so the
    // next run — a separate Actions invocation — can gate before calling.
    lastQuota = { used: res.headers.get('x-requests-used'),
                  remaining: res.headers.get('x-requests-remaining') };
    if (res.ok) {
      const events = await res.json();
      console.log(`[odds-api] got ${events.length} MMA events`);
      return events;
    }
    lastErr = new Error(`Odds API ${res.status} ${res.statusText}: ${await res.text()}`);
    if (res.status < 500 && res.status !== 429) break;
    await new Promise(r => setTimeout(r, 2000 * attempt));
  }
  throw lastErr;
}

// -----------------------------------------------------------------------------
// 2. Candidate fights (last 7 days through everything scheduled forward)
// -----------------------------------------------------------------------------

async function loadCandidateFights() {
  const cutoff = new Date(Date.now() - 7 * 86400000).toISOString().slice(0, 10);

  const { data: events, error: evErr } = await sb
    .from('events')
    .select('id, event_date')
    .gte('event_date', cutoff);
  if (evErr) throw new Error(`events fetch: ${evErr.message}`);
  if (!events || events.length === 0) {
    console.log('[supabase] no candidate events in the recent/upcoming window');
    return [];
  }

  const ids = events.map(e => e.id);
  const { data: fightsRaw, error: fErr } = await sb
    .from('fights')
    .select('id, event_id, fighter_a_id, fighter_b_id, fighter_a_name, fighter_b_name, bell_at, is_active')
    .in('event_id', ids);
  if (fErr) throw new Error(`fights fetch: ${fErr.message}`);

  // Drop retired bookings. A cancelled bout keeps its row forever — locked
  // picks, snapshots and captured quotes all reference it — but it is not on
  // the card, so it has no bell, no close and nothing worth capturing. Filtered
  // client-side on `!== false` (rather than .eq in the query) so a database
  // without the column behaves exactly as before, which is the same rule
  // cfl.orderCard applies in _shared.js.
  const fights = (fightsRaw || []).filter(f => f.is_active !== false);
  const retired = (fightsRaw || []).length - fights.length;
  console.log(`[supabase] ${fights.length} candidate fights across ${events.length} events` +
    (retired ? ` (${retired} retired booking(s) skipped)` : ''));

  // Best-known start time per fight (bell_at > provider commence > event-date
  // fallback), from the DUR-001 start hierarchy view. Used by wantTotals() and
  // promoteClosers(). Missing view (migration not applied) => empty map.
  const byDate = new Map(events.map(e => [e.id, e.event_date]));
  const { data: starts, error: sErr } = await sb
    .from('v_fight_start_best')
    .select('fight_id, start_at, start_basis')
    .in('fight_id', (fights || []).map(f => f.id));
  if (sErr) console.warn(`[start] v_fight_start_best unavailable (${sErr.message}) — apply dur001_migration.sql`);
  const startById = new Map((starts || []).map(s => [s.fight_id, s]));
  for (const f of fights || []) {
    f.event_date = byDate.get(f.event_id) || null;
    const s = startById.get(f.id);
    f.start_at = s ? s.start_at : null;
    f.start_basis = s ? s.start_basis : null;
  }

  await attachEventFlow(fights || []);
  return fights || [];
}

// THE LATEST COMPLETE CARD OBSERVATION, per event.
//
// Event Flow appends the WHOLE UFCStats card as one observation whenever the
// order changes, every row sharing one `observed_at`. The current order is a
// SNAPSHOT and has to be resolved as a unit.
//
// Taking the latest row per FIGHT — which this did — leaves a removed booking's
// stale order alive beside the current card: a fight that was bout 1 in an older
// observation and is absent from the newest one still resolves to bout 1, so the
// card has two current bout 1s, `is_first_bout` is wrong for one of them, and the
// previous-bout lookup walks into a dead booking. Silently.
//
// `rows` must arrive ordered observed_at DESC, id DESC. Returns fight_id ->
// {fight_id, event_id, bout_order}, containing ONLY fights in the latest
// observation. Older rows are untouched in the ledger and readable as history.
//
// Scoped to 'ufcstats_card': that is the source with complete-card semantics, and
// mixing a partial observation from another source in here would truncate the
// current card. Mirrors the `latest_card` CTE in v_clv_close_reference.
function resolveCurrentCard(rows, source = 'ufcstats_card') {
  const latestInstant = new Map();          // event_id -> observed_at of the newest
  for (const r of rows) {
    if (r.source && r.source !== source) continue;
    if (!latestInstant.has(r.event_id)) latestInstant.set(r.event_id, r.observed_at);
  }
  const current = new Map();
  for (const r of rows) {
    if (r.source && r.source !== source) continue;
    if (r.observed_at !== latestInstant.get(r.event_id)) continue;
    if (!current.has(r.fight_id)) current.set(r.fight_id, r);
  }
  return current;
}

// Running order and bout completions (CLV-001 Amendment 3). Both ledgers are
// append-only and both may be absent — the migration that creates them is
// proposed, not applied — so every field here degrades to null and the capture
// falls back to the card-level cadence it had before. A missing ledger costs
// coverage; it never costs correctness, because an unknown bout start produces
// is_live = null, and null is never treated as "pre-start".
async function attachEventFlow(fights) {
  if (!fights.length) return;
  const ids = fights.map(f => f.id);

  // Every order row for these fights' EVENTS, not just these fights — resolving
  // the latest complete card needs the whole observation, including bouts that
  // are not in our candidate set.
  const eventIds = [...new Set(fights.map(f => f.event_id).filter(Boolean))];
  const { data: order, error: oErr } = await sb
    .from('fight_bout_order')
    .select('id, fight_id, event_id, bout_order, observed_at, source')
    .in('event_id', eventIds)
    .order('observed_at', { ascending: false })
    .order('id', { ascending: false });
  if (oErr) {
    console.warn(`[flow] fight_bout_order unavailable (${oErr.message}) — running ` +
      `order unknown, so no fight can be identified as the card's first bout. ` +
      `Apply research/clv/proposed_2026-09-16_event_flow.sql.`);
  }
  const orderBy = resolveCurrentCard(order || []);

  // is_exact only. The result scraper's "we first saw a winner at T" is
  // completion PLUS unknown lag; using it would place the next bout's start too
  // late and admit in-play quotes as its close.
  const { data: done, error: cErr } = await sb
    .from('fight_bout_completions')
    .select('fight_id, completed_at, observed_at, id')
    .in('fight_id', ids)
    .eq('is_exact', true)
    .order('observed_at', { ascending: false })
    .order('id', { ascending: false });
  if (cErr) {
    console.warn(`[flow] fight_bout_completions unavailable (${cErr.message}) — ` +
      `no bout completions, so only a card's first bout can ever be scored.`);
  }
  // LATEST OBSERVATION wins, not the latest instant. The ledger is append-only,
  // so a correction is a new row — and a correction usually moves the instant
  // EARLIER (9:31 misheard, 9:30 confirmed). Taking the max would keep the
  // superseded 9:31 forever, which is the opposite of what the correction is
  // for. Rows arrive ordered observed_at DESC, id DESC, so the first wins.
  const doneBy = new Map();
  for (const c of done || []) {
    if (!doneBy.has(c.fight_id)) doneBy.set(c.fight_id, c.completed_at);
  }

  // event -> bout_order -> fight_id, so "the bout before this one" is a lookup
  // rather than an assumption about id ordering.
  const byEventOrder = new Map();
  for (const f of fights) {
    const o = orderBy.get(f.id);
    f.bout_order = o ? o.bout_order : null;
    f.completed_at = doneBy.get(f.id) || null;
    if (o) byEventOrder.set(`${o.event_id}|${o.bout_order}`, f.id);
  }
  for (const f of fights) {
    const o = orderBy.get(f.id);
    f.prev_completed_at = null;
    if (o && o.bout_order > 1) {
      const prevId = byEventOrder.get(`${o.event_id}|${o.bout_order - 1}`);
      if (prevId) f.prev_completed_at = doneBy.get(prevId) || null;
    }
  }

  // A card is finished when every bout ON THE CURRENT CARD has an exact
  // completion. Only fights in the latest complete-card observation count — a
  // dead booking left behind in `fights` must not keep a finished night looking
  // unfinished and burning credits. Used only to stop spending.
  const cardFights = new Map();
  for (const f of fights) {
    if (!f.event_id) continue;
    if (!orderBy.has(f.id)) continue;            // not on the current card
    if (!cardFights.has(f.event_id)) cardFights.set(f.event_id, []);
    cardFights.get(f.event_id).push(f);
  }
  for (const f of fights) f.card_complete = false;
  for (const [, group] of cardFights) {
    const complete = group.length > 0 && group.every(f => f.completed_at);
    for (const f of group) f.card_complete = complete;
  }

  const withOrder = fights.filter(f => Number.isInteger(f.bout_order)).length;
  console.log(`[flow] running order known for ${withOrder}/${fights.length} candidate ` +
    `fight(s); ${doneBy.size} exact bout completion(s) on file`);
}

// Reduce a normalized name to first + last token only, so middle names don't
// block a match ("ian machado garry" -> "ian garry" to meet the Odds API's
// "Ian Garry"). Single-token names pass through unchanged.
function firstLast(normalized) {
  const t = normalized.split(' ').filter(Boolean);
  return t.length <= 1 ? normalized : `${t[0]} ${t[t.length - 1]}`;
}

// Third-tier key: the normalized name with every space removed, so word-break
// drift between sources ("JooSang Yoo" vs "Joo Sang Yoo", "DeLima" vs
// "De Lima") still matches. Symmetric, and stricter than first+last because
// every letter has to agree.
function squash(normalized) {
  return normalized.replace(/ /g, '');
}

// Fourth-tier key: the SURNAME pair, for the one drift the first three tiers
// cannot reach — a different FIRST name for the same fighter.
//
// Measured on the 2026-10-02 capture, all three existing tiers missed these,
// and all three missed them for the same reason:
//
//   ours "Mick Parkin"            feed "Michael Parkin"
//   ours "Alexander Hernandez"    feed "Alex Hernandez"
//   ours "Alexander Volkanovski"  feed "Alex Volkanovski"
//
// strict, firstLast and squash all key on the full given name, so a diminutive
// defeats every one of them. That cost UFC 332 two priced fights and UFC 333
// its MAIN EVENT. A prefix rule would catch Alex/Alexander and still miss
// Mick/Michael ("Mic" then k vs h), so the surname is the only key that works.
//
// WHY THIS IS SAFE, AND WHY IT IS GATED SO HARD: fight_odds is APPEND-ONLY. A
// wrong match writes a real sportsbook price onto the wrong fight, permanently,
// and that price then feeds the consensus, the movement cohort and CLV. So an
// ambiguous surname pair is not resolved, it is DISCARDED — see buildFightIndex.
// Failing to match costs a visible "No line yet"; matching wrongly costs a
// number nobody can ever remove.
function lastName(normalized) {
  const t = normalized.split(' ').filter(Boolean);
  return t.length ? t[t.length - 1] : normalized;
}

function pairKey(a, b) {
  return [a, b].sort().join('||');
}

// Index fights by sorted normalized name pair, regardless of which fighter the
// Odds API calls home vs away. Keep two indexes: a strict full-name one and a
// looser first+last one used only as a fallback.
function buildFightIndex(fights) {
  const strict = {};
  const loose = {};
  const squashed = {};
  const surnames = {};
  const surnameHits = {};
  for (const f of fights) {
    if (!f.fighter_a_name || !f.fighter_b_name) continue;
    const a = normalizeName(f.fighter_a_name);
    const b = normalizeName(f.fighter_b_name);
    strict[pairKey(a, b)] = f;
    const lk = pairKey(firstLast(a), firstLast(b));
    if (!(lk in loose)) loose[lk] = f; // first writer wins; ambiguous keys stay put
    const sk = pairKey(squash(a), squash(b));
    if (!(sk in squashed)) squashed[sk] = f;

    // Surname tier. NOT first-writer-wins: count every hit so an ambiguous key
    // can be removed below rather than silently resolved to whichever fight
    // happened to be read first.
    const la = lastName(a), lb = lastName(b);
    if (la.length >= 3 && lb.length >= 3 && la !== lb) {
      const nk = pairKey(la, lb);
      surnameHits[nk] = (surnameHits[nk] || 0) + 1;
      surnames[nk] = f;
    }
  }
  // Any surname pair claimed by more than one fight is DELETED, not resolved.
  // The fourth tier exists to recover a missed price; it must never be the
  // reason a price lands on the wrong fight, because fight_odds cannot be
  // edited afterwards.
  for (const k of Object.keys(surnameHits)) {
    if (surnameHits[k] > 1) delete surnames[k];
  }
  return { strict, loose, squashed, surnames };
}

// Known cases where the feed and our record use a different NAME, not just a
// different spelling — a surname change, most often on marriage. No automatic
// tier can recover these (the surname tier keys on the surname), and guessing
// would risk a permanent price on the wrong fight, so each one is listed by
// hand after checking the bout is the same: same card, same date, same
// opponent. Keys and values are normalizeName() output: feed name -> our name.
// Added 2026-10-12: UFC FN Buckley vs. Malott (10-17) had no price on
// Cerminara vs Stiller because the feed still says "Katlyn Chookagian".
function feedAlias(normalized) {
  const FEED_NAME_ALIASES = {
    'katlyn chookagian': 'katlyn cerminara',
  };
  return FEED_NAME_ALIASES[normalized] || normalized;
}

// Which corner of an already-identified bout a feed outcome name belongs to:
// 'A', 'B' or null. The full-name tiers come first. The surname is the LAST
// resort and only once lookupFight has already pinned the bout, because the
// feed's first name drifts (Alex/Alexander, Joe/Joseph, Sergei/Sergey) — and
// until 2026-10-19 that drift found the bout and then dropped one corner, so
// fight_odds held seven one-sided fights, UFC 333's main event among them, and
// every page read "No line yet". It refuses when both corners share a surname
// or it is too short to mean anything; the caller refuses a book whose two
// outcomes land on the same corner.
function cornerFor(feedName, fighterAName, fighterBName) {
  const n = feedAlias(normalizeName(feedName));
  const nA = normalizeName(fighterAName), nB = normalizeName(fighterBName);
  if (n === nA || firstLast(n) === firstLast(nA) || squash(n) === squash(nA)) return 'A';
  if (n === nB || firstLast(n) === firstLast(nB) || squash(n) === squash(nB)) return 'B';
  const l = lastName(n), lA = lastName(nA), lB = lastName(nB);
  if (l.length < 3 || lA === lB) return null;
  if (l === lA) return 'A';
  if (l === lB) return 'B';
  return null;
}

function lookupFight(index, homeName, awayName) {
  const a = feedAlias(normalizeName(homeName));
  const b = feedAlias(normalizeName(awayName));
  const la = lastName(a), lb = lastName(b);
  const surnameKey = (la.length >= 3 && lb.length >= 3 && la !== lb)
    ? pairKey(la, lb) : null;
  return index.strict[pairKey(a, b)]
    || index.loose[pairKey(firstLast(a), firstLast(b))]
    || index.squashed[pairKey(squash(a), squash(b))]
    || (surnameKey && index.surnames ? index.surnames[surnameKey] : null)
    || null;
}

// -----------------------------------------------------------------------------
// 3. Book directory — resolve Odds API book titles to odds_books.id,
//    creating any we haven't seen before.
// -----------------------------------------------------------------------------

async function resolveBooks(oddsEvents) {
  // distinct {title, key} pairs present in this slate
  const seen = new Map(); // normalized title -> { title, key }
  for (const e of oddsEvents) {
    for (const bm of e.bookmakers || []) {
      if (!bm.title) continue;
      const n = bm.title.trim().toLowerCase();
      if (!seen.has(n)) seen.set(n, { title: bm.title.trim(), key: bm.key || null });
    }
  }

  const { data: existing, error } = await sb.from('odds_books').select('id, name');
  if (error) throw new Error(`odds_books fetch: ${error.message}`);
  const byName = new Map((existing || []).map(b => [b.name.trim().toLowerCase(), b.id]));

  // Insert any missing books (uniform keys → DB defaults apply; name is UNIQUE
  // so ignoreDuplicates guards against a concurrent insert).
  const missing = [...seen.values()].filter(b => !byName.has(b.title.toLowerCase()));
  if (missing.length) {
    const { error: insErr } = await sb
      .from('odds_books')
      .upsert(missing.map(b => ({ name: b.title, short_code: b.key })),
              { onConflict: 'name', ignoreDuplicates: true });
    if (insErr) throw new Error(`odds_books insert: ${insErr.message}`);
    console.log(`[books] added ${missing.length} new book(s): ${missing.map(b => b.title).join(', ')}`);

    const { data: refreshed, error: reErr } = await sb.from('odds_books').select('id, name');
    if (reErr) throw new Error(`odds_books re-fetch: ${reErr.message}`);
    byName.clear();
    (refreshed || []).forEach(b => byName.set(b.name.trim().toLowerCase(), b.id));
  }
  return byName; // normalized name -> book_id
}

// -----------------------------------------------------------------------------
// 3b. Start times — the only thing that makes "the close" mean anything
// -----------------------------------------------------------------------------
// ufcstats gives us an event DATE and no start time. The Odds API gives a
// per-fight commence_time, and it is the only source we have for one today.
// It is a PROVIDER ESTIMATE, not the bell, so it is recorded in the append-only
// fight_start_estimates ledger (source 'odds_api_commence'), never written into
// fights.bell_at — that column stays reserved for a confirmed actual bell.
// v_fight_start_best resolves bell_at > latest provider commence > event-date
// fallback, and settlement defines the close as the last non-live capture
// STRICTLY BEFORE that start, rather than "the newest row we happen to hold" —
// which is how post-settlement sentinel prices (-199900 / +199900) end up
// flagged as closers and poison CLV.
//
// Duplicate observations (same fight, same commence) are no-ops via the ledger's
// unique index; a reschedule appends a new row and becomes the latest estimate.

async function recordStartEstimates(commenceByFight) {
  if (!commenceByFight.size) return;
  const rows = [...commenceByFight.entries()].map(([fight_id, start_at]) => ({
    fight_id, source: 'odds_api_commence', start_at,
  }));
  const { error } = await sb
    .from('fight_start_estimates')
    .upsert(rows, { onConflict: 'fight_id,source,start_at', ignoreDuplicates: true });
  if (error) {
    // Ledger missing (migration not applied) must not take the moneyline
    // capture down with it.
    console.warn(`[start] fight_start_estimates write failed: ${error.message}`);
    return;
  }
  console.log(`[start] recorded provider commence for ${rows.length} fight(s) (duplicates ignored)`);
}

// -----------------------------------------------------------------------------
// 3c. Closer promotion — one closing price per (fight, fighter, book)
// -----------------------------------------------------------------------------
// Openers are known at capture time; closers are not, because we cannot know a
// capture is the last one until the bell rings. So this runs after the fact:
// for every fight whose bell has passed, the latest capture before the bell
// becomes that book's closer, and anything else loses the flag.
//
// It CLEARS as well as sets, deliberately. The Polymarket scraper marks its
// newest row as the closer whether or not the fight has started, so its flag
// walks forward into post-fight captures. Left alone, that is a closing price
// taken after the result was known.
//
// Fights with no real start time (no bell_at and no provider commence — i.e.
// only the event-date fallback) are never touched — that leaves the BFO-era
// history (book 6, closers set by the backfill) exactly as it is.
//
// This flag only exists on the moneyline table. prop_odds never stores a closer
// flag: its close is computed by v_prop_odds_lifecycle from the same start
// hierarchy, so it can be recomputed when better start times arrive.

const CLOSER_LOOKBACK_DAYS = 21;

async function promoteClosers(candidateFights) {
  const now = Date.now();
  const floor = now - CLOSER_LOOKBACK_DAYS * 86400000;
  const due = (candidateFights || []).filter(f => {
    if (!f.start_at || !['bell_at', 'provider_commence'].includes(f.start_basis)) return false;
    const t = new Date(f.start_at).getTime();
    return t < now && t > floor;
  });
  if (!due.length) return;

  let promoted = 0, demoted = 0;
  for (const f of due) {
    const bell = new Date(f.start_at).toISOString();
    // Read EVERY capture for the fight, a page at a time. One unpaged select
    // stops at PostgREST's 1000 rows, and a heavily captured fight has more
    // than that. The rows it never saw included existing closers, so they were
    // never cleared, the new flag collided with them on uq_fight_odds_closer,
    // and the job died before capturing anything (UFC 335 night, 2026-12-13,
    // run 49070758924).
    const caps = [];
    for (let from = 0; ; from += 1000) {
      const { data, error } = await sb
        .from('fight_odds')
        .select('id, fighter_id, book_id, captured_at, is_closer')
        .eq('fight_id', f.id)
        .order('id', { ascending: true })
        .range(from, from + 999);
      if (error) throw new Error(`closer scan (fight ${f.id}): ${error.message}`);
      caps.push(...(data || []));
      if (!data || data.length < 1000) break;
    }
    if (!caps.length) continue;

    // Winner per (fighter, book): latest capture strictly before the bell.
    const best = new Map();
    for (const c of caps) {
      if (!(c.captured_at < bell)) continue;
      const k = `${c.fighter_id}|${c.book_id}`;
      const cur = best.get(k);
      if (!cur || c.captured_at > cur.captured_at) best.set(k, c);
    }
    const keep = new Set([...best.values()].map(c => c.id));

    const toSet = [...keep].filter(id => !caps.find(c => c.id === id).is_closer);
    const toClear = caps.filter(c => c.is_closer && !keep.has(c.id)).map(c => c.id);

    // CLEAR BEFORE SET — the order is load-bearing, not stylistic.
    //
    // `uq_fight_odds_closer` is UNIQUE (fight_id, side, book_id) WHERE
    // is_closer. Promoting first means that, for any (side, book) whose closer
    // MOVES to a newer capture, the new row is flagged while the old one still
    // is — two closers for one key — and the insert dies on the constraint.
    // The whole job then exits non-zero and captures nothing for ANY fight.
    //
    // That is not hypothetical: it took capture down on UFC 331 night
    // (2026-09-19, run 35469887759) on the retired Moicano-Ortega booking,
    // whose closer had to move from a 09-15 quote to a 09-16 one. Clearing
    // first leaves the key momentarily empty, which no constraint minds.
    if (toClear.length) {
      const { error: e2 } = await sb
        .from('fight_odds').update({ is_closer: false }).in('id', toClear);
      if (e2) throw new Error(`closer clear (fight ${f.id}): ${e2.message}`);
      demoted += toClear.length;
    }
    if (toSet.length) {
      const { error: e1 } = await sb
        .from('fight_odds').update({ is_closer: true }).in('id', toSet);
      if (e1) throw new Error(`closer set (fight ${f.id}): ${e1.message}`);
      promoted += toSet.length;
    }
  }
  if (promoted || demoted) {
    console.log(`[closers] ${due.length} fight(s) past the bell: promoted ${promoted} ` +
      `capture(s), cleared ${demoted} stale/post-bell flag(s)`);
  }
}

// -----------------------------------------------------------------------------
// 3d. Fight totals (DUR-001) — over/under rounds, appended to prop_odds
// -----------------------------------------------------------------------------
// Every quote is one immutable row: (fight, book, line, captured_at) with both
// prices, the provider's commence time as seen at capture, a live flag
// (captured at/after commence => in-play, never a close) and the raw provider
// metadata. No opener/closer flags are stored: v_prop_odds_lifecycle derives
// them from the start hierarchy, so they can be recomputed later.
//
// Credit budget. Totals add one credit per call. They are requested when:
//   * FORCE=1 (manual run), or
//   * a candidate fight's best-known start is within TOTALS_HOURLY_WINDOW_H
//     hours (hourly density right where the close forms), or
//   * it is an even UTC hour inside the card window, or
//   * it is the daily baseline hour (so opening lines are on file for the
//     Phase-8 opener test).
// Set ODDS_MARKETS to override entirely (e.g. 'h2h' to switch totals off).
const TOTALS_HOURLY_WINDOW_H = Number(process.env.TOTALS_HOURLY_WINDOW_H || 6);
const TOTALS_ENABLED = (process.env.ODDS_MARKETS || 'h2h,totals').split(',').map(s => s.trim()).includes('totals');

function wantTotals(candidateFights, now = new Date()) {
  if (!TOTALS_ENABLED) return { yes: false, why: 'totals disabled via ODDS_MARKETS' };
  if (process.env.FORCE) return { yes: true, why: 'FORCE set' };
  // Totals cost a second credit on every call they ride. Under 5-minute h2h
  // capture that would double the card's bill for no benefit to DUR-001, whose
  // close is derived from the same start hierarchy and needs density, not every
  // five minutes. Capped at one totals call per TOTALS_MIN_INTERVAL_MIN, which
  // is the density DUR-001 already had — never less.
  if (now.getUTCMinutes() % TOTALS_MIN_INTERVAL_MIN >= WAKE_INTERVAL_MIN) {
    return { yes: false, why: `off the ${TOTALS_MIN_INTERVAL_MIN}-minute totals beat ` +
                              `(h2h-only call, 1 credit)` };
  }
  const t = now.getTime();
  const near = (candidateFights || []).some(f => {
    if (!f.start_at) return false;
    const s = new Date(f.start_at).getTime();
    return s > t - 3600000 && s < t + TOTALS_HOURLY_WINDOW_H * 3600000;
  });
  if (near) return { yes: true, why: `a fight starts within ${TOTALS_HOURLY_WINDOW_H}h` };
  if (now.getUTCHours() === BASELINE_HOUR_UTC) return { yes: true, why: 'daily baseline hour' };
  const today = now.toISOString().slice(0, 10);
  const tomorrow = new Date(t + 86400000).toISOString().slice(0, 10);
  const cardWindow = (candidateFights || []).some(f => f.event_date === today || f.event_date === tomorrow);
  if (cardWindow && now.getUTCHours() % 2 === 0) return { yes: true, why: 'even hour in the card window' };
  return { yes: false, why: cardWindow ? 'odd hour in the card window' : 'no card in window' };
}

// One prop_odds row per (book, line) for a matched Odds API event.
function buildTotalsRows(e, fight, bookId, captured_at) {
  const rows = [];
  const commence = e.commence_time ? new Date(e.commence_time).toISOString() : null;
  const is_live = !!(commence && captured_at >= commence);
  for (const bm of e.bookmakers || []) {
    const bid = bookId.get((bm.title || '').trim().toLowerCase());
    if (!bid) continue;
    for (const m of bm.markets || []) {
      if (m.key !== 'totals' || !Array.isArray(m.outcomes)) continue;
      // Group Over/Under by line (books can post alternates; keep each pair).
      const byLine = new Map();
      for (const o of m.outcomes) {
        if (o.point == null || o.price == null) continue;
        const k = String(o.point);
        if (!byLine.has(k)) byLine.set(k, { point: Number(o.point) });
        const slot = byLine.get(k);
        const nm = String(o.name || '').toLowerCase();
        if (nm === 'over') slot.over = Math.round(o.price);
        else if (nm === 'under') slot.under = Math.round(o.price);
      }
      for (const slot of byLine.values()) {
        if (slot.over == null || slot.under == null || !(slot.point > 0)) continue;
        rows.push({
          fight_id: fight.id,
          event_id: fight.event_id,
          event_date: fight.event_date,
          market_type: 'total_rounds',
          fighter_id: null,
          line: slot.point,
          over_odds: slot.over,
          under_odds: slot.under,
          book_id: bid,
          source: 'odds_api',
          source_event_id: e.id || null,
          captured_at,
          source_commence_at: commence,
          is_live,
          raw: { bookmaker_key: bm.key || null, bookmaker_last_update: bm.last_update || null,
                 market_last_update: m.last_update || null, home_team: e.home_team, away_team: e.away_team },
        });
      }
    }
  }
  return rows;
}

// -----------------------------------------------------------------------------
// 3e. Moneyline rows (CLV-001) — one row per (fight, fighter, book)
// -----------------------------------------------------------------------------
// Pure: no database, no clock of its own, no network. build/test-fetch-odds.js
// exercises it against a fixture, which is how the capture path gets verified
// before the migration that stores its output is applied anywhere.
//
// The h2h path used to throw away everything the totals path keeps. Same loop,
// same payload, same provider metadata — and the moneyline rows recorded a price
// and a timestamp and nothing else. That asymmetry is the whole reason CLV-001's
// capture requirements read as unmet: the mechanism was already running in the
// next table over. These fields are named exactly as prop_odds names them.
//
// Columns added by research/clv/proposed_2026-09-16_fight_odds_capture.sql. Until
// that is applied, CAPTURE_COLUMNS are stripped before the insert — see
// detectCaptureColumns(). The capture degrades, it never fails and it never
// half-writes.

const CAPTURE_COLUMNS = [
  'source_event_id', 'feed_version', 'source_commence_at', 'bout_started_at',
  'proxy_cutoff_at', 'is_live', 'provider_last_update', 'retrieved_at',
  'opponent_fighter_id', 'market_status', 'raw',
];

function buildMoneylineRows(e, fight, bookId, captured_at, retrieved_at) {
  const rows = [];
  const commence = e.commence_time ? new Date(e.commence_time).toISOString() : null;

  // Liveness is a FACT about this fight, so it is keyed only to a confirmed
  // bell. null is a third state meaning "we do not know when this fight
  // started", which is the truth on every card until bells are captured, and it
  // is never collapsed to false — false asserts the quote was pre-start.
  const bout_started_at = boutStartedAt(fight);
  const is_live = bout_started_at ? captured_at >= bout_started_at : null;

  // The frozen operational cutoff, stored separately because it is a rule and
  // not an observation. CLV scoring excludes quotes at or after it directly;
  // nothing infers a start from it.
  const proxy_cutoff_at = proxyCutoffAt(
    fight, fight.prev_completed_at, fight.bout_order === 1 ? commence : null);

  for (const bm of e.bookmakers || []) {
    const h2h = (bm.markets || []).find(m => m.key === 'h2h');
    if (!h2h || !Array.isArray(h2h.outcomes)) continue;
    const bid = bookId.get((bm.title || '').trim().toLowerCase());
    if (!bid) continue;

    // Map each outcome to our canonical A/B by NAME, not by the provider's
    // home/away order — see cornerFor. Two outcomes on one corner means the
    // names cannot be told apart, and fight_odds is append-only: skip the book.
    const sides = h2h.outcomes.map(o => o.price == null ? null
      : cornerFor(o.name, fight.fighter_a_name, fight.fighter_b_name));
    const named = sides.filter(Boolean);
    if (new Set(named).size !== named.length) continue;
    h2h.outcomes.forEach((o, i) => {
      const side = sides[i];
      if (!side) return; // draw / unexpected label
      const fighter_id = side === 'A' ? fight.fighter_a_id : fight.fighter_b_id;
      const opponent_fighter_id = side === 'A' ? fight.fighter_b_id : fight.fighter_a_id;
      rows.push({
        fight_id: fight.id,
        fighter_id,
        book_id: bid,
        side,
        american_odds: Math.round(o.price),
        implied_prob: Number(americanToImplied(o.price).toFixed(6)),
        captured_at,
        source_url: SOURCE_TAG,
        // Explicit on EVERY row. PostgREST bulk inserts union the keys of all
        // rows and send NULL for any a row lacks, which overrides the column
        // default and trips NOT NULL — this is what killed every scheduled run
        // from 2026-07-31 to 2026-09-15 (rows flipped to true later in main).
        is_opener: false,

        // ---- CLV-001 §4 capture requirements, none of them backfillable ----
        source_event_id: e.id || null,              // item 9  — provider market id
        feed_version: FEED_VERSION,                 // item 6  — feed + shape
        source_commence_at: commence,               // item 7  — the CARD's schedule
        bout_started_at,                            // item 7  — a CONFIRMED bell only
        proxy_cutoff_at,                            //         — the frozen v1.0.8 cutoff
        is_live,                                    //         — in-play, never a close
        provider_last_update: bm.last_update        // item 11 — when the BOOK moved
          ? new Date(bm.last_update).toISOString() : null,
        retrieved_at,                               // item 11 — when WE looked
        opponent_fighter_id,                        // item 10 — what the price referred to
        market_status: marketStatusOf(bm, h2h),     // item 8  — open/suspended/taken down
        raw: {                                      // item 12 — link back to the source
          bookmaker_key: bm.key || null,
          bookmaker_last_update: bm.last_update || null,
          market_last_update: h2h.last_update || null,
          home_team: e.home_team,
          away_team: e.away_team,
          outcome_name: o.name,
        },
      });
    });
  }
  return rows;
}

// The Odds API does not report suspension directly: a book that has pulled a
// market simply stops appearing in the payload. So the only honest values here
// are 'open' (it quoted) and null (it said nothing) — 'suspended' and
// 'taken_down' are in the constraint's vocabulary for a provider that does
// report them, and are never guessed from an absence. Inferring 'taken_down'
// from a missing bookmaker would turn "we did not see it" into "it was pulled",
// which is exactly the kind of manufactured fact R-13 is about.
function marketStatusOf(bm, market) {
  if (!market || !Array.isArray(market.outcomes) || market.outcomes.length === 0) return null;
  return 'open';
}

// Strip the CLV-001 capture keys when the migration has not been applied, so an
// un-migrated database keeps capturing exactly what it captured before. Returns
// a NEW array; the originals are left intact for the dry-run printout, which
// should always show what we would ideally store.
function stripUnsupported(rows, supported) {
  const drop = CAPTURE_COLUMNS.filter(c => !supported.has(c));
  if (!drop.length) return rows;
  return rows.map(r => {
    const out = { ...r };
    for (const c of drop) delete out[c];
    return out;
  });
}

// One probe, before any write: which of the capture columns does fight_odds
// actually have? PostgREST rejects a select naming an unknown column, so ask for
// them one at a time and believe the answer.
async function detectCaptureColumns() {
  const supported = new Set();
  for (const col of CAPTURE_COLUMNS) {
    const { error } = await sb.from('fight_odds').select(col).limit(1);
    if (!error) supported.add(col);
  }
  if (supported.size === CAPTURE_COLUMNS.length) {
    console.log('[capture] all CLV-001 capture columns present');
  } else {
    const missing = CAPTURE_COLUMNS.filter(c => !supported.has(c));
    console.warn(`[capture] fight_odds is missing ${missing.length} capture column(s): ` +
      `${missing.join(', ')} — apply research/clv/proposed_2026-09-16_fight_odds_capture.sql. ` +
      `Capturing the legacy columns only; every quote taken meanwhile is ` +
      `permanently unscorable under CLV-001 and cannot be backfilled.`);
  }
  return supported;
}

async function writePropOdds(rows) {
  if (!rows.length) return 0;
  const CHUNK = 500;
  for (let i = 0; i < rows.length; i += CHUNK) {
    const { error } = await sb.from('prop_odds').insert(rows.slice(i, i + CHUNK));
    if (error) throw new Error(`prop_odds insert: ${error.message}`);
  }
  return rows.length;
}

// -----------------------------------------------------------------------------
// 4. Main: fetch, match, build per-book snapshot rows, insert
// -----------------------------------------------------------------------------

async function main() {
  try {
    requireCredentials();

    // Candidate fights FIRST, and free — they come from Supabase, not the Odds
    // API. The cadence gate needs their start times to know whether a bell is
    // near, and wantTotals() needs them to decide on the extra totals credit.
    const candidateFights = await loadCandidateFights();
    if (!(await shouldSpendCredit(candidateFights))) return;
    const totals = wantTotals(candidateFights);
    console.log(`[totals] ${totals.yes ? 'requesting' : 'skipping'} fight totals — ${totals.why}`);
    const oddsEvents = await fetchOddsFromApi(totals.yes ? 'h2h,totals' : 'h2h');

    const fightIndex = buildFightIndex(candidateFights);
    const bookId = await resolveBooks(oddsEvents);

    // retrieved_at is when the payload came back; captured_at stays the row's
    // canonical instant. They are the same value on a normal run and diverge
    // only if the write is delayed — which is exactly the case §4 item 11 wants
    // legible rather than hidden.
    const retrieved_at = new Date().toISOString();
    const captured_at = retrieved_at;
    const rows = [];
    const unmatched = [];
    const commenceByFight = new Map(); // fight_id -> provider commence_time (ISO)
    const totalsRows = [];             // prop_odds rows (DUR-001)
    let matchedFights = 0;

    for (const e of oddsEvents) {
      if (!e.home_team || !e.away_team) continue;

      const fight = lookupFight(fightIndex, e.home_team, e.away_team);
      if (!fight) {
        unmatched.push(`${e.home_team} vs ${e.away_team} (${(e.commence_time || '').slice(0, 10)})`);
        continue;
      }
      if (process.env.DEBUG) {
        console.log(`[match] API "${e.home_team} vs ${e.away_team}" -> fight ${fight.id} (${fight.fighter_a_name} vs ${fight.fighter_b_name})`);
      }

      const mlRows = buildMoneylineRows(e, fight, bookId, captured_at, retrieved_at);
      rows.push(...mlRows);
      // A bout priced on one corner only is a name the matcher could not place
      // (2026-10-19: "Alex Volkanovski", two weeks, nobody told). Say so here;
      // build/check-pipeline-health.js turns the same fact into an issue.
      const mlSides = new Set(mlRows.map(r => r.side));
      if (mlSides.size === 1) {
        console.warn(`[corner] fight ${fight.id} (${fight.fighter_a_name} vs ${fight.fighter_b_name}): ` +
          `priced corner ${[...mlSides][0]} only — feed names "${e.home_team}" / "${e.away_team}"`);
      }
      const wrote = mlRows.length;
      // Fight totals (DUR-001) — independent of whether h2h matched a price.
      if (totals.yes) totalsRows.push(...buildTotalsRows(e, fight, bookId, captured_at));

      if (wrote > 0) matchedFights++;
      if (wrote > 0 || totals.yes) {
        // Proof that this capture is actually near the bell. The Odds API gives
        // us commence_time, which ufcstats does not — so this is the only place
        // we can see how stale our "closing" price would be if the feed stopped
        // here. Anything over ~120 min on a card day means the hourly cadence
        // isn't landing and CLV is being settled against a stale line.
        if (e.commence_time) {
          commenceByFight.set(fight.id, new Date(e.commence_time).toISOString());
          const mins = Math.round((new Date(e.commence_time) - new Date(captured_at)) / 60000);
          if (mins >= -60 && mins <= 24 * 60) {
            console.log(`[start] fight ${fight.id} (${e.home_team} vs ${e.away_team}) — captured ${mins} min before commence_time`);
          }
        }
      }
    }

    if (unmatched.length) {
      console.warn(`[match] ${unmatched.length} Odds API event(s) had no fight in our DB (non-UFC promotions or name drift):`);
      for (const u of unmatched) console.warn('  - ' + u);
    }

    if (DRY_RUN) {
      console.log(`[dry-run] would record provider commence for ${commenceByFight.size} fight(s), ` +
        `append ${totalsRows.length} totals quote(s) to prop_odds, and promote moneyline closers ` +
        `for any fight past its start.`);
      for (const r of totalsRows.slice(0, 8)) {
        console.log(`  totals fight ${r.fight_id} book ${r.book_id} line ${r.line} ` +
          `O ${r.over_odds > 0 ? '+' : ''}${r.over_odds} / U ${r.under_odds > 0 ? '+' : ''}${r.under_odds}` +
          ` commence ${r.source_commence_at} live=${r.is_live}`);
      }
    } else {
      await recordStartEstimates(commenceByFight);
      // Uses the start times already on file, so this still closes out last
      // night's card on a run where nothing new matched.
      await promoteClosers(candidateFights);
      // Totals are appended before the moneyline path's zero-match guard so a
      // totals-only slate (books post totals late; h2h drift) is never lost.
      const nTotals = await writePropOdds(totalsRows);
      if (nTotals) console.log(`[totals] appended ${nTotals} totals quote(s) to prop_odds at ${captured_at}`);
    }

    if (rows.length === 0) {
      // Zero matches is legitimate in the off-week lull before books post the
      // next card — but during fight week odds always exist, so matching
      // nothing with a card imminent means the matcher or the API feed is
      // broken. Fail loudly instead of silently skipping snapshot windows
      // (openers are first-capture; quiet gaps corrupt them).
      const today = new Date().toISOString().slice(0, 10);
      const soon = new Date(Date.now() + 3 * 86400000).toISOString().slice(0, 10);
      const { data: imminent, error: imErr } = await sb
        .from('events')
        .select('name, event_date')
        .gte('event_date', today)
        .lte('event_date', soon);
      if (imErr) throw new Error(`imminent events check: ${imErr.message}`);
      if (imminent && imminent.length) {
        throw new Error(`matched 0 fights while ${imminent.length} card(s) are within 3 days ` +
          `(${imminent.map(e => e.name).join(', ')}) — matching is broken`);
      }
      console.log('[done] matched 0 fights — nothing to insert (no imminent card, likely off-week)');
      return;
    }

    // ---- consensus rows: median implied prob per (fight, side) across books ----
    let consensusBookId = bookId.get(CONSENSUS_BOOK_NAME.toLowerCase());
    if (!consensusBookId) {
      const { data: cb, error: cbErr } = await sb
        .from('odds_books')
        .upsert([{ name: CONSENSUS_BOOK_NAME, short_code: 'cflc' }],
                { onConflict: 'name', ignoreDuplicates: false })
        .select('id')
        .single();
      if (cbErr) throw new Error(`consensus book upsert: ${cbErr.message}`);
      consensusBookId = cb.id;
    }
    const bySide = new Map(); // fight_id|fighter_id -> { template row, probs[] }
    for (const r of rows) {
      const k = `${r.fight_id}|${r.fighter_id}`;
      if (!bySide.has(k)) bySide.set(k, { r, probs: [] });
      bySide.get(k).probs.push(r.implied_prob);
    }
    for (const { r, probs } of bySide.values()) {
      probs.sort((x, y) => x - y);
      const mid = Math.floor(probs.length / 2);
      const med = probs.length % 2 ? probs[mid] : (probs[mid - 1] + probs[mid]) / 2;
      const american = impliedToAmerican(med);
      if (american == null) continue;
      rows.push({
        fight_id: r.fight_id,
        fighter_id: r.fighter_id,
        book_id: consensusBookId,
        side: r.side,
        american_odds: american,
        implied_prob: Number(med.toFixed(6)),
        captured_at,
        source_url: SOURCE_TAG,
        is_opener: false,
      });
    }

    // ---- opener flagging: first captured price per (fight, side, book) ----
    // A row is the opener if that (fight, fighter, book) combo has never had an
    // opener row before. This is what gives every future pick a locked opening
    // price — the models' ROI accounting depends on it (see model/v6 in the
    // scrapper repo). BFO-era history already carries is_opener on book 6.
    const fightIds = [...new Set(rows.map(r => r.fight_id))];
    const priorOpeners = [];
    for (let from = 0; ; from += 1000) {
      const { data: page, error: poErr } = await sb
        .from('fight_odds')
        .select('fight_id, fighter_id, book_id')
        .in('fight_id', fightIds)
        .eq('is_opener', true)
        .range(from, from + 999);
      if (poErr) throw new Error(`prior openers fetch: ${poErr.message}`);
      priorOpeners.push(...(page || []));
      if (!page || page.length < 1000) break;
    }
    const hasOpener = new Set(priorOpeners.map(o => `${o.fight_id}|${o.fighter_id}|${o.book_id}`));
    let openersMarked = 0;
    for (const r of rows) {
      const k = `${r.fight_id}|${r.fighter_id}|${r.book_id}`;
      if (!hasOpener.has(k)) {
        r.is_opener = true;
        hasOpener.add(k); // one opener per combo per run
        openersMarked++;
      }
    }
    if (openersMarked) console.log(`[openers] marking ${openersMarked} first-capture row(s) as openers`);

    if (DRY_RUN) {
      console.log(`[dry-run] would insert ${rows.length} row(s) across ${matchedFights} fight(s). Sample:`);
      for (const r of rows.slice(0, 12)) {
        console.log(`  fight ${r.fight_id} side ${r.side} book ${r.book_id} ${r.american_odds > 0 ? '+' : ''}${r.american_odds} (p=${r.implied_prob})`);
      }
      return;
    }

    // Snapshot insert (append-only, like the BFO cron). Chunk to stay safe.
    // Capture columns are stripped if the migration has not been applied, so an
    // un-migrated database keeps working exactly as before rather than failing
    // every run on an unknown column.
    const supported = await detectCaptureColumns();
    const toInsert = stripUnsupported(rows, supported);
    const CHUNK = 500;
    for (let i = 0; i < toInsert.length; i += CHUNK) {
      const { error: insErr } = await sb.from('fight_odds').insert(toInsert.slice(i, i + CHUNK));
      if (insErr) throw new Error(`fight_odds insert: ${insErr.message}`);
    }

    // What this run actually cost: one credit per market requested.
    await recordCreditUsage(lastQuota.used, lastQuota.remaining,
                            totals.yes ? 2 : 1);

    const scorable = supported.size === CAPTURE_COLUMNS.length;
    console.log(`[done] inserted ${toInsert.length} snapshot row(s) across ${matchedFights} fight(s) at ${captured_at}` +
      (scorable ? ' — CLV-001 capture complete' : ' — CLV-001 capture INCOMPLETE, these quotes can never be scored'));
  } catch (err) {
    console.error('[fetch-odds] failed:', err.message);
    process.exit(1);
  }
}

// Run when invoked, export when required. build/test-fetch-odds.js requires this
// file to check the pure row builders against a fixture — with no API key, no
// Supabase key and no network — which is how the capture path is verified before
// the migration that stores its output is applied to anything.
if (require.main === module) main();

module.exports = {
  buildMoneylineRows, buildTotalsRows, marketStatusOf, stripUnsupported,
  nearBellWindow, shouldCaptureNow, dueSinceLastCapture,
  currentBout, boutStartedAt, proxyCutoffAt,
  planLiveCadence, minutesRemainingInCard, wantTotals, resolveCurrentCard,
  spentThisMonth, remainingCredits,
  CAPTURE_COLUMNS, FEED_VERSION, NEAR_BELL_WINDOW_H, NEAR_BELL_INTERVAL_MIN,
  EVENT_FLOW_MAX_H, MONTHLY_CREDIT_CAP, CREDIT_RESERVE, CREDIT_HARD_FLOOR,
  FREE_TIER_CREDIT_CAP, APPROVED_CREDIT_RESERVE,
  resolveMonthlyCap, resolveReserve, clampToFreeAllowance,
  LIVE_CADENCE_LADDER, WAKE_INTERVAL_MIN, TOTALS_MIN_INTERVAL_MIN,
  normalizeName, firstLast, squash, lastName, americanToImplied, buildFightIndex, lookupFight, feedAlias, cornerFor,
};
