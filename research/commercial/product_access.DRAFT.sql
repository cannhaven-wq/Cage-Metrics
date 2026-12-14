-- =============================================================================
-- product_access.DRAFT.sql — trial, products, purchases and the brief gate.
-- DRAFT. NOT APPLIED. NOT TO BE APPLIED BY HABIT. Written 2026-12-07.
-- Changed 2026-12-14 (D-036): three products instead of two. The brief is its
-- own product ('brief'); Fight Lab Pro ('fight') no longer opens a brief.
-- =============================================================================
-- PLAIN ENGLISH: this teaches the database four things it does not know today.
--   1. A new account can start ONE 14-day trial of everything, with no card.
--   2. A member can hold Market Lab Pro, Fight Lab Pro, the Intelligence
--      Brief, or any mix, and the database knows which, and until when.
--   3. A member can buy ONE event's brief with a single payment that never
--      renews.
--   4. A brief's full text is only sent to somebody entitled to read it.
-- When a trial ends or a paid period runs out, nothing has to run: the dates
-- simply stop matching and the account reads as free again.
--
-- WHY IT IS NOT APPLIED
--   It changes RLS and entitlement on production (CRITICAL_GATES item 5) and it
--   is monetisation (item 7). Both are owner decisions. The owner asked for the
--   build on a branch (2026-12-07) and said, in the same message: "Do not
--   merge, deploy to production, apply production migrations or activate live
--   billing." This file lives under research/, not at the repo root, and it
--   refuses to run unless the session sets a flag on purpose.
--
-- THE RULE IT FOLLOWS
--   Access is decided here, never in JavaScript. access.js states the same rule
--   for drawing the page; tests/fixtures/access-cases.json is run through both
--   (tests/test_product_access_sql.py does it on a throwaway Postgres), so the
--   two cannot drift without a test failing.
--
-- WHO MAY WRITE WHAT
--   A member may do exactly one thing: call start_trial(), which can only ever
--   create their own trial, once. Everything about money — subscriptions,
--   event purchases, refunds — is written by service_role alone (the Stripe
--   webhook), through three functions browser roles cannot execute. Briefs are
--   written by service_role alone (the publishing script).
--
-- CONSEQUENCES THE OWNER SHOULD SEE BEFORE APPLYING
--   1. NEW ACCOUNTS STOP GETTING THE BETA GRANT. §9 changes the default of
--      profiles.beta_premium to false, so an account created after this is
--      applied is free until it starts its trial. Without that, every new
--      account would already have everything and a trial would mean nothing.
--   2. THE 8 EXISTING ACCOUNTS ARE NOT TOUCHED. They keep beta_premium = true,
--      which still means everything, free. Ending that grant is its own owner
--      decision and its own one-line statement; it is not in this file.
--   3. "ONE TRIAL PER ACCOUNT" IS PER ACCOUNT, NOT PER PERSON. Somebody who
--      signs up again with a second email address gets a second trial. Stopping
--      that means keeping a record of deleted accounts' addresses, which is a
--      privacy decision, not an engineering one.
--   4. A REFUNDED SINGLE-EVENT PURCHASE LOSES ACCESS. That is a default, chosen
--      because the opposite (refund and keep it) is hard to defend. The refund
--      policy itself belongs in the Terms (T-048).
--   5. MARKET LAB PRO'S GATE IS DRAWN HERE BUT NOT SWITCHED ON. §8 makes
--      gated copies of the two chart views (history older than 14 days needs
--      the product, per owner decision A5, D-033). It does NOT revoke the
--      ungated views and no page reads the gated ones yet, so today nothing
--      changes for a free reader. Flipping it is T-061.
--   6. FIGHT LAB PRO GATES NOTHING. The product key 'fight' exists so the
--      offers, the trial and the webhook all agree, but no view or policy in
--      this file (or anywhere) asks for it: nothing paid-only is built for
--      Fight Lab. The checkout function refuses to sell it (D-036).
--   7. "PRO" NOW MEANS ALL THREE PRODUCTS. current_user_entitlement() reads
--      'pro' for the beta grant, a legacy paid tier, or holding market AND
--      fight AND brief. A member with two of the three reads as 'free' there
--      and is still given exactly what they bought by the product gates.
--
-- Re-run safe. No DROP TABLE, no DELETE, no TRUNCATE, no RAISE NOTICE and no
-- DROP TRIGGER IF EXISTS (CLAUDE.md: either hangs the Supabase MCP tool).
-- =============================================================================

-- ---------------------------------------------------------------------------
-- 0. Refuse to run by accident. Set the flag in the same session to mean it:
--      SET cfl.product_access_apply = 'yes';
-- ---------------------------------------------------------------------------
DO $$
BEGIN
  IF current_setting('cfl.product_access_apply', true) IS DISTINCT FROM 'yes' THEN
    RAISE EXCEPTION 'product_access.DRAFT.sql is a draft. Applying it is an owner '
      'decision (L3: CRITICAL_GATES items 5 and 7). Set cfl.product_access_apply '
      '= ''yes'' in the session only when the owner has approved it.';
  END IF;
END
$$;

-- ---------------------------------------------------------------------------
-- 1. The offers, in the database's own words. ONE mapping, one place.
--    Mirrors entitlements.js::OFFERS; tests/product-offers.test.js checks the
--    two agree. An offer this function does not know grants nothing.
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.cfl_offer_products(p_offer text)
RETURNS text[]
LANGUAGE sql
IMMUTABLE
SET search_path TO 'public'
AS $$
  SELECT CASE p_offer
    WHEN 'market_monthly'     THEN ARRAY['market']
    WHEN 'fight_monthly'      THEN ARRAY['fight']
    WHEN 'brief_monthly'      THEN ARRAY['brief']
    WHEN 'all_access_monthly' THEN ARRAY['market', 'fight', 'brief']
    ELSE NULL
  END;
$$;

-- ---------------------------------------------------------------------------
-- 2. The trial. One row per account, for ever. The primary key IS the
--    "one trial per account" rule: a second start cannot insert.
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.product_trials (
  user_id    uuid        PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  started_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz NOT NULL,
  CONSTRAINT product_trials_is_14_days CHECK (expires_at = started_at + interval '14 days')
);
ALTER TABLE public.product_trials ENABLE ROW LEVEL SECURITY;
-- No policy, on purpose: RLS with no policy denies every role subject to it.
-- BOTH browser roles, then nothing granted back: revoking from anon alone
-- leaves authenticated holding TRUNCATE, which ignores RLS (alerts lesson).
REVOKE ALL ON public.product_trials FROM PUBLIC, anon, authenticated;

COMMENT ON TABLE public.product_trials IS
  'One 14-day all-products trial per account. Written only by start_trial(). '
  'No browser role can read, write or empty it directly.';

-- ---------------------------------------------------------------------------
-- 3. Subscriptions. One row per Stripe subscription.
--    `access_until` is the whole entitlement: a future instant means access,
--    NULL or a past instant means none. The webhook computes it from
--    billing-lifecycle.js, so this table never interprets a Stripe status.
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.product_subscriptions (
  id                     bigserial   PRIMARY KEY,
  user_id                uuid        NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  stripe_subscription_id text        NOT NULL UNIQUE,
  stripe_customer_id     text,
  offer_id               text        NOT NULL,
  products               text[]      NOT NULL,
  status                 text        NOT NULL,
  access_until           timestamptz,
  cancel_at_period_end   boolean     NOT NULL DEFAULT false,
  -- Stripe's own `created` on the last event applied. Stripe does not promise
  -- delivery order; an older event arriving late must not undo a newer one.
  last_event_at          timestamptz NOT NULL,
  created_at             timestamptz NOT NULL DEFAULT now(),
  updated_at             timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT product_subscriptions_known_offer CHECK (public.cfl_offer_products(offer_id) IS NOT NULL),
  CONSTRAINT product_subscriptions_products_match CHECK (products = public.cfl_offer_products(offer_id))
);
CREATE INDEX IF NOT EXISTS product_subscriptions_user_idx ON public.product_subscriptions (user_id);
ALTER TABLE public.product_subscriptions ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.product_subscriptions FROM PUBLIC, anon, authenticated;
REVOKE ALL ON SEQUENCE public.product_subscriptions_id_seq FROM PUBLIC, anon, authenticated;

COMMENT ON TABLE public.product_subscriptions IS
  'One row per Stripe subscription. service_role only (the webhook, through '
  'billing_apply_subscription). access_until in the future = access.';

-- ---------------------------------------------------------------------------
-- 4. Single-event purchases. ONE PAYMENT, NO RENEWAL. There is no status, no
--    period and no subscription id on this table because none exists.
--    The UNIQUE session id is what makes a repeated Stripe message harmless.
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.event_purchases (
  id                         bigserial   PRIMARY KEY,
  user_id                    uuid        NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  event_id                   bigint      NOT NULL REFERENCES public.events(id),
  stripe_checkout_session_id text        NOT NULL UNIQUE,
  stripe_payment_intent_id   text,
  amount_cents               integer,
  currency                   text,
  purchased_at               timestamptz NOT NULL DEFAULT now(),
  refunded_at                timestamptz
);
CREATE INDEX IF NOT EXISTS event_purchases_user_idx ON public.event_purchases (user_id, event_id);
CREATE INDEX IF NOT EXISTS event_purchases_pi_idx ON public.event_purchases (stripe_payment_intent_id)
  WHERE stripe_payment_intent_id IS NOT NULL;
ALTER TABLE public.event_purchases ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.event_purchases FROM PUBLIC, anon, authenticated;
REVOKE ALL ON SEQUENCE public.event_purchases_id_seq FROM PUBLIC, anon, authenticated;

COMMENT ON TABLE public.event_purchases IS
  'One-off purchases of a single event''s brief. Never recurring. service_role '
  'only (the webhook, through billing_record_event_purchase).';

-- ---------------------------------------------------------------------------
-- 5. THE ACCESS RULE. Everything else in this file calls these two.
--    Mirrors access.js::productAccess and ::canReadBrief.
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.current_user_has_product(p_product text)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO 'public'
AS $$
  SELECT CASE
    WHEN auth.uid() IS NULL THEN false
    WHEN p_product IS NULL OR p_product NOT IN ('market', 'fight', 'brief') THEN false
    ELSE
      COALESCE((SELECT p.beta_premium FROM public.profiles p WHERE p.id = auth.uid()), false)
      OR EXISTS (SELECT 1 FROM public.product_subscriptions s
                 WHERE s.user_id = auth.uid()
                   AND p_product = ANY (s.products)
                   AND s.access_until IS NOT NULL AND s.access_until > now())
      OR EXISTS (SELECT 1 FROM public.product_trials t
                 WHERE t.user_id = auth.uid() AND t.expires_at > now())
  END;
$$;

COMMENT ON FUNCTION public.current_user_has_product(text) IS
  'Does the calling user hold this product (market | fight | brief) right now: beta '
  'grant, a paid subscription inside its period, or a running trial. The one '
  'thing a product gate may call. Unknown product = false.';

CREATE OR REPLACE FUNCTION public.current_user_can_read_brief(p_event_id bigint)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO 'public'
AS $$
  SELECT public.current_user_has_product('brief')
      OR (auth.uid() IS NOT NULL AND EXISTS (
            SELECT 1 FROM public.event_purchases e
            WHERE e.user_id = auth.uid() AND e.event_id = p_event_id
              AND e.refunded_at IS NULL));
$$;

COMMENT ON FUNCTION public.current_user_can_read_brief(bigint) IS
  'May the calling user read this event''s full brief: the Intelligence Brief product, or '
  'a one-off purchase of this event that was not refunded.';

REVOKE ALL ON FUNCTION public.current_user_has_product(text) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.current_user_can_read_brief(bigint) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.current_user_has_product(text) TO anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.current_user_can_read_brief(bigint) TO anon, authenticated, service_role;

-- "Pro" keeps meaning what it meant — everything — and now has a third way to
-- be true: holding all three products. The legacy tier columns still count, so
-- nothing that was Pro before this file stops being Pro because of it.
CREATE OR REPLACE FUNCTION public.current_user_entitlement()
RETURNS text
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO 'public'
AS $$
  SELECT CASE
    WHEN auth.uid() IS NULL THEN 'free'
    WHEN EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = auth.uid()
        AND (
          p.beta_premium
          OR (p.tier IN ('premium', 'pro')
              AND (p.tier_expires_at IS NULL OR p.tier_expires_at > now()))
        )
    ) THEN 'pro'
    WHEN public.current_user_has_product('market')
     AND public.current_user_has_product('fight')
     AND public.current_user_has_product('brief') THEN 'pro'
    ELSE 'free'
  END;
$$;

-- ---------------------------------------------------------------------------
-- 6. start_trial() — the ONE thing a member may write.
--    Returns a row, always: what happened, and the dates. It never raises for
--    an ordinary refusal, so the page can say the plain reason.
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.start_trial()
RETURNS TABLE (outcome text, started_at timestamptz, expires_at timestamptz)
LANGUAGE plpgsql
VOLATILE
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_now timestamptz := now();
  v_row public.product_trials%ROWTYPE;
BEGIN
  IF v_uid IS NULL THEN
    RETURN QUERY SELECT 'not_signed_in'::text, NULL::timestamptz, NULL::timestamptz; RETURN;
  END IF;
  SELECT * INTO v_row FROM public.product_trials t WHERE t.user_id = v_uid;
  IF FOUND THEN
    RETURN QUERY SELECT 'already_used'::text, v_row.started_at, v_row.expires_at; RETURN;
  END IF;
  IF COALESCE((SELECT p.beta_premium FROM public.profiles p WHERE p.id = v_uid), false) THEN
    RETURN QUERY SELECT 'already_has_everything'::text, NULL::timestamptz, NULL::timestamptz; RETURN;
  END IF;
  -- Somebody who has already paid is not a new account trying the product.
  IF EXISTS (SELECT 1 FROM public.product_subscriptions s WHERE s.user_id = v_uid) THEN
    RETURN QUERY SELECT 'already_a_customer'::text, NULL::timestamptz, NULL::timestamptz; RETURN;
  END IF;
  -- Two tabs clicking at once: the primary key lets exactly one insert land.
  INSERT INTO public.product_trials (user_id, started_at, expires_at)
  VALUES (v_uid, v_now, v_now + interval '14 days')
  ON CONFLICT (user_id) DO NOTHING;
  SELECT * INTO v_row FROM public.product_trials t WHERE t.user_id = v_uid;
  RETURN QUERY SELECT
    CASE WHEN v_row.started_at = v_now THEN 'started' ELSE 'already_used' END::text,
    v_row.started_at, v_row.expires_at;
END;
$$;

COMMENT ON FUNCTION public.start_trial() IS
  'Starts the calling user''s one 14-day all-products trial. No card. Once per '
  'account: a second call returns already_used with the original dates.';

REVOKE ALL ON FUNCTION public.start_trial() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.start_trial() TO authenticated;

-- ---------------------------------------------------------------------------
-- 7. What the webhook may write. service_role ONLY.
-- ---------------------------------------------------------------------------
-- 7a. A subscription event. Idempotent (same event twice = same row) and
--     order-safe (an older event arriving late is ignored, and says so).
CREATE OR REPLACE FUNCTION public.billing_apply_subscription(
  p_user_id              uuid,
  p_subscription_id      text,
  p_customer_id          text,
  p_offer_id             text,
  p_status               text,
  p_access_until         timestamptz,
  p_cancel_at_period_end boolean,
  p_event_at             timestamptz
) RETURNS text
LANGUAGE plpgsql
VOLATILE
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  v_products text[] := public.cfl_offer_products(p_offer_id);
  v_existing public.product_subscriptions%ROWTYPE;
BEGIN
  IF p_user_id IS NULL OR p_subscription_id IS NULL OR p_event_at IS NULL THEN
    RETURN 'rejected_missing_field';
  END IF;
  -- FAIL CLOSED: a price we do not sell grants nothing.
  IF v_products IS NULL THEN RETURN 'rejected_unknown_offer'; END IF;

  SELECT * INTO v_existing FROM public.product_subscriptions s
  WHERE s.stripe_subscription_id = p_subscription_id FOR UPDATE;

  IF FOUND THEN
    -- A subscription belongs to the member it was created for, for good.
    IF v_existing.user_id <> p_user_id THEN RETURN 'rejected_user_mismatch'; END IF;
    IF p_event_at < v_existing.last_event_at THEN RETURN 'stale_ignored'; END IF;
    UPDATE public.product_subscriptions SET
      stripe_customer_id   = COALESCE(p_customer_id, stripe_customer_id),
      offer_id             = p_offer_id,
      products             = v_products,
      status               = p_status,
      access_until         = p_access_until,
      cancel_at_period_end = COALESCE(p_cancel_at_period_end, false),
      last_event_at        = p_event_at,
      updated_at           = now()
    WHERE stripe_subscription_id = p_subscription_id;
  ELSE
    INSERT INTO public.product_subscriptions
      (user_id, stripe_subscription_id, stripe_customer_id, offer_id, products,
       status, access_until, cancel_at_period_end, last_event_at)
    VALUES
      (p_user_id, p_subscription_id, p_customer_id, p_offer_id, v_products,
       p_status, p_access_until, COALESCE(p_cancel_at_period_end, false), p_event_at)
    ON CONFLICT (stripe_subscription_id) DO NOTHING;
  END IF;

  IF p_customer_id IS NOT NULL THEN
    UPDATE public.profiles SET stripe_customer_id = p_customer_id
    WHERE id = p_user_id AND stripe_customer_id IS DISTINCT FROM p_customer_id;
  END IF;
  RETURN 'applied';
END;
$$;

-- 7b. A single-event purchase. The session id is the idempotency key.
CREATE OR REPLACE FUNCTION public.billing_record_event_purchase(
  p_user_id           uuid,
  p_event_id          bigint,
  p_session_id        text,
  p_payment_intent_id text,
  p_amount_cents      integer,
  p_currency          text,
  p_customer_id       text
) RETURNS text
LANGUAGE plpgsql
VOLATILE
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  v_inserted integer;
BEGIN
  IF p_user_id IS NULL OR p_event_id IS NULL OR p_session_id IS NULL THEN
    RETURN 'rejected_missing_field';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM public.events e WHERE e.id = p_event_id) THEN
    RETURN 'rejected_unknown_event';
  END IF;
  INSERT INTO public.event_purchases
    (user_id, event_id, stripe_checkout_session_id, stripe_payment_intent_id, amount_cents, currency)
  VALUES (p_user_id, p_event_id, p_session_id, p_payment_intent_id, p_amount_cents, p_currency)
  ON CONFLICT (stripe_checkout_session_id) DO NOTHING;
  GET DIAGNOSTICS v_inserted = ROW_COUNT;
  IF p_customer_id IS NOT NULL THEN
    UPDATE public.profiles SET stripe_customer_id = p_customer_id
    WHERE id = p_user_id AND stripe_customer_id IS DISTINCT FROM p_customer_id;
  END IF;
  RETURN CASE WHEN v_inserted = 1 THEN 'recorded' ELSE 'duplicate' END;
END;
$$;

-- 7c. A full refund of a single-event purchase ends that access.
CREATE OR REPLACE FUNCTION public.billing_refund_event_purchase(p_payment_intent_id text)
RETURNS text
LANGUAGE plpgsql
VOLATILE
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  v_n integer;
BEGIN
  IF p_payment_intent_id IS NULL THEN RETURN 'rejected_missing_field'; END IF;
  UPDATE public.event_purchases SET refunded_at = now()
  WHERE stripe_payment_intent_id = p_payment_intent_id AND refunded_at IS NULL;
  GET DIAGNOSTICS v_n = ROW_COUNT;
  RETURN CASE WHEN v_n > 0 THEN 'refunded' ELSE 'no_matching_purchase' END;
END;
$$;

REVOKE ALL ON FUNCTION public.billing_apply_subscription(uuid, text, text, text, text, timestamptz, boolean, timestamptz) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.billing_record_event_purchase(uuid, bigint, text, text, integer, text, text) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.billing_refund_event_purchase(text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.billing_apply_subscription(uuid, text, text, text, text, timestamptz, boolean, timestamptz) TO service_role;
GRANT EXECUTE ON FUNCTION public.billing_record_event_purchase(uuid, bigint, text, text, integer, text, text) TO service_role;
GRANT EXECUTE ON FUNCTION public.billing_refund_event_purchase(text) TO service_role;

-- ---------------------------------------------------------------------------
-- 8. What a member may read about THEMSELVES. Own rows only, no Stripe ids.
-- ---------------------------------------------------------------------------
CREATE OR REPLACE VIEW public.v_my_access AS
SELECT
  auth.uid()                                   AS user_id,
  COALESCE(p.beta_premium, false)              AS is_beta,
  t.started_at                                 AS trial_started_at,
  t.expires_at                                 AS trial_expires_at,
  (auth.uid() IS NOT NULL
   AND t.user_id IS NULL
   AND NOT COALESCE(p.beta_premium, false)
   AND NOT EXISTS (SELECT 1 FROM public.product_subscriptions s WHERE s.user_id = auth.uid()))
                                               AS trial_available,
  public.current_user_has_product('market')    AS has_market,
  public.current_user_has_product('fight')     AS has_fight,
  public.current_user_has_product('brief')     AS has_brief,
  public.current_user_entitlement()            AS entitlement,
  (p.stripe_customer_id IS NOT NULL)           AS has_billing_account,
  now()                                        AS server_now
FROM (SELECT 1) dummy
LEFT JOIN public.profiles p       ON p.id = auth.uid()
LEFT JOIN public.product_trials t ON t.user_id = auth.uid();

CREATE OR REPLACE VIEW public.v_my_subscriptions AS
SELECT s.offer_id, s.products, s.status, s.access_until, s.cancel_at_period_end, s.created_at
FROM public.product_subscriptions s
WHERE s.user_id = auth.uid();

CREATE OR REPLACE VIEW public.v_my_event_purchases AS
SELECT e.event_id, ev.name AS event_name, ev.event_date, e.purchased_at, e.refunded_at
FROM public.event_purchases e
JOIN public.events ev ON ev.id = e.event_id
WHERE e.user_id = auth.uid();

COMMENT ON VIEW public.v_my_access IS
  'The calling member''s own access, one row. Presentation input: a gate calls '
  'current_user_has_product() / current_user_can_read_brief() itself.';

REVOKE ALL ON public.v_my_access, public.v_my_subscriptions, public.v_my_event_purchases FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.v_my_access, public.v_my_subscriptions, public.v_my_event_purchases TO anon, authenticated;

-- The account page's existing view keeps working, and now reads the product
-- tables: the most relevant subscription is the one with the latest access.
CREATE OR REPLACE VIEW public.v_my_billing AS
SELECT
  auth.uid()                              AS user_id,
  public.current_user_entitlement()       AS entitlement,
  COALESCE(s.status, p.subscription_status)                      AS subscription_status,
  COALESCE(s.cancel_at_period_end, p.cancel_at_period_end, false) AS cancel_at_period_end,
  COALESCE(s.access_until, p.tier_expires_at)                    AS current_period_end,
  (p.stripe_customer_id IS NOT NULL)      AS has_billing_account,
  COALESCE(p.beta_premium, false)         AS is_beta
FROM (SELECT 1) dummy
LEFT JOIN public.profiles p ON p.id = auth.uid()
LEFT JOIN LATERAL (
  SELECT x.status, x.cancel_at_period_end, x.access_until
  FROM public.product_subscriptions x
  WHERE x.user_id = auth.uid()
  ORDER BY x.access_until DESC NULLS LAST, x.updated_at DESC
  LIMIT 1
) s ON true;

-- ---------------------------------------------------------------------------
-- 9. Briefs. The full text is only sent to somebody entitled to it.
--    `sample` is the free part and is public for every PUBLISHED brief.
--    A draft is invisible to every browser role, entitled or not.
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.event_briefs (
  event_id      bigint      PRIMARY KEY REFERENCES public.events(id),
  status        text        NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published')),
  title         text        NOT NULL,
  -- free to everyone: one complete section, so the sample is real research
  sample        jsonb       NOT NULL,
  -- free to everyone: what the card is, how much of it has data behind it,
  -- the four labels every line carries, and what kind of edition this is
  overview      jsonb,
  -- the paid part: every section, each with its facts, readings and sources
  body          jsonb       NOT NULL,
  -- where the numbers came from, and what this brief cannot tell you. Public:
  -- a reader should see the sourcing and the limits BEFORE paying.
  sources       jsonb       NOT NULL,
  limitations   jsonb       NOT NULL,
  data_as_of    timestamptz NOT NULL,
  published_at  timestamptz,
  updated_at    timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT event_briefs_published_has_time CHECK (status <> 'published' OR published_at IS NOT NULL),
  CONSTRAINT event_briefs_names_sources CHECK (jsonb_typeof(sources) = 'array' AND jsonb_array_length(sources) > 0),
  CONSTRAINT event_briefs_names_limits  CHECK (jsonb_typeof(limitations) = 'array' AND jsonb_array_length(limitations) > 0)
);
ALTER TABLE public.event_briefs ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.event_briefs FROM PUBLIC, anon, authenticated;

COMMENT ON TABLE public.event_briefs IS
  'One brief per event. service_role writes (build/publish-brief.js). Browser '
  'roles read v_event_brief_index (free) and v_event_brief_full (gated).';

CREATE OR REPLACE VIEW public.v_event_brief_index AS
SELECT b.event_id, e.name AS event_name, e.event_date, b.title, b.sample, b.overview,
       b.sources, b.limitations, b.data_as_of, b.published_at, b.updated_at,
       (SELECT jsonb_agg(jsonb_build_object('id', s->>'id', 'title', s->>'title'))
          FROM jsonb_array_elements(b.body->'sections') s) AS section_titles,
       public.current_user_can_read_brief(b.event_id) AS can_read
FROM public.event_briefs b
JOIN public.events e ON e.id = b.event_id
WHERE b.status = 'published';

CREATE OR REPLACE VIEW public.v_event_brief_full AS
SELECT b.event_id, b.body, b.updated_at
FROM public.event_briefs b
WHERE b.status = 'published'
  AND public.current_user_can_read_brief(b.event_id);

COMMENT ON VIEW public.v_event_brief_full IS
  'The full brief, returned only when current_user_can_read_brief(event_id). '
  'Anyone else gets zero rows, not an error.';

REVOKE ALL ON public.v_event_brief_index, public.v_event_brief_full FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.v_event_brief_index, public.v_event_brief_full TO anon, authenticated;

-- ---------------------------------------------------------------------------
-- 10. Market Lab Pro — DRAWN, NOT SWITCHED ON (see consequence 5).
--     Owner decision A5 (D-033): the last 14 days of movement stay free;
--     older history is the product. These are gated COPIES. The ungated views
--     are not revoked here and no page reads these yet; that switch is T-061.
-- ---------------------------------------------------------------------------
CREATE OR REPLACE VIEW public.v_market_fight_chart_series AS
SELECT s.*
FROM public.v_fight_chart_series s
WHERE s.at >= now() - interval '14 days'
   OR public.current_user_has_product('market');

CREATE OR REPLACE VIEW public.v_market_fight_chart_books AS
SELECT b.*
FROM public.v_fight_chart_books b
WHERE b.at >= now() - interval '14 days'
   OR public.current_user_has_product('market');

REVOKE ALL ON public.v_market_fight_chart_series, public.v_market_fight_chart_books FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.v_market_fight_chart_series, public.v_market_fight_chart_books TO anon, authenticated;

-- ---------------------------------------------------------------------------
-- 11. New accounts start free and are offered the trial (consequence 1).
--     Existing rows are not changed by a default.
-- ---------------------------------------------------------------------------
ALTER TABLE public.profiles ALTER COLUMN beta_premium SET DEFAULT false;
