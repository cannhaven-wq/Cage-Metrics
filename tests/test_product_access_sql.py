"""Trial, products, purchases and the brief gate — run on a throwaway Postgres.

    python -m pytest -q tests/test_product_access_sql.py

`research/commercial/product_access.DRAFT.sql` is not applied anywhere and must
not be until the owner approves it (L3). These tests exist so that, on the day
it is, the file has already been shown to do what the product promises:

  * a trial starts once, lasts 14 days, and ends on its own;
  * each purchase grants exactly its own product, and nothing else;
  * cancelling keeps access to the end of the paid period, then stops;
  * a single-event purchase opens one brief and creates no subscription;
  * a repeated or out-of-order Stripe message changes nothing;
  * nobody without access can retrieve a brief, by any route a browser has.

The access rule is ALSO written in access.js. tests/fixtures/access-cases.json
is run through both; this file is the SQL half.

Real files: entitlements_migration.sql and billing_migration.sql are applied
first, as on production. Same throwaway-cluster rules as test_sql_behaviour.py:
unix socket only, destroyed afterwards, SUPABASE_DB_URL never read.
"""
from __future__ import annotations

import json
import os
import re
import tempfile

from test_sql_behaviour import PostgresCase, REPO_ROOT

DRAFT = os.path.join(REPO_ROOT, "research", "commercial", "product_access.DRAFT.sql")
ENTITLEMENTS = os.path.join(REPO_ROOT, "entitlements_migration.sql")
BILLING = os.path.join(REPO_ROOT, "billing_migration.sql")
CASES = json.load(open(os.path.join(REPO_ROOT, "tests", "fixtures", "access-cases.json"), encoding="utf8"))

NEW = "00000000-0000-0000-0000-0000000000c1"
OTHER = "00000000-0000-0000-0000-0000000000c2"
BETA = "00000000-0000-0000-0000-0000000000b1"

STUBS = """
do $$ begin
  if not exists (select 1 from pg_roles where rolname = 'anon') then create role anon; end if;
  if not exists (select 1 from pg_roles where rolname = 'authenticated') then create role authenticated; end if;
  if not exists (select 1 from pg_roles where rolname = 'service_role') then create role service_role; end if;
end $$;
create schema auth;
create table auth.users (id uuid primary key);
create function auth.uid() returns uuid language sql stable as $$
  select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid
$$;
grant usage on schema auth to anon, authenticated, service_role;
grant execute on function auth.uid() to anon, authenticated, service_role;
grant usage on schema public to anon, authenticated, service_role;

create table public.profiles (
  id uuid primary key references auth.users(id),
  tier text not null default 'free',
  tier_expires_at timestamptz,
  stripe_customer_id text,
  is_admin boolean not null default false,
  beta_premium boolean not null default true
);
alter table public.profiles enable row level security;
create table public.events (id bigint primary key, name text, event_date date);
grant select on public.events to anon, authenticated;

create table public._series (fight_id bigint, at timestamptz, market_p_a numeric);
create view public.v_fight_chart_series as select fight_id, at, market_p_a from public._series;
create view public.v_fight_chart_books as select fight_id, 'BK'::text as book_name, at from public._series;
grant select on public.v_fight_chart_series, public.v_fight_chart_books to anon, authenticated;
"""

FIXTURES = f"""
insert into public.events (id, name, event_date) values (1, 'Card One', current_date + 3), (2, 'Card Two', current_date + 10);
insert into public._series values (10, now() - interval '1 hour', 0.55), (10, now() - interval '40 days', 0.6);
"""

BRIEF = """
insert into public.event_briefs (event_id, status, title, sample, body, sources, limitations, data_as_of, published_at)
values (1, 'published', 'Card One brief',
  '{"id":"s1","title":"Sample"}'::jsonb,
  '{"sections":[{"id":"s1","title":"Sample"},{"id":"s2","title":"Paid section","secret":"PAID-TEXT"}]}'::jsonb,
  '[{"name":"UFCStats"}]'::jsonb, '["A limit"]'::jsonb, now(), now());
insert into public.event_briefs (event_id, status, title, sample, body, sources, limitations, data_as_of)
values (2, 'draft', 'Card Two brief', '{}'::jsonb, '{"sections":[]}'::jsonb, '[{"name":"UFCStats"}]'::jsonb, '["A limit"]'::jsonb, now());
"""


class TestProductAccessDraft(PostgresCase):

    def setUp(self):
        self.db = "product_access"
        self.psql(f'drop database if exists "{self.db}"')
        self.psql(f'create database "{self.db}"')
        self.psql(STUBS, db=self.db)
        self.psql_file(ENTITLEMENTS, db=self.db)
        self.psql_file(BILLING, db=self.db)
        self.psql(FIXTURES, db=self.db)
        self.apply_draft()
        self._n = 0

    # -- helpers ------------------------------------------------------------
    def apply_draft(self):
        sql = open(DRAFT, encoding="utf8").read()
        with tempfile.NamedTemporaryFile("w", suffix=".sql", delete=False, dir=self.tmp) as fh:
            fh.write("SET cfl.product_access_apply = 'yes';\n" + sql)
            path = fh.name
        os.chmod(path, 0o644)
        try:
            self.psql_file(path, db=self.db)
        finally:
            os.unlink(path)

    def su(self, sql: str) -> str:
        return self.psql(sql, db=self.db)

    def as_user(self, uid, sql, expect_error=False):
        role = "authenticated" if uid else "anon"
        return self.psql(f"set role {role}; set request.jwt.claim.sub = '{uid or ''}'; {sql}",
                         db=self.db, expect_error=expect_error)

    def as_service(self, sql, expect_error=False):
        return self.psql(f"set role service_role; {sql}", db=self.db, expect_error=expect_error).splitlines()[-1]

    def member(self, uid=NEW, beta=False):
        self.su(f"insert into auth.users (id) values ('{uid}') on conflict do nothing; "
                f"insert into public.profiles (id, beta_premium) values ('{uid}', {str(beta).lower()}) "
                f"on conflict (id) do update set beta_premium = excluded.beta_premium")
        return uid

    def last(self, out: str) -> str:
        return out.splitlines()[-1]

    def has(self, uid, product) -> bool:
        return self.last(self.as_user(uid, f"select public.current_user_has_product('{product}')")) == "t"

    def brief_rows(self, uid, event_id=1) -> int:
        return int(self.last(self.as_user(uid, f"select count(*) from public.v_event_brief_full where event_id = {event_id}")))

    def sub(self, uid, sub_id, offer, status, until, cancel=False, event_at="now()"):
        until_sql = "null" if until is None else f"now() + interval '{until} days'"
        return self.as_service(
            f"select public.billing_apply_subscription('{uid}', '{sub_id}', 'cus_1', '{offer}', '{status}', "
            f"{until_sql}, {str(cancel).lower()}, {event_at})")

    # -- the draft itself ----------------------------------------------------
    def test_the_draft_refuses_without_the_session_flag(self):
        err = self.psql(open(DRAFT, encoding="utf8").read(), db=self.db, expect_error=True)
        self.assertIn("is a draft", err)

    def test_the_draft_applies_twice(self):
        self.apply_draft()

    def test_it_carries_nothing_that_hangs_the_supabase_tool_or_destroys_data(self):
        sql = re.sub(r"--[^\n]*", " ", open(DRAFT, encoding="utf8").read())
        self.assertNotRegex(sql, r"(?i)RAISE\s+NOTICE|DROP\s+TRIGGER\s+IF\s+EXISTS")
        self.assertNotRegex(sql, r"(?i)\bDROP\s+(TABLE|VIEW)\b|\bDELETE\s+FROM\b|\bTRUNCATE\b")
        self.assertFalse(os.path.exists(os.path.join(REPO_ROOT, "product_access.DRAFT.sql")),
                         "a copy of the draft sits at the repo root")

    # -- the shared cases: SQL must agree with access.js -----------------------
    def test_every_shared_case_agrees_with_access_js(self):
        for i, c in enumerate(CASES["cases"]):
            uid = f"00000000-0000-0000-0000-{i + 1:012d}"
            self.member(uid, beta=c["is_beta"])
            if c["trial_started_days_ago"] is not None:
                d = c["trial_started_days_ago"]
                self.su(f"insert into public.product_trials (user_id, started_at, expires_at) values "
                        f"('{uid}', now() - interval '{d} days', now() - interval '{d} days' + interval '14 days')")
            for j, s in enumerate(c["subscriptions"]):
                self.assertEqual(self.sub(uid, f"sub_{i}_{j}", s["offer"], s["status"],
                                          s["access_until_days"], s["cancel"]), "applied", c["name"])
            for j, p in enumerate(c["purchases"]):
                self.assertEqual(self.as_service(
                    f"select public.billing_record_event_purchase('{uid}', {p['event_id']}, 'cs_{i}_{j}', 'pi_{i}_{j}', 500, 'usd', 'cus_1')"),
                    "recorded", c["name"])
                if p["refunded"]:
                    self.assertEqual(self.as_service(f"select public.billing_refund_event_purchase('pi_{i}_{j}')"), "refunded")
            row = self.last(self.as_user(uid,
                "select has_market, has_fight, has_brief, public.current_user_can_read_brief(1), "
                "public.current_user_can_read_brief(2), entitlement = 'pro', trial_available from public.v_my_access"))
            got = dict(zip(["market", "fight", "brief", "brief_1", "brief_2", "pro", "trial_available"],
                           [v == "t" for v in row.split("|")]))
            self.assertEqual(got, c["expect"], c["name"])

    # -- the trial ------------------------------------------------------------
    def test_a_trial_starts_once_lasts_14_days_and_needs_no_card(self):
        uid = self.member()
        self.assertFalse(self.has(uid, "market"))
        out = self.last(self.as_user(uid, "select outcome, expires_at - started_at from public.start_trial()"))
        self.assertEqual(out, "started|14 days")
        self.assertTrue(self.has(uid, "market") and self.has(uid, "fight") and self.has(uid, "brief"))
        self.assertEqual(self.last(self.as_user(uid, "select entitlement from public.v_my_access")), "pro")
        first = self.last(self.as_user(uid, "select trial_expires_at from public.v_my_access"))
        again = self.last(self.as_user(uid, "select outcome, expires_at from public.start_trial()"))
        self.assertEqual(again, "already_used|" + first, "a second start moved the expiry date")
        self.assertEqual(self.su("select count(*) from public.product_trials"), "1")
        self.assertEqual(self.su("select count(*) from public.profiles where stripe_customer_id is not null"), "0",
                         "starting a trial created a billing account")

    def test_an_expired_trial_returns_the_account_to_free_with_nothing_running(self):
        uid = self.member()
        self.as_user(uid, "select * from public.start_trial()")
        # 15 days pass. Nothing is run against the account; only the clock moved.
        self.su("alter table public.product_trials drop constraint product_trials_is_14_days; "
                "update public.product_trials set started_at = started_at - interval '15 days', "
                "expires_at = expires_at - interval '15 days'")
        self.assertFalse(self.has(uid, "market"))
        self.assertFalse(self.has(uid, "fight"))
        self.assertFalse(self.has(uid, "brief"))
        self.assertEqual(self.last(self.as_user(uid, "select entitlement, trial_available from public.v_my_access")), "free|f")
        self.assertEqual(self.last(self.as_user(uid, "select outcome from public.start_trial()")), "already_used",
                         "an expired trial could be started again")
        self.assertFalse(self.has(uid, "fight"))

    def test_who_cannot_start_a_trial(self):
        self.as_user(None, "select * from public.start_trial()", expect_error=True)      # logged out
        beta = self.member(BETA, beta=True)
        self.assertEqual(self.last(self.as_user(beta, "select outcome from public.start_trial()")), "already_has_everything")
        cust = self.member(OTHER)
        self.sub(cust, "sub_x", "market_monthly", "canceled", -5)
        self.assertEqual(self.last(self.as_user(cust, "select outcome from public.start_trial()")), "already_a_customer")
        self.assertEqual(self.su("select count(*) from public.product_trials"), "0")

    def test_a_member_cannot_write_their_own_access(self):
        uid = self.member()
        for sql in (
            f"insert into public.product_trials (user_id, started_at, expires_at) values ('{uid}', now(), now() + interval '14 days')",
            "update public.product_trials set expires_at = now() + interval '900 days'",
            "truncate public.product_trials",
            f"insert into public.product_subscriptions (user_id, stripe_subscription_id, offer_id, products, status, access_until, last_event_at) "
            f"values ('{uid}', 'sub_fake', 'all_access_monthly', array['market','fight','brief'], 'active', now() + interval '900 days', now())",
            "truncate public.product_subscriptions",
            f"insert into public.event_purchases (user_id, event_id, stripe_checkout_session_id) values ('{uid}', 1, 'cs_fake')",
            f"select public.billing_apply_subscription('{uid}', 'sub_fake', 'cus', 'all_access_monthly', 'active', now() + interval '900 days', false, now())",
            f"select public.billing_record_event_purchase('{uid}', 1, 'cs_fake', 'pi', 500, 'usd', 'cus')",
            "select public.billing_refund_event_purchase('pi')",
            "select * from public.product_subscriptions",
            "select * from public.event_purchases",
            "select * from public.event_briefs",
        ):
            for who in (uid, None):
                self.as_user(who, sql, expect_error=True)
        self.assertFalse(self.has(uid, "market"))

    def test_a_trial_cannot_be_longer_than_14_days_even_for_the_table_owner(self):
        uid = self.member()
        self.psql(f"insert into public.product_trials (user_id, started_at, expires_at) values ('{uid}', now(), now() + interval '30 days')",
                  db=self.db, expect_error=True)

    # -- each purchase grants the right access --------------------------------
    def test_each_subscription_grants_exactly_its_products(self):
        self.su(BRIEF)
        for offer, market, fight, brief in (("market_monthly", True, False, False), ("fight_monthly", False, True, False),
                                            ("brief_monthly", False, False, True),
                                            ("all_access_monthly", True, True, True)):
            self._n += 1
            uid = self.member(f"00000000-0000-0000-0000-00000000aa0{self._n}")
            self.assertEqual(self.sub(uid, f"sub_{offer}", offer, "active", 30), "applied")
            self.assertEqual((self.has(uid, "market"), self.has(uid, "fight"), self.has(uid, "brief")),
                             (market, fight, brief), offer)
            self.assertEqual(self.brief_rows(uid), 1 if brief else 0, offer)
            self.assertEqual(self.last(self.as_user(uid, "select entitlement from public.v_my_access")),
                             "pro" if (market and fight and brief) else "free", offer)

    def test_the_stored_products_must_match_the_offer(self):
        # A row claiming more than its offer grants cannot exist, even written
        # by the table owner: the CHECK compares it with cfl_offer_products().
        uid = self.member()
        self.psql("insert into public.product_subscriptions (user_id, stripe_subscription_id, offer_id, products, status, access_until, last_event_at) "
                  f"values ('{uid}', 'sub_bad', 'fight_monthly', array['fight','brief'], 'active', now() + interval '30 days', now())",
                  db=self.db, expect_error=True)
        self.assertEqual(self.su("select public.cfl_offer_products('brief_monthly')"), "{brief}")
        self.assertEqual(self.su("select public.cfl_offer_products('all_access_monthly')"), "{market,fight,brief}")

    def test_an_offer_the_database_does_not_sell_grants_nothing(self):
        uid = self.member()
        self.assertEqual(self.sub(uid, "sub_u", "lifetime_everything", "active", 30), "rejected_unknown_offer")
        self.assertEqual(self.su("select count(*) from public.product_subscriptions"), "0")

    def test_cancelling_keeps_access_through_the_paid_period_then_ends(self):
        uid = self.member()
        self.sub(uid, "sub_c", "fight_monthly", "active", 20, event_at="now() - interval '3 hours'")
        self.sub(uid, "sub_c", "fight_monthly", "active", 20, cancel=True, event_at="now() - interval '2 hours'")
        self.assertTrue(self.has(uid, "fight"), "cancelling cut access before the paid period ended")
        self.assertEqual(self.last(self.as_user(uid, "select cancel_at_period_end, access_until > now() from public.v_my_subscriptions")), "t|t")
        # the period ends: Stripe sends `deleted`, the webhook writes no access
        self.sub(uid, "sub_c", "fight_monthly", "canceled", None, event_at="now() - interval '1 hour'")
        self.assertFalse(self.has(uid, "fight"))
        # and even if that last message never arrived, the date alone ends it
        self.sub(uid, "sub_d", "fight_monthly", "active", -1, cancel=True)
        self.assertFalse(self.has(uid, "fight"))

    # -- repeated and out-of-order payment events -------------------------------
    def test_a_repeated_subscription_event_changes_nothing(self):
        uid = self.member()
        for _ in range(3):
            self.assertEqual(self.sub(uid, "sub_r", "market_monthly", "active", 30,
                                      event_at="timestamptz '2026-12-01 00:00+00'"), "applied")
        self.assertEqual(self.su("select count(*) from public.product_subscriptions"), "1")

    def test_an_older_event_arriving_late_cannot_reopen_access(self):
        uid = self.member()
        self.sub(uid, "sub_o", "market_monthly", "canceled", None, event_at="timestamptz '2026-12-05 00:00+00'")
        self.assertEqual(self.sub(uid, "sub_o", "market_monthly", "active", 30,
                                  event_at="timestamptz '2026-12-01 00:00+00'"), "stale_ignored")
        self.assertFalse(self.has(uid, "market"))

    def test_a_subscription_cannot_be_moved_to_another_member(self):
        a, b = self.member(), self.member(OTHER)
        self.sub(a, "sub_m", "all_access_monthly", "active", 30)
        self.assertEqual(self.sub(b, "sub_m", "all_access_monthly", "active", 30), "rejected_user_mismatch")
        self.assertFalse(self.has(b, "market"))
        self.assertEqual(self.last(self.as_user(b, "select count(*) from public.v_my_subscriptions")), "0",
                         "one member can see another's subscription")

    # -- the single-event purchase ---------------------------------------------
    def test_a_single_event_purchase_opens_one_brief_and_is_not_a_subscription(self):
        self.su(BRIEF)
        uid = self.member()
        self.assertEqual(self.brief_rows(uid), 0)
        rec = "select public.billing_record_event_purchase('%s', 1, 'cs_1', 'pi_1', 500, 'usd', 'cus_9')" % uid
        self.assertEqual(self.as_service(rec), "recorded")
        self.assertEqual(self.as_service(rec), "duplicate")
        self.assertEqual(self.as_service(rec), "duplicate")
        self.assertEqual(self.su("select count(*) from public.event_purchases"), "1", "a repeated payment event duplicated the purchase")
        self.assertEqual(self.su("select count(*) from public.product_subscriptions"), "0", "a one-off purchase created a subscription")
        self.assertEqual(self.su("select count(*) from public.product_trials"), "0")
        self.assertFalse(self.has(uid, "brief"), "a one-off purchase granted the whole product")
        self.assertEqual(self.brief_rows(uid, 1), 1)
        self.assertEqual(self.last(self.as_user(uid, "select public.current_user_can_read_brief(2)")), "f")
        self.assertEqual(self.last(self.as_user(uid, "select entitlement from public.v_my_access")), "free")
        self.assertEqual(self.last(self.as_user(uid, "select event_name from public.v_my_event_purchases")), "Card One")
        self.assertEqual(self.as_service("select public.billing_refund_event_purchase('pi_1')"), "refunded")
        self.assertEqual(self.brief_rows(uid, 1), 0, "a refunded purchase still opens the brief")
        self.assertEqual(self.as_service(
            "select public.billing_record_event_purchase('%s', 999, 'cs_2', 'pi_2', 500, 'usd', null)" % uid), "rejected_unknown_event")

    # -- restricted content cannot be retrieved --------------------------------
    def test_the_full_brief_is_only_sent_to_someone_entitled(self):
        self.su(BRIEF)
        free, market_only, fight, trial = (self.member(), self.member(OTHER),
                                           self.member("00000000-0000-0000-0000-0000000000c3"),
                                           self.member("00000000-0000-0000-0000-0000000000c4"))
        fight_lab = self.member("00000000-0000-0000-0000-0000000000c5")
        self.sub(market_only, "sub_mk", "market_monthly", "active", 30)
        self.sub(fight, "sub_ft", "brief_monthly", "active", 30)
        self.sub(fight_lab, "sub_fl", "fight_monthly", "active", 30)
        self.assertEqual(self.brief_rows(fight_lab), 0, "Fight Lab Pro opened a brief")
        self.as_user(trial, "select * from public.start_trial()")
        self.assertEqual(self.brief_rows(None), 0, "a logged-out visitor read the full brief")
        self.assertEqual(self.brief_rows(free), 0, "a free member read the full brief")
        self.assertEqual(self.brief_rows(market_only), 0, "Market Lab Pro opened a brief")
        self.assertEqual(self.brief_rows(fight), 1)
        self.assertEqual(self.brief_rows(trial), 1)
        self.assertNotIn("PAID-TEXT", self.as_user(free, "select * from public.v_event_brief_index"),
                         "the free index leaks the paid text")
        self.assertNotIn("PAID-TEXT", self.as_user(None, "select * from public.v_event_brief_full"))
        self.assertIn("PAID-TEXT", self.as_user(fight, "select body from public.v_event_brief_full"))

    def test_everyone_sees_the_sample_sources_and_limits_and_nobody_sees_a_draft(self):
        self.su(BRIEF)
        row = self.last(self.as_user(None,
            "select title, sample->>'title', sources->0->>'name', limitations->>0, can_read, "
            "jsonb_array_length(section_titles) from public.v_event_brief_index"))
        self.assertEqual(row, "Card One brief|Sample|UFCStats|A limit|f|2")
        fight = self.member()
        self.sub(fight, "sub_ft", "all_access_monthly", "active", 30)
        self.assertEqual(self.last(self.as_user(fight, "select count(*) from public.v_event_brief_index")), "1", "a draft is listed")
        self.assertEqual(self.brief_rows(fight, 2), 0, "a draft brief was readable")

    def test_a_brief_cannot_be_published_without_sources_and_limitations(self):
        for cols in ("'[]'::jsonb, '[\"x\"]'::jsonb", "'[{\"name\":\"UFCStats\"}]'::jsonb, '[]'::jsonb"):
            self.psql("insert into public.event_briefs (event_id, title, sample, body, sources, limitations, data_as_of) "
                      f"values (1, 't', '{{}}'::jsonb, '{{}}'::jsonb, {cols}, now())", db=self.db, expect_error=True)

    # -- Market Intelligence ----------------------------------------------------
    def test_market_history_older_than_14_days_needs_the_market_product(self):
        free, market, fight = self.member(), self.member(OTHER), self.member("00000000-0000-0000-0000-0000000000c3")
        brief = self.member("00000000-0000-0000-0000-0000000000c4")
        self.sub(market, "sub_mk", "market_monthly", "active", 30)
        self.sub(fight, "sub_ft", "fight_monthly", "active", 30)
        self.sub(brief, "sub_br", "brief_monthly", "active", 30)
        for view in ("v_market_fight_chart_series", "v_market_fight_chart_books"):
            count = lambda uid: int(self.last(self.as_user(uid, f"select count(*) from public.{view}")))
            self.assertEqual(count(None), 1, view + ": logged out should see the recent row only")
            self.assertEqual(count(free), 1, view)
            self.assertEqual(count(fight), 1, view + ": Fight Lab Pro opened market history")
            self.assertEqual(count(brief), 1, view + ": the Intelligence Brief opened market history")
            self.assertEqual(count(market), 2, view)
        # drawn, not switched on: the ungated view still answers everybody
        self.assertEqual(int(self.last(self.as_user(free, "select count(*) from public.v_fight_chart_series"))), 2)

    # -- beta ------------------------------------------------------------------
    def test_new_accounts_start_free_and_existing_beta_accounts_keep_everything(self):
        self.su(f"insert into auth.users (id) values ('{NEW}'); insert into public.profiles (id) values ('{NEW}')")
        self.assertEqual(self.su(f"select beta_premium from public.profiles where id = '{NEW}'"), "f")
        beta = self.member(BETA, beta=True)
        self.assertTrue(self.has(beta, "market") and self.has(beta, "fight") and self.has(beta, "brief"))
        self.assertEqual(self.last(self.as_user(beta, "select entitlement from public.v_my_billing")), "pro")

    def test_the_account_page_view_follows_the_subscription(self):
        uid = self.member()
        self.sub(uid, "sub_b", "all_access_monthly", "active", 12, cancel=True)
        self.assertEqual(self.last(self.as_user(uid,
            "select entitlement, subscription_status, cancel_at_period_end, current_period_end > now(), has_billing_account, is_beta "
            "from public.v_my_billing")), "pro|active|t|t|t|f")
