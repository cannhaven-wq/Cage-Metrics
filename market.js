/* ==========================================================================
   market.js — the single source of truth for everything CFL says about the
   betting market.

   Card Lab (index.html), Fight Lab (fight.html) and Market Lab (market.html)
   all read the market through this file. They must, because the honesty rules
   below are rules about wording and provenance, not about arithmetic, and a
   page that formats its own market numbers can quietly drop one:

     1. A price is never shown without its book count and its age. "56%" is a
        claim; "56%, 6 books, 4 min ago" is an observation.
     2. Movement is measured against the FIRST BROAD CFL CAPTURE — the instant
        CFL first held two-sided prices from three distinct sportsbooks — and
        only over the books quoting at BOTH ends. Never the opening line: CFL
        has never seen a sportsbook opener. This replaced an earlier baseline
        that used CFL's single earliest capture and disclosed the book count
        beside it. Disclosure was not enough. Measured on the live table
        2026-09-21, 22 of 79 fights had exactly ONE book at that instant, and
        against the matched cohort the old baseline overstated a move by up to
        12.7 points — including three fights where a market that had not moved
        at all was reported as moving 3+ points. A caveat a reader may not act
        on is worse than a number we decline to print. See D-012 and
        `market_movement_views.sql`.
     3. EVERY horizon obeys rule 2, not just the baseline. The 24-hour lookback
        and the research forecast-lock comparison are computed over their own
        matched cohorts in SQL (`v_fight_market_horizons`, T-046) and read
        straight from it. Nothing here subtracts one median from another — that
        is how two cohorts get mixed without anyone noticing.
     4. Best price means the best price in the data. `bestSide()` orders by the
        American number and by nothing else — not by affiliate economics, not
        by a house list. If that ever changes, it changes here, in the open,
        and every surface changes with it.
     5. Nothing in this file scores, ranks or recommends a fight. It reports
        what books are posting and how that has changed. There is no CFL
        number, no edge, no confidence and no pick anywhere in it.

   Depends on: _shared.js (window.cflSupabase, cfl.escapeHtml).
   ========================================================================== */
(function () {
  'use strict';

  const M = {};

  // ---------------------------------------------------------------- odds math

  // Vig-free probability -> the American number that probability corresponds
  // to. This is a FAIR price (the market's number with the book's cut taken
  // out), never a price anyone can actually bet, and every surface that shows
  // it must label it "fair".
  M.americanFromProb = function (p) {
    if (p == null || !isFinite(p) || p <= 0 || p >= 1) return null;
    return p >= 0.5 ? -Math.round((p / (1 - p)) * 100)
                    :  Math.round(((1 - p) / p) * 100);
  };

  M.probFromAmerican = function (am) {
    am = +am;
    if (!isFinite(am) || am === 0) return null;
    return am > 0 ? 100 / (am + 100) : (-am) / ((-am) + 100);
  };

  // +150 / -175, always signed, never bare.
  M.fmtAmerican = function (am) {
    if (am == null || !isFinite(+am)) return '—';
    am = Math.round(+am);
    return (am > 0 ? '+' : '') + am;
  };

  // What $100 returns at this price, profit only.
  M.profitOn100 = function (am) {
    am = +am;
    if (!isFinite(am) || am === 0) return null;
    return am > 0 ? am : 10000 / (-am);
  };

  M.fmtPct = function (p, dp) {
    if (p == null || !isFinite(p)) return '—';
    return (p * 100).toFixed(dp == null ? 1 : dp) + '%';
  };

  // ------------------------------------------------------------- freshness

  // How old a quote is, and whether that counts as stale. The capture job runs
  // every few minutes on a fight day and roughly daily otherwise, so the bar
  // moves with the phase. The threshold only decides the word "stale" — the
  // age itself is always shown either way.
  const STALE_FIGHT_DAY_MIN = 180;    //  3 h
  const STALE_OTHERWISE_MIN = 2160;   // 36 h

  M.freshness = function (updatedAt, isFightDay) {
    if (!updatedAt) return null;
    const t = new Date(updatedAt).getTime();
    if (!isFinite(t)) return null;
    const ageMin = Math.max(0, Math.round((Date.now() - t) / 60000));
    const limit = isFightDay ? STALE_FIGHT_DAY_MIN : STALE_OTHERWISE_MIN;
    return { ageMin, stale: ageMin > limit, when: M.fmtAgo(ageMin), at: t };
  };

  M.fmtAgo = function (ageMin) {
    if (ageMin == null || !isFinite(ageMin)) return '';
    if (ageMin < 1)    return 'just now';
    if (ageMin < 60)   return ageMin + ' min ago';
    const h = Math.round(ageMin / 60);
    if (h < 48)        return h + (h === 1 ? ' hour ago' : ' hours ago');
    return Math.round(h / 24) + ' days ago';
  };

  // Short UTC stamp for the provenance line: "Sep 18, 01:55 UTC".
  M.fmtStampUtc = function (ts) {
    if (!ts) return '';
    const d = new Date(ts);
    if (isNaN(d.getTime())) return '';
    const mon = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'][d.getUTCMonth()];
    const pad = n => String(n).padStart(2, '0');
    return `${mon} ${d.getUTCDate()}, ${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())} UTC`;
  };

  // ------------------------------------------------------- reading a row

  // One row of v_fight_market_movement, read for one corner. Everything a
  // surface needs about that side of the fight, with the caveats attached.
  //
  //   side: 'a' | 'b'
  //
  // Returns null when the fight has no two-sided sportsbook quote at all —
  // which is a real state on a freshly booked fight and is rendered as
  // "no sportsbook line captured yet", never as a zero.
  M.readSide = function (row, side, opts) {
    if (!row) return null;
    const isA = side === 'a' || side === 'A';
    const now  = num(isA ? row.market_p_a     : row.market_p_b);
    if (now == null) return null;
    const h24  = num(isA ? row.market_p_a_24h : row.market_p_b_24h);
    const bestAm  = isA ? row.best_american_a : row.best_american_b;
    const bestBook = isA ? row.best_book_a    : row.best_book_b;
    const fresh = M.freshness(row.last_updated, opts && opts.isFightDay);

    // Movement. The view has already refused it below three matched books, so
    // baseline_p_a and movement_pts_a arrive NULL in that case and everything
    // downstream reads as "not enough comparable books yet". The status is
    // carried through so a surface can say WHICH refusal it is.
    const status   = row.movement_status || 'no_broad_capture';
    const matched  = row.matched_book_count == null ? null : +row.matched_book_count;
    const usable   = status === 'ok' && matched != null && matched >= M.MIN_MATCHED_BOOKS;
    const baseline = usable ? num(isA ? row.baseline_p_a : row.baseline_p_b) : null;
    const movePtsA = usable ? num(row.movement_pts_a) : null;

    return {
      prob: now,
      fairAmerican: M.americanFromProb(now),
      bookCount: row.book_count == null ? null : +row.book_count,
      lastUpdated: row.last_updated,
      fresh,

      // the matched-cohort baseline
      movementStatus: usable ? 'ok' : status,
      baselineProb: baseline,
      baselineAt: row.baseline_at || null,
      baselineBooks: row.baseline_book_count == null ? null : +row.baseline_book_count,
      matchedBooks: matched,
      // The same matched books' median now, so a surface can print "from X%
      // to Y%" without mixing the matched cohort with the all-books median.
      matchedNowProb: (function () {
        const p = usable ? num(row.matched_current_p_a) : null;
        return p == null ? null : (isA ? p : 1 - p);
      })(),
      // signed for THIS corner: side B moves the opposite way to side A
      moveSinceBaseline: movePtsA == null ? null : (isA ? movePtsA : -movePtsA),

      prob24h: h24,
      // T-046: the 24 h move comes from SQL, over its OWN matched cohort. It is
      // NOT `now - h24`: subtracting a matched-cohort median from an all-books
      // median mixes two cohorts, which is the exact defect D-012 removed from
      // the baseline and T-046 removed from here.
      matchedBooks24h: row.book_count_24h == null ? null : +row.book_count_24h,
      movementStatus24h: row.movement_status_24h || 'insufficient_matched_books',
      move24h: (function () {
        const st = row.movement_status_24h;
        const pts = num(row.movement_pts_a_24h);
        if (st !== 'ok' || pts == null) return null;
        return isA ? pts : -pts;
      })(),

      bestAmerican: bestAm == null ? null : +bestAm,
      bestBook: bestBook || null,
      worstAmerican: num(isA ? row.worst_american_a : row.worst_american_b),

      spreadPts: num(row.book_spread_pts),
      captureCount: row.capture_count == null ? null : +row.capture_count,
    };
  };

  // Mirrored in market_movement_views.sql (MIN_BOOKS) and market-movement.js.
  // Change all three together; tests/market-movement.test.js pins it.
  M.MIN_MATCHED_BOOKS = 3;

  function num(v) {
    if (v == null) return null;
    const n = +v;
    return isFinite(n) ? n : null;
  }

  // ------------------------------------------------------------- wording

  // A move, in the only words this product uses for one. Direction is stated
  // relative to the fighter, never as good or bad news for a bettor.
  //   +3.4 -> "Drifted 3.4 pts toward <name>"   (the price on that side shortened)
  //   -3.4 -> "Drifted 3.4 pts away from <name>"
  M.MOVE_NOTABLE_PTS = 2.0;   // below this we call it flat and say so

  M.moveWords = function (pts, name) {
    if (pts == null) return { text: 'not enough sportsbooks yet', dir: 'none', notable: false };
    const abs = Math.abs(pts);
    if (abs < 0.5) return { text: 'unchanged', dir: 'flat', notable: false };
    const who = name ? ' ' + name : '';
    const dir = pts > 0 ? 'toward' : 'away';
    return {
      text: abs.toFixed(1) + ' points ' + (pts > 0 ? 'toward' + who : 'away from' + who),
      dir,
      notable: abs >= M.MOVE_NOTABLE_PTS,
    };
  };

  // Signed points, for a compact cell: "+3.4" / "−3.4" / "0.0".
  M.fmtMove = function (pts) {
    if (pts == null) return '—';
    if (Math.abs(pts) < 0.05) return '0.0';
    return (pts > 0 ? '+' : '−') + Math.abs(pts).toFixed(1);
  };

  // How far apart the books are, in plain words. These bands describe the
  // spread; they are not a score and they do not rank the fight.
  M.SPREAD_WIDE_PTS = 4.0;

  M.spreadWords = function (pts, bookCount) {
    if (pts == null || bookCount == null || bookCount < 2) {
      return { text: 'only one sportsbook', wide: false };
    }
    if (pts >= M.SPREAD_WIDE_PTS) return { text: pts.toFixed(1) + ' points apart', wide: true };
    if (pts >= 1.5)               return { text: pts.toFixed(1) + ' points apart', wide: false };
    return { text: 'sportsbooks agree', wide: false };
  };

  // The provenance sentence that must accompany any movement number, and the
  // reason when there is no movement number. Kept here so no page can print
  // the figure without the working, or print a dash without an explanation.
  M.baselineCaveat = function (sideRead) {
    if (!sideRead) return '';
    if (sideRead.movementStatus !== 'ok') {
      const cur = sideRead.bookCount;
      return sideRead.movementStatus === 'no_broad_capture'
        ? 'We start tracking changes once ' + M.MIN_MATCHED_BOOKS +
          ' sportsbooks have odds on a fight' +
          (cur ? ' (' + cur + ' so far)' : '') + '.'
        : 'We only compare the same sportsbooks then and now, and fewer than ' +
          M.MIN_MATCHED_BOOKS + ' match up so far.';
    }
    const m = sideRead.matchedBooks;
    const cur = sideRead.bookCount;
    const when = M.fmtStampUtc(sideRead.baselineAt);
    const extra = (cur != null && m != null && cur > m)
      ? ' The other ' + (cur - m) + ' joined later, so we leave them out of the comparison.'
      : '';
    return 'Compares the same ' + m + ' sportsbook' + (m === 1 ? '' : 's') +
           ' now and on ' + when + ', when ' +
           M.MIN_MATCHED_BOOKS + '+ sportsbooks first had odds on this fight.' +
           extra + ' That is when we started tracking, not the first price ' +
           'ever posted.';
  };

  // ------------------------------------------------------------- loading

  // Movement + best price + spread, one row per fight, for a whole card.
  // Returns {} rather than throwing: a market panel that cannot load is a
  // missing panel, never a broken page.
  // A read of v_fight_market_movement can hit the browser roles' 8 s statement
  // timeout when several pages load at once (T-092: about 5.6 s for one card
  // with nothing else running). One retry after a short pause clears a spike.
  // If both attempts fail the caller is TOLD, so a page says the prices did not
  // load instead of "no price captured" — a dash always carries its true reason.
  M.MOVEMENT_RETRY_MS = 1200;
  async function readWithRetry(build) {
    let last = null;
    for (let attempt = 0; attempt < 2; attempt++) {
      if (attempt) await new Promise(r => setTimeout(r, M.MOVEMENT_RETRY_MS));
      try {
        const { data, error } = await build();
        if (!error) return { data: data || [], failed: false };
        last = error.message;
      } catch (e) { last = e.message; }
    }
    console.warn('[market] prices unavailable:', last);
    return { data: [], failed: true };
  }

  // The returned map carries a non-enumerable `loadFailed`, so code that walks
  // its keys still sees fight ids only.
  M.loadCardMovement = async function (eventId) {
    const sb = window.cflSupabase;
    const out = {};
    if (!sb || eventId == null) return out;
    const res = await readWithRetry(() => sb
      .from('v_fight_market_movement')
      .select('*')
      .eq('event_id', eventId));
    await useCurrentBest(res.data);
    res.data.forEach(r => { out[r.fight_id] = r; });
    Object.defineProperty(out, 'loadFailed', { value: res.failed, enumerable: false });
    return out;
  };

  // The same row for a list of fights on any cards, for the price strip.
  // Pass only fights that have a price: each one costs the database work.
  M.loadMovementFor = async function (ids) {
    const sb = window.cflSupabase;
    if (!sb || !ids || !ids.length) return [];
    const res = await readWithRetry(() => sb.from('v_fight_market_movement').select('*').in('fight_id', ids));
    if (res.failed) throw new Error('prices did not load');
    await useCurrentBest(res.data);
    return res.data;
  };

  // opts.onFailed is called when the row could not be read at all, as distinct
  // from a fight that simply has no price yet (both return null).
  M.loadFightMovement = async function (fightId, opts) {
    const sb = window.cflSupabase;
    if (!sb || fightId == null) return null;
    const res = await readWithRetry(() => sb
      .from('v_fight_market_movement')
      .select('*')
      .eq('fight_id', fightId)
      .limit(1));
    if (res.failed && opts && typeof opts.onFailed === 'function') opts.onFailed();
    await useCurrentBest(res.data);
    return res.data[0] || null;
  };

  // Latest quote from each sportsbook. `by` is 'event_id' or 'fight_id'; a
  // fight_id may be one id or a list. Rows come back sorted best-price-first on
  // side A; callers that want side B order re-sort.
  //
  // The view is ALWAYS filtered by fight, never by event. Postgres can apply a
  // fight filter before it picks each book's latest quote; an event filter only
  // applies after it has read every quote for every fight ever stored (about
  // 0.6 s alone, and past the browser's 8 s limit when several pages ask at
  // once). By fight it takes milliseconds. So an event is turned into its
  // fight ids first.
  //
  // Retried once like the movement read. The returned array carries a
  // non-enumerable `loadFailed`, so a page can say "didn't load" rather than
  // "no prices".
  M.loadByBook = async function (by, id) {
    const sb = window.cflSupabase;
    const done = (rows, failed) => {
      const out = markCurrent(rows).slice().sort((x, y) => (+y.american_odds_a) - (+x.american_odds_a));
      Object.defineProperty(out, 'loadFailed', { value: failed, enumerable: false });
      return out;
    };
    if (!sb || id == null) return done([], false);
    let ids = Array.isArray(id) ? id : [id];
    if (by === 'event_id') {
      const fights = await readWithRetry(() => sb.from('fights').select('id').in('event_id', ids));
      if (fights.failed) return done([], true);
      ids = fights.data.map(f => f.id);
    }
    if (!ids.length) return done([], false);
    const res = await readWithRetry(() => sb
      .from('v_fight_odds_latest_by_book')
      .select('*')
      .in('fight_id', ids));
    return done(res.data, res.failed);
  };

  // A sportsbook's name, linked to its front page when it is licensed in US
  // states. Plain links that pay us nothing, unless
  // paid-links.js has one switched on (none is; disclaimer.html says so). Offshore
  // books keep their name and price and get no link.
  const BOOK_URLS = {
    draftkings: 'https://sportsbook.draftkings.com/',
    fanduel: 'https://sportsbook.fanduel.com/',
    betmgm: 'https://sports.betmgm.com/',
    betrivers: 'https://www.betrivers.com/'
  };
  M.bookHtml = function (name) {
    const n = String(name || 'a sportsbook');
    const safe = n.replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
    const key = n.toLowerCase().replace(/[^a-z]/g, '');
    const url = Object.prototype.hasOwnProperty.call(BOOK_URLS, key) ? BOOK_URLS[key] : null;
    const other = window.cflPaidLinks && window.cflPaidLinks.html(key, safe);
    if (other) return other;
    return url ? '<a class="book-link" href="' + url + '" target="_blank" rel="noopener noreferrer nofollow">' + safe + '</a>' : safe;
  };

  // The one rule for "too old to be the best price": last checked more than
  // WHERE_MAX_AGE_H before the newest check on the same fight. Sets
  // `is_current` on each per-book row. An old price is still listed with its
  // age; it is never marked best and never sent to anyone as the place to bet.
  M.WHERE_MAX_AGE_H = 24;
  function markCurrent(rows) {
    const newest = {};
    const at = r => new Date(r.captured_at).getTime() || 0;
    rows.forEach(r => { newest[r.fight_id] = Math.max(newest[r.fight_id] || 0, at(r)); });
    rows.forEach(r => { r.is_current = at(r) >= newest[r.fight_id] - M.WHERE_MAX_AGE_H * 3600000; });
    return rows;
  }

  // The best American number on each side among current rows.
  M.bestCurrent = function (rows) {
    const top = k => {
      const v = (rows || []).filter(r => r.is_current !== false && r[k] != null).map(r => +r[k]);
      return v.length ? Math.max.apply(null, v) : null;
    };
    return { a: top('american_odds_a'), b: top('american_odds_b') };
  };

  // v_fight_market_movement (and the watchlist view on top of it) takes its
  // best and worst price over every stored quote, however old. Re-take them
  // from current prices only. If the per-book read fails the row is untouched.
  async function useCurrentBest(rows) {
    const ids = (rows || []).filter(r => r && r.fight_id != null).map(r => r.fight_id);
    if (!ids.length) return rows;
    const byFight = {};
    (await M.loadByBook('fight_id', ids)).forEach(r => { (byFight[r.fight_id] = byFight[r.fight_id] || []).push(r); });
    rows.forEach(row => ['a', 'b'].forEach(side => {
      const w = M.whereToBet(byFight[row.fight_id], side);
      if (!w) return;
      const last = w.next.length ? w.next[w.next.length - 1] : w.best;
      row['best_american_' + side] = w.best.american;
      row['best_book_' + side] = w.best.book;
      row['worst_american_' + side] = last.american;
    }));
    return rows;
  }
  M.useCurrentBest = useCurrentBest;

  // Where to get the best price on one corner. `rows` are loadByBook rows.
  // Ordered by the American number and nothing else. A price that is not
  // current comes back as `older`, and only when it beats every current one, so the page can say why it is not on the list.
  M.whereToBet = function (rows, side) {
    const key = side === 'a' ? 'american_odds_a' : 'american_odds_b';
    const all = (rows || []).filter(r => r && r[key] != null && isFinite(+r[key]) && r.captured_at)
      .map(r => ({ book: r.book_name || 'a sportsbook', american: +r[key], at: new Date(r.captured_at).getTime() }))
      .sort((x, y) => y.american - x.american || y.at - x.at);
    if (!all.length) return null;
    const cut = Math.max.apply(null, all.map(q => q.at)) - M.WHERE_MAX_AGE_H * 3600000;
    const current = all.filter(q => q.at >= cut);
    const older = all.find(q => q.at < cut && q.american > current[0].american) || null;
    return { best: current[0], tied: current.filter(q => q.american === current[0].american), next: current.filter(q => q.american < current[0].american), older };
  };

  // Is the card today or tomorrow? Decides the staleness bar only.
  M.isFightDay = function (eventDate) {
    if (!eventDate) return false;
    const d = new Date(eventDate + 'T00:00:00Z').getTime();
    if (!isFinite(d)) return false;
    const days = Math.round((d - Date.now()) / 86400000);
    return days <= 1 && days >= -1;
  };

  window.cflMarket = M;
})();
