#!/usr/bin/env node
/* ==========================================================================
   tests/browser/membership-preview.walk.js — click through the membership
   preview in a real browser and check what a member would see.

   PLAIN ENGLISH: builds the preview (the real pages on a pretend backend),
   opens it in Chromium, and does what a new visitor would do: read the
   sample, sign up, start the trial, let it run out, buy each thing, cancel.
   After every step it reads the page and checks the member was told the
   truth and given exactly what they should have.

   WHAT THIS PROVES: the pages, the wording and the shared rules (access.js,
   billing-lifecycle.js) behave. WHAT IT DOES NOT: that the database enforces
   them (tests/test_product_access_sql.py does, on a real Postgres), or
   anything about Stripe itself (no keys exist; see the PR).

   Needs Playwright with Chromium. Not part of the default suite.
   Run:   node tests/browser/membership-preview.walk.js [screenshotDir]
   ========================================================================== */
'use strict';
const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFileSync } = require('child_process');
const { chromium } = require('playwright');

const SHOTS = process.argv[2] ? path.resolve(process.argv[2]) : null;
let pass = 0, fail = 0;
async function t(name, fn) {
  try { await fn(); pass++; console.log('  ✓ ' + name); }
  catch (e) { fail++; console.log('  ✗ ' + name + '\n      ' + String(e.message).split('\n')[0]); }
}
function ok(c, m) { if (!c) throw new Error(m); }

(async () => {
  const dist = fs.mkdtempSync(path.join(os.tmpdir(), 'cfl-preview-'));
  execFileSync('node', [path.join(__dirname, '..', '..', 'tools/preview/build-preview.js'), dist], { stdio: 'pipe' });
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1180, height: 900 }, deviceScaleFactor: SHOTS ? 2 : 1 });
  const errors = [];
  page.on('pageerror', e => errors.push(String(e.message)));
  // The preview must not need the network at all.
  const remote = [];
  await page.route('**/*', r => { const u = r.request().url(); if (/^https?:/.test(u)) { remote.push(u); return r.abort(); } return r.continue(); });
  await page.goto('file://' + path.join(dist, 'index.html'));

  const f = () => page.frameLocator('#stage iframe');
  const go = async to => { await page.evaluate(x => window.__simShow(x), to); };
  const days = async n => { await page.click('[data-days="' + n + '"]'); };
  const text = async sel => (await f().locator(sel).innerText()).replace(/\s+/g, ' ');
  const shot = async name => { if (SHOTS) { fs.mkdirSync(SHOTS, { recursive: true }); await page.screenshot({ path: path.join(SHOTS, name + '.png') }); } };
  const product = async p => f().locator('.mem-product[data-product="' + p + '"]').getAttribute('data-has');
  const sim = fn => page.evaluate(fn);
  const signUp = async email => {
    await go('/signup.html?trial=1');
    await f().locator('#email').fill(email);
    await f().locator('#password').fill('correct horse battery');
    await f().locator('#submitBtn').click();
    await f().locator('#memStatus').waitFor();
  };
  const startTrial = async () => { await f().locator('#startTrialBtn').click(); await f().locator('#trialEnds').waitFor(); };
  const payFromAccount = async offer => {
    await go('/account.html');
    await f().locator('button[data-offer="' + offer + '"]').click();
    await page.locator('#payGo').click();
    await f().locator('#memStatus').waitFor();
  };
  const fresh = async email => { await page.click('#reset'); await signUp(email); };
  const sections = async () => f().locator('.brief-section').count();

  console.log('\na visitor who has not signed up');

  await t('the pricing page shows four offers, each marked as a proposal, and says which ones renew', async () => {
    await f().locator('[data-offer-price="market_monthly"]').waitFor();
    for (const [id, want] of [['market_monthly', '$7 / month (proposed)'], ['fight_monthly', '$12 / month (proposed)'],
                              ['all_access_monthly', '$15 / month (proposed)'], ['event_brief', '$5 once (proposed)']]) {
      const got = (await f().locator('[data-offer-price="' + id + '"]').first().innerText()).trim();
      ok(got === want, id + ' reads "' + got + '"');
    }
    ok(/Does not renew/.test(await f().locator('[data-offer-billing="event_brief"]').first().innerText()), 'the single brief does not say it does not renew');
    ok(/Create account and start trial/.test(await text('#trialCta')), 'no trial call to action');
    await shot('01-pricing');
  });

  await t('a visitor can read the free sample, the sources and the limits — and nothing else', async () => {
    await go('/brief.html?event=9001');
    await f().locator('#paywall').waitFor();
    ok(await sections() === 1, 'a visitor sees ' + await sections() + ' fight sections, not just the sample');
    ok(/Where the numbers come from/i.test(await text('.brief-foot')) && /UFCStats/.test(await text('.brief-foot')), 'sources are hidden');
    ok(/not betting advice/.test(await text('#limits')), 'limitations are hidden');
    ok(/Published|published/.test(await text('#briefMeta')), 'no publication time');
    const body = await f().locator('body').innerText();
    ok(body.indexOf('Riley Fixture lands') === -1, 'a locked fight\'s numbers reached the page');
    await shot('02-brief-locked');
  });

  await t('the pretend database hands the locked part of a brief to nobody who may not read it', async () => {
    const r = await sim(() => window.SIM.handle('query', { table: 'v_event_brief_full', op: 'select', filters: [['event_id', 9001]], one: 'maybe' }));
    ok(r.data === null, 'the full brief was returned to a signed-out visitor');
  });

  console.log('\nthe trial');

  await t('signing up lands on the member page, with the trial offered and nothing started', async () => {
    await signUp('new.member@example.com');
    ok(/Free account/.test(await text('#memStatus')), 'a new account is not free');
    ok(await product('market') === 'no' && await product('fight') === 'no', 'a new account already has a product');
    ok(await f().locator('#welcomeCard').isVisible(), 'the trial is not offered');
    await shot('03-welcome');
  });

  await t('starting the trial gives both products, shows the end date, and asks for no card', async () => {
    await startTrial();
    ok(await product('market') === 'yes' && await product('fight') === 'yes', 'the trial did not grant both products');
    ok((await text('#trialEnds')) === 'December 21, 2026', 'trial ends on ' + await text('#trialEnds') + ', not 14 days on');
    ok(/No card is on file/.test(await text('#memStatus')), 'the page does not say no card is on file');
    ok(/14 days left/.test(await text('#memStatus')), 'days left is wrong');
    ok(!(await f().locator('#welcomeCard').isVisible()), 'the trial is still offered');
    ok(/None\. Nothing renews/.test(await text('#subList')), 'a trial looks like a subscription');
    await shot('04-trial-running');
    await go('/brief.html?event=9001');
    await f().locator('.brief-section').nth(2).waitFor();
    ok(await sections() === 3, 'the trial does not open the whole brief');
    ok(await f().locator('#paywall').count() === 0, 'a trial member still sees the paywall');
    await shot('05-brief-open');
  });

  await t('one trial per account: a second start is refused', async () => {
    const r = await sim(() => window.SIM.handle('rpc', { name: 'start_trial', args: {} }));
    ok(r.data[0].outcome === 'already_used', 'second start: ' + r.data[0].outcome);
  });

  await t('on day 13 the trial is still on; on day 15 the account is free again and was not charged', async () => {
    await days(7); await days(1); await days(1); await days(1); await days(1); await days(1); await days(1);   // day 13
    await go('/account.html'); await f().locator('#trialEnds').waitFor();
    ok(await product('fight') === 'yes', 'the trial ended early');
    ok(/1 day left/.test(await text('#memStatus')), 'day 13 does not read "1 day left"');
    await days(1); await days(1);                                                                              // day 15
    await f().locator('#memStatus').waitFor();
    ok(await product('market') === 'no' && await product('fight') === 'no', 'access outlived the trial');
    ok(/Your trial ended on December 21, 2026\. Nothing was charged/.test(await text('#memStatus')), 'the page does not say the trial ended without a charge');
    ok(!(await f().locator('#welcomeCard').isVisible()), 'a second trial is offered');
    await shot('06-trial-over');
    await go('/brief.html?event=9001'); await f().locator('#paywall').waitFor();
    ok(await sections() === 1, 'the brief stayed open after the trial');
    ok(await f().locator('#paywallTrial').count() === 0, 'the paywall offers a trial that has been used');
    await go('/pricing.html'); await f().locator('#trialCta').waitFor();
    ok(/Trial used/.test(await text('#trialCta')), 'pricing still offers the trial');
  });

  console.log('\nbuying');

  await t('a single-event brief: one payment, that brief only, and no subscription', async () => {
    await go('/brief.html?event=9001'); await f().locator('#paywall').waitFor();
    await f().locator('button[data-offer="event_brief"]').click();
    await page.locator('#payGo').waitFor();
    ok(/One payment\. Does not renew\. No subscription is created\./.test(await page.locator('#pay').innerText()), 'the payment page does not say it is one payment');
    await shot('07-pay-once');
    await page.locator('#payGo').click();
    await f().locator('.brief-section').nth(2).waitFor();
    ok(await sections() === 3, 'the bought brief is not open');
    await go('/brief.html?event=9002'); await f().locator('#paywall').waitFor();
    ok(await sections() === 1, 'buying one brief opened another');
    await go('/account.html'); await f().locator('#buyList').waitFor();
    ok(/One payment · does not renew/.test(await text('#buyList')), 'the purchase is not labelled as one payment');
    ok(/None\. Nothing renews/.test(await text('#subList')), 'a one-time purchase created a subscription');
    ok(await product('fight') === 'no' && await product('market') === 'no', 'a one-time purchase granted a product');
    ok(await sim(() => window.SIM.db.subs.length) === 0, 'a subscription row exists');
    await shot('08-bought-once');
  });

  await t('the same payment event arriving twice does not make a second purchase', async () => {
    await page.click('#redeliver');
    ok(await sim(() => window.SIM.db.purchases.length) === 1, 'the purchase was duplicated');
    await days(30); await days(30);
    await go('/brief.html?event=9001'); await f().locator('.brief-section').nth(2).waitFor();
    ok(await sections() === 3, 'a bought brief stopped being readable');
  });

  await t('Market Intelligence alone grants the market product and not the briefs', async () => {
    await fresh('market@example.com');
    await payFromAccount('market_monthly');
    ok(await product('market') === 'yes' && await product('fight') === 'no', 'Market Intelligence granted the wrong products');
    ok(/Monthly subscription/.test(await text('#subList')) && /Renews on January 6, 2027/.test(await text('#subList')), 'the subscription is not shown as renewing');
    await go('/brief.html?event=9001'); await f().locator('#paywall').waitFor();
    ok(await sections() === 1, 'Market Intelligence opened a brief');
  });

  await t('Fight Intelligence alone grants every brief and not the market product', async () => {
    await fresh('fight@example.com');
    await payFromAccount('fight_monthly');
    ok(await product('fight') === 'yes' && await product('market') === 'no', 'Fight Intelligence granted the wrong products');
    for (const [id, n] of [[9001, 3], [9002, 2]]) {
      await go('/brief.html?event=' + id); await f().locator('.brief-section').nth(n - 1).waitFor();
      ok(await f().locator('#paywall').count() === 0, 'a Fight Intelligence member sees a paywall on ' + id);
    }
    await shot('09-fight-member');
  });

  await t('All Access grants both, and the same event twice does not make two subscriptions', async () => {
    await fresh('all@example.com');
    await payFromAccount('all_access_monthly');
    ok(await product('fight') === 'yes' && await product('market') === 'yes', 'All Access did not grant both');
    ok(/All Access/.test(await text('#memStatus')), 'the member page does not say All Access');
    await page.click('#redeliver');
    ok(await sim(() => window.SIM.db.subs.length) === 1, 'the subscription was duplicated');
    ok(await f().locator('button[data-offer="all_access_monthly"]').isVisible() === false, 'a member is offered what they already pay for');
  });

  console.log('\ncancelling and failed payments');

  await t('cancelling keeps access to the end of the paid month, then stops, and never renews', async () => {
    await f().locator('#manageBillingBtn').click();
    await page.locator('[data-act="cancel"]').click();
    await shot('10-portal');
    await page.locator('#portalBack').click();
    await f().locator('#subList').waitFor();
    ok(/Cancelled\. Access until January 6, 2027/.test(await text('#subList')), 'the page does not say when cancelled access ends');
    ok(await product('fight') === 'yes', 'cancelling cut access at once');
    await shot('11-cancelled');
    await days(14); await days(14);                       // day 28: still paid for
    await f().locator('#memStatus').waitFor();
    ok(await product('fight') === 'yes' && await product('market') === 'yes', 'access ended before the paid period did');
    await days(7);                                        // day 35: period over
    await f().locator('#memStatus').waitFor();
    ok(await product('fight') === 'no' && await product('market') === 'no', 'access outlived a cancelled subscription');
    ok(/Ended\./.test(await text('#subList')), 'an ended subscription does not say so');
    await days(30);
    ok(await sim(() => window.SIM.db.subs.every(s => !s.access_until)), 'a cancelled subscription renewed');
  });

  await t('an uncancelled subscription renews; a failed payment keeps access to the end of the period only', async () => {
    await fresh('renew@example.com');
    await payFromAccount('fight_monthly');
    await days(30); await days(7);
    await f().locator('#memStatus').waitFor();
    ok(await product('fight') === 'yes', 'a subscription did not renew');
    await f().locator('#manageBillingBtn').click();
    await page.locator('[data-act="fail"]').click();
    await page.locator('#portalBack').click();
    await f().locator('#memStatus').waitFor();
    ok(await product('fight') === 'yes', 'one failed payment cut a member off');
    ok(/Payment failed/i.test(await text('#memStatus')), 'the page does not say the payment failed');
    await days(30);
    await f().locator('#memStatus').waitFor();
    ok(await product('fight') === 'no', 'an unpaid subscription kept access past its period');
  });

  await t('someone who buys during the trial is told they are a subscriber, and keeps the rest of the trial', async () => {
    await fresh('both@example.com');
    await startTrial();
    await payFromAccount('market_monthly');
    ok(/Market Intelligence/.test(await text('.mem-head')), 'the headline is not the product they bought');
    ok(/Subscribed/i.test(await text('.mem-product[data-product="market"]')), 'market does not read as subscribed');
    ok(/Trial/i.test(await text('.mem-product[data-product="fight"]')), 'fight does not read as on trial');
    await days(14); await days(1);
    await f().locator('#memStatus').waitFor();
    ok(await product('market') === 'yes' && await product('fight') === 'no', 'the trial ending changed the paid product, or outlived itself');
  });

  console.log('\nthe preview itself');

  await t('it needs no network and throws no script errors', async () => {
    ok(remote.length === 0, 'the preview asked for ' + remote[0]);
    ok(errors.length === 0, 'script error: ' + errors[0]);
  });

  await browser.close();
  fs.rmSync(dist, { recursive: true, force: true });
  console.log('\n  ' + pass + ' passed' + (fail ? ', ' + fail + ' FAILED' : '') + ' — the member is told the truth at every step.\n');
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
