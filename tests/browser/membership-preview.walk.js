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

   Every scenario's result is also written to tools/preview/last-walk-results.json
   (pass or fail, one row each), so the outcome can be read without re-running.

   Needs Playwright with Chromium. Not part of the default suite.
   Run:   node tests/browser/membership-preview.walk.js [screenshotDir]
   If the Playwright you have cannot find its own browser, point it at one:
          CFL_CHROMIUM=/path/to/chromium node tests/browser/membership-preview.walk.js
   ========================================================================== */
'use strict';
const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFileSync } = require('child_process');
const { chromium } = require('playwright');

const SHOTS = process.argv[2] ? path.resolve(process.argv[2]) : null;
const RESULTS_FILE = path.join(__dirname, '..', '..', 'tools', 'preview', 'last-walk-results.json');
let pass = 0, fail = 0, group = '';
const results = [];
function section(name) { group = name; console.log('\n' + name); }
async function t(name, fn) {
  try { await fn(); pass++; results.push({ group, scenario: name, result: 'pass' }); console.log('  ✓ ' + name); }
  catch (e) {
    fail++;
    const why = String(e.message).split('\n')[0];
    results.push({ group, scenario: name, result: 'fail', detail: why });
    console.log('  ✗ ' + name + '\n      ' + why);
  }
}
function ok(c, m) { if (!c) throw new Error(m); }

(async () => {
  const dist = fs.mkdtempSync(path.join(os.tmpdir(), 'cfl-preview-'));
  execFileSync('node', [path.join(__dirname, '..', '..', 'tools/preview/build-preview.js'), dist], { stdio: 'pipe' });
  const browser = await chromium.launch(process.env.CFL_CHROMIUM ? { executablePath: process.env.CFL_CHROMIUM } : {});
  const errors = [];
  const remote = [];
  // `page` is swapped for a phone-sized one near the end; every helper reads it.
  let page;
  const open = async viewport => {
    const pg = await browser.newPage({ viewport, deviceScaleFactor: SHOTS ? 2 : 1 });
    pg.on('pageerror', e => errors.push(String(e.message)));
    // The preview must not need the network at all.
    await pg.route('**/*', r => { const u = r.request().url(); if (/^https?:/.test(u)) { remote.push(u); return r.abort(); } return r.continue(); });
    await pg.goto('file://' + path.join(dist, 'index.html'));
    return pg;
  };
  page = await open({ width: 1180, height: 900 });

  const f = () => page.frameLocator('#stage iframe');
  const go = async to => { await page.evaluate(x => window.__simShow(x), to); };
  const days = async n => { await page.click('[data-days="' + n + '"]'); };
  const text = async sel => (await f().locator(sel).innerText()).replace(/\s+/g, ' ');
  const shot = async name => { if (SHOTS) { fs.mkdirSync(SHOTS, { recursive: true }); await page.screenshot({ path: path.join(SHOTS, name + '.png') }); } };
  const product = async p => f().locator('.mem-product[data-product="' + p + '"]').getAttribute('data-has');
  const held = async () => { await f().locator('#memStatus').waitFor(); return [await product('market'), await product('fight'), await product('brief')].join(','); };
  const sim = (fn, arg) => page.evaluate(fn, arg);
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
  // What the pretend database hands the signed-in member. 9001 has three
  // fights; a reader who may not read it gets no body at all.
  const briefBody = id => sim(x => window.SIM.handle('query', { table: 'v_event_brief_full', op: 'select', filters: [['event_id', x]], one: 'maybe' }).data !== null, id);
  // Market history through the GATED view: 1 row (the last 14 days) for
  // everyone, 2 rows (including the 40-day-old one) with the market product.
  const historyRows = () => sim(() => window.SIM.handle('query', { table: 'v_market_fight_chart_series', op: 'select', filters: [] }).data.length);
  const briefLocked = async id => { await go('/brief.html?event=' + id); await f().locator('#paywall').waitFor(); return await sections() === 1; };
  const briefOpen = async (id, n) => { await go('/brief.html?event=' + id); await f().locator('.brief-section').nth(n - 1).waitFor(); return await f().locator('#paywall').count() === 0; };
  const subId = () => sim(() => window.SIM.db.subs[window.SIM.db.subs.length - 1].stripe_subscription_id);
  const portal = async act => {
    await go('/account.html'); await f().locator('#manageBillingBtn').click();
    await page.locator('[data-act="' + act + '"]').click();
    await page.locator('#portalBack').click();
    await f().locator('#memStatus').waitFor();
  };

  section('a visitor who has not signed up');

  await t('pricing: five offers, each marked as a proposal, and it says which ones renew', async () => {
    await f().locator('[data-offer-price="market_monthly"]').waitFor();
    for (const [id, want] of [['market_monthly', '$7.99 / month (proposed)'], ['fight_monthly', '$9.99 / month (proposed)'],
                              ['brief_monthly', '$14.99 / month (proposed)'], ['all_access_monthly', '$24.99 / month (proposed)'],
                              ['event_brief', '$5 once (proposed)']]) {
      const got = (await f().locator('[data-offer-price="' + id + '"]').first().innerText()).trim();
      ok(got === want, id + ' reads "' + got + '"');
    }
    ok(/Does not renew/.test(await f().locator('[data-offer-billing="event_brief"]').first().innerText()), 'the single brief does not say it does not renew');
    ok(/Create account and start trial/.test(await text('#trialCta')), 'no trial call to action');
    await shot('01-pricing');
  });

  await t('pricing: Fight Lab Pro is "not on sale yet" with no buy button, even in the preview', async () => {
    const card = f().locator('[data-offer-card="fight_monthly"]');
    ok(/Not on sale yet — nothing paid-only is built/.test(await card.innerText()), 'the card does not say it is not on sale');
    ok(await card.locator('button').count() === 0, 'Fight Lab Pro has a buy button');
    for (const id of ['market_monthly', 'brief_monthly', 'all_access_monthly']) {
      ok(await f().locator('button[data-offer="' + id + '"]').isEnabled(), id + ' cannot be bought in the preview');
    }
    const r = await sim(() => window.SIM.handle('fn', { name: 'stripe-checkout', body: { offer: 'fight_monthly' } }));
    ok(r.data === null || r.data.error !== undefined, 'the pretend checkout would sell Fight Lab Pro');
  });

  await t('pricing: features are only what is built; the rest sits under "Not available yet"', async () => {
    const want = await sim(() => window.cflEntitlements.PRODUCTS.map(p => ({ key: p.key, now: p.includes, later: window.cflEntitlements.notYet(p.key).map(c => c.text) })));
    for (const p of want) {
      const feats = f().locator('ul[data-features="' + p.key + '"] li');
      const got = (await feats.allInnerTexts()).map(x => x.trim());
      ok(JSON.stringify(got) === JSON.stringify(p.now), p.key + ' features read ' + JSON.stringify(got));
      const notYet = await f().locator('[data-not-yet="' + p.key + '"]').innerText();
      ok(/Not available yet/.test(notYet), p.key + ' has no "Not available yet" list');
      p.later.forEach(x => ok(notYet.indexOf(x) !== -1, p.key + ' does not list "' + x + '" as not available'));
    }
    ok(/open to everyone today/.test(await text('[data-free-today="market"]')), 'the market card does not say its history is open to everyone today');
    ok(/first issue has not been sent yet/.test(await text('#freeList')), 'the free list claims an email that has not been sent');
  });

  await t('signed out: a brief shows the free sample, the sources and the limits, then the paywall', async () => {
    await go('/brief.html?event=9001');
    await f().locator('#paywall').waitFor();
    ok(await sections() === 1, 'a visitor sees ' + await sections() + ' fight sections, not just the sample');
    ok(/Where the numbers come from/i.test(await text('.brief-foot')) && /UFCStats/.test(await text('.brief-foot')), 'sources are hidden');
    ok(/not betting advice/.test(await text('#limits')), 'limitations are hidden');
    ok(/Published|published/.test(await text('#briefMeta')), 'no publication time');
    const body = await f().locator('body').innerText();
    ok(body.indexOf('Riley Fixture lands') === -1, 'a locked fight\'s numbers reached the page');
    const wall = await text('#paywall');
    ok(/This brief only/.test(wall) && /Intelligence Brief/.test(wall) && /All Access/.test(wall), 'the paywall does not offer the three ways to read it');
    ok(!/Fight Lab Pro/.test(wall) && await f().locator('#paywall button[data-offer="fight_monthly"]').count() === 0, 'the paywall offers Fight Lab Pro, which does not open a brief');
    await shot('02-brief-locked');
  });

  await t('signed out: the pretend database hands over no locked brief and no old market history', async () => {
    ok(await briefBody(9001) === false, 'the full brief was returned to a signed-out visitor');
    ok(await historyRows() === 1, 'a signed-out visitor got market history older than 14 days through the gated view');
  });

  section('the trial');

  await t('signing up lands on the member page, with the trial offered and nothing started', async () => {
    await signUp('new.member@example.com');
    ok(/Free account/.test(await text('#memStatus')), 'a new account is not free');
    ok(await held() === 'no,no,no', 'a new account already has a product: ' + await held());
    ok(await f().locator('#welcomeCard').isVisible(), 'the trial is not offered');
    await shot('03-welcome');
  });

  await t('trial start: all three products, the end date shown, and no card asked for', async () => {
    await startTrial();
    ok(await held() === 'yes,yes,yes', 'the trial did not grant all three products: ' + await held());
    ok((await text('#trialEnds')) === 'December 21, 2026', 'trial ends on ' + await text('#trialEnds') + ', not 14 days on');
    ok(/No card is on file/.test(await text('#memStatus')), 'the page does not say no card is on file');
    ok(/14 days left/.test(await text('#memStatus')), 'days left is wrong');
    ok(!(await f().locator('#welcomeCard').isVisible()), 'the trial is still offered');
    ok(/None\. Nothing renews/.test(await text('#subList')), 'a trial looks like a subscription');
    ok(await historyRows() === 2, 'the trial does not open older market history');
    await shot('04-trial-running');
    ok(await briefOpen(9001, 3) && await sections() === 3, 'the trial does not open the whole brief');
    await shot('05-brief-open');
  });

  await t('one trial per account: a second start is refused', async () => {
    const r = await sim(() => window.SIM.handle('rpc', { name: 'start_trial', args: {} }));
    ok(r.data[0].outcome === 'already_used', 'second start: ' + r.data[0].outcome);
  });

  await t('trial day 13: still on, and the page says 1 day left', async () => {
    await days(7); await days(1); await days(1); await days(1); await days(1); await days(1); await days(1);   // day 13
    await go('/account.html'); await f().locator('#trialEnds').waitFor();
    ok(await held() === 'yes,yes,yes', 'the trial ended early: ' + await held());
    ok(/1 day left/.test(await text('#memStatus')), 'day 13 does not read "1 day left"');
  });

  await t('trial day 15: back to free, nothing charged, no second trial offered', async () => {
    await days(1); await days(1);                                                                              // day 15
    ok(await held() === 'no,no,no', 'access outlived the trial: ' + await held());
    ok(/Your trial ended on December 21, 2026\. Nothing was charged/.test(await text('#memStatus')), 'the page does not say the trial ended without a charge');
    ok(!(await f().locator('#welcomeCard').isVisible()), 'a second trial is offered');
    ok(await sim(() => window.SIM.db.subs.length === 0 && Object.keys(window.SIM.db.customers).length === 0), 'the trial left a subscription or a billing account behind');
    ok(await historyRows() === 1, 'older market history stayed open after the trial');
    await shot('06-trial-over');
    ok(await briefLocked(9001), 'the brief stayed open after the trial');
    ok(await f().locator('#paywallTrial').count() === 0, 'the paywall offers a trial that has been used');
    await go('/pricing.html'); await f().locator('#trialCta').waitFor();
    ok(/Trial used/.test(await text('#trialCta')), 'pricing still offers the trial');
  });

  section('buying one event');

  await t('single-event brief: one payment, that brief only, and no subscription', async () => {
    await go('/brief.html?event=9001'); await f().locator('#paywall').waitFor();
    await f().locator('button[data-offer="event_brief"]').click();
    await page.locator('#payGo').waitFor();
    ok(/One payment\. Does not renew\. No subscription is created\./.test(await page.locator('#pay').innerText()), 'the payment page does not say it is one payment');
    await shot('07-pay-once');
    await page.locator('#payGo').click();
    await f().locator('.brief-section').nth(2).waitFor();
    ok(await sections() === 3, 'the bought brief is not open');
    ok(await briefLocked(9002), 'buying one brief opened another');
    await go('/account.html'); await f().locator('#buyList').waitFor();
    ok(/One payment · does not renew/.test(await text('#buyList')), 'the purchase is not labelled as one payment');
    ok(/None\. Nothing renews/.test(await text('#subList')), 'a one-time purchase created a subscription');
    ok(await held() === 'no,no,no', 'a one-time purchase granted a product: ' + await held());
    ok(await sim(() => window.SIM.db.subs.length) === 0, 'a subscription row exists');
    await shot('08-bought-once');
  });

  await t('duplicate payment event (one-time): no second purchase, and the brief stays readable', async () => {
    await page.click('#redeliver');
    ok(await sim(() => window.SIM.db.purchases.length) === 1, 'the purchase was duplicated');
    await days(30); await days(30);
    ok(await briefOpen(9001, 3) && await sections() === 3, 'a bought brief stopped being readable');
  });

  section('buying each subscription');

  await t('Market Lab Pro: older market history opens; no brief; nothing else', async () => {
    await fresh('market@example.com');
    await payFromAccount('market_monthly');
    ok(await held() === 'yes,no,no', 'Market Lab Pro granted ' + await held());
    ok(/Monthly subscription/.test(await text('#subList')) && /Renews on January 6, 2027/.test(await text('#subList')), 'the subscription is not shown as renewing');
    ok(await historyRows() === 2, 'Market Lab Pro did not open market history older than 14 days');
    ok(await briefBody(9001) === false && await briefLocked(9001), 'Market Lab Pro opened a brief');
  });

  await t('Fight Lab Pro: cannot be bought; a hand-made subscription opens no brief and no market history', async () => {
    await fresh('fight@example.com');
    const row = f().locator('[data-buy-row="fight_monthly"]');
    ok(/Not on sale yet — nothing paid-only is built/.test(await row.innerText()), 'the member page does not say Fight Lab Pro is not on sale');
    ok(await row.locator('button').count() === 0, 'the member page has a Fight Lab Pro buy button');
    const refused = await sim(() => window.SIM.handle('fn', { name: 'stripe-checkout', body: { offer: 'fight_monthly' } }));
    ok(refused.data && refused.data.error === 'not_on_sale', 'the pretend checkout answered ' + JSON.stringify(refused.data));
    // What the product key would grant if a subscription existed (made by
    // hand, the only way one can exist): the fight product, and nothing to read.
    await sim(() => window.SIM.pay({ offer: 'fight_monthly' }));
    await go('/account.html');
    ok(await held() === 'no,yes,no', 'a Fight Lab Pro subscription granted ' + await held());
    ok(await historyRows() === 1, 'Fight Lab Pro opened market history');
    ok(await briefBody(9001) === false && await briefLocked(9001), 'Fight Lab Pro opened a brief');
  });

  await t('Intelligence Brief: every brief opens; older market history does not', async () => {
    await fresh('brief@example.com');
    await payFromAccount('brief_monthly');
    ok(await held() === 'no,no,yes', 'the Intelligence Brief granted ' + await held());
    for (const [id, n] of [[9001, 3], [9002, 2]]) ok(await briefOpen(id, n), 'an Intelligence Brief member sees a paywall on ' + id);
    ok(await historyRows() === 1, 'the Intelligence Brief opened market history older than 14 days');
    await shot('09-brief-member');
  });

  await t('All Access: all three products, every brief, older market history', async () => {
    await fresh('all@example.com');
    await payFromAccount('all_access_monthly');
    ok(await held() === 'yes,yes,yes', 'All Access granted ' + await held());
    ok(/All Access/.test(await text('#memStatus')), 'the member page does not say All Access');
    ok(await historyRows() === 2, 'All Access did not open older market history');
    ok(await briefOpen(9002, 2), 'All Access did not open a brief');
    await go('/account.html'); await f().locator('#memStatus').waitFor();
    ok(await f().locator('button[data-offer="all_access_monthly"]').isVisible() === false, 'a member is offered what they already pay for');
  });

  await t('duplicate payment event (subscription): still one subscription', async () => {
    await page.click('#redeliver');
    ok(await sim(() => window.SIM.db.subs.length) === 1, 'the subscription was duplicated');
    ok(await sim(() => window.SIM.redeliverLast()) === 'duplicate_ignored', 'a repeated event was not ignored');
    await f().locator('#memStatus').waitFor();
    ok(await held() === 'yes,yes,yes', 'a repeated event changed access: ' + await held());
  });

  section('cancelling and failed payments');

  await t('cancel: access runs to the end of the paid month, then stops, and never renews', async () => {
    await f().locator('#manageBillingBtn').click();
    await page.locator('[data-act="cancel"]').click();
    await shot('10-portal');
    await page.locator('#portalBack').click();
    await f().locator('#subList').waitFor();
    ok(/Cancelled\. Access until January 6, 2027/.test(await text('#subList')), 'the page does not say when cancelled access ends');
    ok(await held() === 'yes,yes,yes', 'cancelling cut access at once: ' + await held());
    await shot('11-cancelled');
    await days(14); await days(14);                       // day 28: still paid for
    ok(await held() === 'yes,yes,yes', 'access ended before the paid period did: ' + await held());
    await days(7);                                        // day 35: period over
    ok(await held() === 'no,no,no', 'access outlived a cancelled subscription: ' + await held());
    ok(/Ended\./.test(await text('#subList')), 'an ended subscription does not say so');
    ok(await historyRows() === 1 && await briefBody(9001) === false, 'paid content stayed open after the subscription ended');
    await days(30);
    ok(await sim(() => window.SIM.db.subs.every(s => !s.access_until)), 'a cancelled subscription renewed');
  });

  await t('an uncancelled subscription renews on its own', async () => {
    await fresh('renew@example.com');
    await payFromAccount('brief_monthly');
    await days(30); await days(7);
    ok(await held() === 'no,no,yes', 'a subscription did not renew: ' + await held());
  });

  await t('failed payment (past due): access is kept to the end of the paid period, then stops', async () => {
    await portal('fail');
    ok(await held() === 'no,no,yes', 'one failed payment cut a member off: ' + await held());
    ok(/Payment failed/i.test(await text('#memStatus')), 'the page does not say the payment failed');
    ok(await briefBody(9001) === true, 'a past-due member lost the brief before the period ended');
    await days(30);
    ok(await held() === 'no,no,no', 'a past-due subscription kept access past its period: ' + await held());
  });

  await t('failed payment (unpaid): access ends at once', async () => {
    await fresh('unpaid@example.com');
    await payFromAccount('market_monthly');
    await portal('fail');
    ok(await held() === 'yes,no,no', 'past due cut access early: ' + await held());
    await portal('unpaid');
    ok(await held() === 'no,no,no', 'an unpaid subscription kept access: ' + await held());
    ok(await historyRows() === 1, 'an unpaid member still reads older market history');
    ok(/Ended\./.test(await text('#subList')), 'an unpaid subscription does not read as ended');
  });

  await t('delayed payment event: an older "active" arriving after "unpaid" does not reopen access', async () => {
    const id = await subId();
    const answer = await sim(x => window.SIM.sendOld(x, 'active', 1), id);
    ok(answer === 'stale_ignored', 'the late event was answered "' + answer + '"');
    await go('/account.html');
    ok(await held() === 'no,no,no', 'a late event reopened access: ' + await held());
    ok(await sim(() => window.SIM.db.subs.length) === 1, 'the late event made a second subscription');
  });

  await t('buying during the trial: told they are a subscriber, and the trial still covers the rest', async () => {
    await fresh('both@example.com');
    await startTrial();
    await payFromAccount('market_monthly');
    ok(/Market Lab Pro/.test(await text('.mem-head')), 'the headline is not the product they bought');
    ok(/Subscribed/i.test(await text('.mem-product[data-product="market"]')), 'market does not read as subscribed');
    ok(/Trial/i.test(await text('.mem-product[data-product="fight"]')), 'fight does not read as on trial');
    ok(/Trial/i.test(await text('.mem-product[data-product="brief"]')), 'brief does not read as on trial');
    await days(14); await days(1);
    ok(await held() === 'yes,no,no', 'the trial ending changed the paid product, or outlived itself: ' + await held());
  });

  section('on a phone (390px wide)');

  await t('mobile: pricing fits the screen, then sign-up, trial, and a pretend checkout all work', async () => {
    const desktop = page;
    page = await open({ width: 390, height: 844 });
    try {
      await f().locator('[data-offer-price="brief_monthly"]').waitFor();
      const wide = await page.frames().filter(x => x !== page.mainFrame())[0].evaluate(() => {
        const out = [];
        document.querySelectorAll('.offer, .trial-band, .single-band, .checkout-off, h1').forEach(el => {
          const r = el.getBoundingClientRect();
          if (r.right > window.innerWidth + 1 || r.left < -1) out.push(el.className || el.tagName);
        });
        return { out, vw: window.innerWidth, doc: document.documentElement.scrollWidth };
      });
      ok(wide.vw === 390, 'the previewed page is ' + wide.vw + 'px wide, not 390');
      ok(wide.out.length === 0, 'these run off a 390px screen: ' + wide.out.join(', '));
      ok(wide.doc <= 391, 'the pricing page scrolls sideways on a phone (' + wide.doc + 'px)');
      ok(/Not on sale yet/.test(await f().locator('[data-offer-card="fight_monthly"]').innerText()), 'Fight Lab Pro is not marked on a phone');
      await shot('12-mobile-pricing');
      await f().locator('#trialCta').click();
      await f().locator('#email').fill('phone@example.com');
      await f().locator('#password').fill('correct horse battery');
      await f().locator('#submitBtn').click();
      await f().locator('#memStatus').waitFor();
      await shot('13-mobile-account');
      await startTrial();
      ok(await held() === 'yes,yes,yes', 'the trial on a phone granted ' + await held());
      const buy = f().locator('button[data-offer="brief_monthly"]');
      await buy.scrollIntoViewIfNeeded();
      const box = await buy.boundingBox();
      ok(box && box.x >= 0 && box.x + box.width <= 391, 'the buy button runs off a 390px screen');
      await buy.click();
      await page.locator('#payGo').waitFor();
      ok(/\$14\.99 \/ month \(proposed\)/.test(await page.locator('#pay').innerText()), 'the pretend payment page does not show the proposed price');
      ok(/no money moves/.test(await page.locator('#pay').innerText()), 'the payment page does not say it is pretend');
      await shot('14-mobile-pay');
      await page.locator('#payGo').click();
      await f().locator('#subList').waitFor();
      ok(/Intelligence Brief/.test(await text('#subList')) && /Monthly subscription/.test(await text('#subList')), 'the subscription is not on the member page');
      ok(/Subscribed/i.test(await text('.mem-product[data-product="brief"]')), 'the brief does not read as subscribed');
    } finally { await page.close(); page = desktop; }
  });

  section('the preview itself');

  await t('it needs no network and throws no script errors', async () => {
    ok(remote.length === 0, 'the preview asked for ' + remote[0]);
    ok(errors.length === 0, 'script error: ' + errors[0]);
  });

  await browser.close();
  fs.rmSync(dist, { recursive: true, force: true });
  fs.writeFileSync(RESULTS_FILE, JSON.stringify({
    what: 'tests/browser/membership-preview.walk.js — the membership preview clicked through in Chromium',
    proves: 'the pages, the wording and the shared rules (access.js, billing-lifecycle.js) on a pretend backend',
    does_not_prove: 'database enforcement (tests/test_product_access_sql.py does) or anything about Stripe itself',
    structure: 'D-036, proposed 2026-12-14, not approved for live publication',
    passed: pass, failed: fail, scenarios: results
  }, null, 2) + '\n');
  console.log('\n  ' + pass + ' passed' + (fail ? ', ' + fail + ' FAILED' : '') + ' — the member is told the truth at every step.');
  console.log('  results written to tools/preview/last-walk-results.json\n');
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
