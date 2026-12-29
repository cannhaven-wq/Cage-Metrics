-- =============================================================================
-- T-114 — an old price is not a current price, in the views too
-- =============================================================================
-- APPLIED 2026-12-29 on the owner's own answer (D-037). Verified after: 205
-- fights before and after, no fight changed unless it lost an old price, no
-- price older than 24 h left in a current figure, grants unchanged.
--
-- WHY. "Current" meant each sportsbook's latest stored price, however old. A
-- book that stopped quoting a fight stayed in the best price, the chance, the
-- gap between books and the movement for ever. Seen live 2026-12-29: a Bovada
-- price eight days old and a BetRivers price five days old, the second one
-- turning a real move into "held steady".
--
-- WHAT. A book is current only when its latest price was checked within 24 h
-- of the newest check on the SAME fight -- the rule market.js already uses to
-- pick the best price (WHERE_MAX_AGE_H). Measured against the fight's own
-- newest check, not now(), so a finished fight does not change with the clock.
-- Below three matched books movement stays NULL; no cohort is widened.
--
-- Same columns, names, types and order: CREATE OR REPLACE keeps every grant and
-- v_fight_alert_market. No table and no stored price is touched.
-- Undo: market_current_t114.rollback.sql.
-- =============================================================================

BEGIN;
SET LOCAL lock_timeout = '3s';

CREATE OR REPLACE VIEW public.v_fight_market_movement AS
SELECT
  fi.id AS fight_id,
  fi.event_id,
  m.market_p_a,
  (1 - m.market_p_a)::numeric                                AS market_p_b,
  m.book_count,
  m.last_updated,
  m.oldest_current_quote_at,
  m.baseline_at,
  m.baseline_quote_at,
  COALESCE(m.baseline_book_count, 0)                         AS baseline_book_count,
  COALESCE(m.matched_book_count, 0)                          AS matched_book_count,
  CASE WHEN COALESCE(m.matched_book_count, 0) >= 3 THEN m.baseline_p_a END AS baseline_p_a,
  CASE WHEN COALESCE(m.matched_book_count, 0) >= 3 THEN (1 - m.baseline_p_a)::numeric END AS baseline_p_b,
  CASE WHEN COALESCE(m.matched_book_count, 0) >= 3 THEN m.matched_p_a END AS matched_current_p_a,
  CASE WHEN COALESCE(m.matched_book_count, 0) >= 3
       THEN ((m.matched_p_a - m.baseline_p_a) * 100)::numeric END AS movement_pts_a,
  CASE
    WHEN m.baseline_at IS NULL                        THEN 'no_broad_capture'
    WHEN COALESCE(m.matched_book_count, 0) < 3        THEN 'insufficient_matched_books'
    ELSE 'ok'
  END                                                        AS movement_status,
  'matched_cohort_median_vigfree_v1'::text                   AS movement_method,
  m.first_seen_at,
  m.capture_count,
  CASE WHEN m.book_count_24h >= 3 THEN m.then_p_a_24h END    AS market_p_a_24h,
  (1 - CASE WHEN m.book_count_24h >= 3 THEN m.then_p_a_24h END)::numeric AS market_p_b_24h,
  COALESCE(m.book_count_24h, 0)                              AS book_count_24h,
  m.best_american_a, m.best_book_a,
  m.best_american_b, m.best_book_b,
  m.worst_american_a, m.worst_american_b,
  m.book_spread_pts,
  CASE WHEN m.book_count_24h >= 3 THEN (m.now_p_a_24h - m.then_p_a_24h) * (100)::numeric END AS movement_pts_a_24h,
  CASE WHEN m.book_count_24h >= 3 THEN 'ok'::text ELSE 'insufficient_matched_books'::text END AS movement_status_24h
FROM public.fights fi
CROSS JOIN LATERAL (
  WITH q AS (
    -- v_fight_market_quotes, for this one fight
    SELECT a.fight_id, a.book_id, a.captured_at AS quoted_at,
           (a.implied_prob / (a.implied_prob + b.implied_prob)) AS fair_a,
           a.american_odds AS american_odds_a, b.american_odds AS american_odds_b
      FROM public.fight_odds a
      JOIN public.fight_odds b ON b.fight_id = a.fight_id AND b.book_id = a.book_id
                              AND b.captured_at = a.captured_at AND b.side = 'B'::bpchar
      JOIN public.v_odds_books_sportsbooks sb ON sb.id = a.book_id
     WHERE a.fight_id = fi.id
       AND a.side = 'A'::bpchar AND a.captured_at > '2010-01-01 00:00:00+00'::timestamptz
       AND a.implied_prob IS NOT NULL AND a.implied_prob > 0
       AND b.implied_prob IS NOT NULL AND b.implied_prob > 0
       AND a.is_live IS NOT TRUE AND b.is_live IS NOT TRUE
       AND (a.market_status IS NULL OR a.market_status = 'open')
       AND (b.market_status IS NULL OR b.market_status = 'open')
  ),
  base AS (
    -- v_fight_market_broad_baseline: the third book's first quote
    SELECT f.first_quoted_at AS baseline_at
      FROM (SELECT q.book_id, min(q.quoted_at) AS first_quoted_at FROM q GROUP BY q.book_id) f
     ORDER BY f.first_quoted_at, f.book_id
    OFFSET 2 LIMIT 1
  ),
  cur_c AS (
    -- a book counts as current only when its latest price was checked within
    -- 24 h of the newest check on this fight (market.js::WHERE_MAX_AGE_H)
    SELECT l.* FROM (
      SELECT DISTINCT ON (q.book_id) q.book_id, q.fair_a, q.quoted_at, q.american_odds_a, q.american_odds_b
        FROM q ORDER BY q.book_id, q.quoted_at DESC) l
     WHERE l.quoted_at >= (SELECT max(q.quoted_at) FROM q) - INTERVAL '24 hours'
  ),
  base_c AS (
    SELECT DISTINCT ON (q.book_id) q.book_id, q.fair_a, q.quoted_at
      FROM q, base WHERE q.quoted_at <= base.baseline_at
     ORDER BY q.book_id, q.quoted_at DESC
  ),
  then24 AS (
    SELECT DISTINCT ON (q.book_id) q.book_id, q.fair_a
      FROM q WHERE q.quoted_at <= (now() - '24:00:00'::interval)
     ORDER BY q.book_id, q.quoted_at DESC
  )
  SELECT
    (SELECT q.fight_id FROM q LIMIT 1)                                        AS fight_id,
    (SELECT (percentile_cont(0.5) WITHIN GROUP (ORDER BY c.fair_a))::numeric FROM cur_c c) AS market_p_a,
    (SELECT COUNT(*)::integer FROM cur_c c JOIN public.v_odds_books_sportsbooks sb ON sb.id = c.book_id) AS book_count,
    (SELECT MAX(c.quoted_at) FROM cur_c c)                                    AS last_updated,
    (SELECT MIN(c.quoted_at) FROM cur_c c)                                    AS oldest_current_quote_at,
    (SELECT ((MAX(c.fair_a) - MIN(c.fair_a)) * 100)::numeric FROM cur_c c)    AS book_spread_pts,
    (SELECT MAX(c.american_odds_a) FROM cur_c c)                              AS best_american_a,
    (SELECT (array_agg(sb.name ORDER BY c.american_odds_a DESC))[1]
       FROM cur_c c JOIN public.v_odds_books_sportsbooks sb ON sb.id = c.book_id) AS best_book_a,
    (SELECT MAX(c.american_odds_b) FROM cur_c c)                              AS best_american_b,
    (SELECT (array_agg(sb.name ORDER BY c.american_odds_b DESC))[1]
       FROM cur_c c JOIN public.v_odds_books_sportsbooks sb ON sb.id = c.book_id) AS best_book_b,
    (SELECT MIN(c.american_odds_a) FROM cur_c c)                              AS worst_american_a,
    (SELECT MIN(c.american_odds_b) FROM cur_c c)                              AS worst_american_b,
    (SELECT base.baseline_at FROM base)                                       AS baseline_at,
    (SELECT NULLIF(COUNT(*), 0)::integer FROM base_c)                         AS baseline_book_count,
    (SELECT NULLIF(COUNT(*), 0)::integer FROM base_c b JOIN cur_c c ON c.book_id = b.book_id) AS matched_book_count,
    (SELECT (percentile_cont(0.5) WITHIN GROUP (ORDER BY b.fair_a))::numeric
       FROM base_c b JOIN cur_c c ON c.book_id = b.book_id)                   AS baseline_p_a,
    (SELECT (percentile_cont(0.5) WITHIN GROUP (ORDER BY c.fair_a))::numeric
       FROM base_c b JOIN cur_c c ON c.book_id = b.book_id)                   AS matched_p_a,
    (SELECT MAX(b.quoted_at) FROM base_c b JOIN cur_c c ON c.book_id = b.book_id) AS baseline_quote_at,
    (SELECT MIN(q.quoted_at) FROM q)                                          AS first_seen_at,
    (SELECT COUNT(DISTINCT q.quoted_at)::integer FROM q)                      AS capture_count,
    (SELECT NULLIF(COUNT(*), 0)::integer FROM then24 t JOIN cur_c c ON c.book_id = t.book_id) AS book_count_24h,
    (SELECT (percentile_cont((0.5)::double precision) WITHIN GROUP (ORDER BY (t.fair_a)::double precision))::numeric
       FROM then24 t JOIN cur_c c ON c.book_id = t.book_id)                   AS then_p_a_24h,
    (SELECT (percentile_cont((0.5)::double precision) WITHIN GROUP (ORDER BY (c.fair_a)::double precision))::numeric
       FROM then24 t JOIN cur_c c ON c.book_id = t.book_id)                   AS now_p_a_24h
) m
WHERE m.fight_id IS NOT NULL;

CREATE OR REPLACE VIEW public.v_fight_market_movement_books AS
WITH base AS (SELECT * FROM public.v_fight_market_broad_baseline),
baseline_cohort AS (
  SELECT DISTINCT ON (q.fight_id, q.book_id)
    q.fight_id, q.book_id, q.fair_a, q.quoted_at
  FROM public.v_fight_market_quotes q
  JOIN base ON base.fight_id = q.fight_id
  WHERE q.quoted_at <= base.baseline_at
  ORDER BY q.fight_id, q.book_id, q.quoted_at DESC
),
current_cohort AS (
  SELECT c.fight_id, c.book_id, c.fair_a, c.quoted_at, c.american_odds_a, c.american_odds_b FROM (
    SELECT l.*, max(l.quoted_at) OVER (PARTITION BY l.fight_id) AS newest_at FROM (
      SELECT DISTINCT ON (q.fight_id, q.book_id)
        q.fight_id, q.book_id, q.fair_a, q.quoted_at, q.american_odds_a, q.american_odds_b
      FROM public.v_fight_market_quotes q
      ORDER BY q.fight_id, q.book_id, q.quoted_at DESC
    ) l
  ) c
  WHERE c.quoted_at >= c.newest_at - INTERVAL '24 hours'
)
SELECT
  c.fight_id,
  c.book_id,
  sb.name                                          AS book_name,
  sb.short_code                                    AS book_code,
  b.fight_id IS NOT NULL                           AS in_matched_cohort,
  b.fair_a                                         AS baseline_fair_a,
  b.quoted_at                                      AS baseline_quoted_at,
  c.fair_a                                         AS current_fair_a,
  c.quoted_at                                      AS current_quoted_at,
  c.american_odds_a,
  c.american_odds_b,
  CASE WHEN b.fight_id IS NOT NULL
       THEN ((c.fair_a - b.fair_a) * 100)::numeric END AS movement_pts_a
FROM current_cohort c
JOIN public.v_odds_books_sportsbooks sb ON sb.id = c.book_id
LEFT JOIN baseline_cohort b
  ON b.fight_id = c.fight_id AND b.book_id = c.book_id;

CREATE OR REPLACE VIEW public.v_fight_market_horizon_cohorts AS
WITH fights_seen AS (
  SELECT DISTINCT fight_id FROM public.v_fight_market_quotes
),
h AS (
  -- first broad CFL capture: the instant a third distinct sportsbook appeared
  SELECT fight_id, 'broad_baseline'::text AS horizon, baseline_at AS as_of
  FROM public.v_fight_market_broad_baseline
  UNION ALL
  -- 24 hours ago
  SELECT fight_id, 'h24'::text, now() - INTERVAL '24 hours'
  FROM fights_seen
  UNION ALL
  -- the instant a research forecast was locked (research layer only; see §)
  SELECT fight_id, 'lock'::text, locked_at
  FROM public.v_fight_locked_forecast
  WHERE locked_at IS NOT NULL
),
then_cohort AS (
  -- each book's latest quote at or before that horizon's instant
  SELECT DISTINCT ON (h.fight_id, h.horizon, q.book_id)
    h.fight_id, h.horizon, h.as_of,
    q.book_id, q.fair_a AS then_fair_a, q.quoted_at AS then_quoted_at
  FROM h
  JOIN public.v_fight_market_quotes q
    ON q.fight_id = h.fight_id AND q.quoted_at <= h.as_of
  ORDER BY h.fight_id, h.horizon, q.book_id, q.quoted_at DESC
),
now_cohort AS (
  -- each book's latest quote, current ones only
  SELECT c.fight_id, c.book_id, c.now_fair_a, c.now_quoted_at FROM (
    SELECT l.*, max(l.now_quoted_at) OVER (PARTITION BY l.fight_id) AS newest_at FROM (
      SELECT DISTINCT ON (fight_id, book_id)
        fight_id, book_id, fair_a AS now_fair_a, quoted_at AS now_quoted_at
      FROM public.v_fight_market_quotes
      ORDER BY fight_id, book_id, quoted_at DESC
    ) l
  ) c
  WHERE c.now_quoted_at >= c.newest_at - INTERVAL '24 hours'
)
SELECT
  t.fight_id,
  t.horizon,
  t.as_of,
  t.book_id,
  t.then_fair_a,
  t.then_quoted_at,
  n.now_fair_a,
  n.now_quoted_at
FROM then_cohort t
-- THE INTERSECTION. A book that has since pulled the market leaves both sides
-- of the comparison, never just one.
JOIN now_cohort n
  ON n.fight_id = t.fight_id AND n.book_id = t.book_id;

COMMIT;
