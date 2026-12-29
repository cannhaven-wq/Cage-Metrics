// TEMPORARY audit crawl, branch only. Read-only: opens public pages and prints text metrics.
'use strict';
const { chromium } = require('playwright');
const fs = require('fs');
const BASE = process.env.BASE_URL || 'https://cannonfightlab.com';
fs.mkdirSync(process.env.OUT_DIR || 'live-shots', { recursive: true });
const PAGES = ['/', '/market.html', '/fight.html?id=74881', '/fight.html?id=75182', '/event.html?id=7031', '/event.html?id=5014', '/fighter.html?id=1951', '/stats.html', '/cardio.html', '/parlay.html', '/how-it-works.html', '/about.html', '/pricing.html', '/contact.html', '/login.html', '/signup.html', '/reset.html', '/account.html', '/mybook.html', '/watchlist.html', '/disclaimer.html', '/privacy.html', '/unsubscribe.html', '/confirm.html', '/lab.html', '/proof.html', '/track-record.html', '/edges.html', '/props.html', '/predictor.html', '/methodology.html', '/h2h.html', '/fighters.html', '/fight.html?id=999999999', '/fighter.html?id=abc', '/no-such-page.html', '/CLAUDE.md', '/admin_migration.sql', '/coordination/STATE.md', '/research/commercial/STRIPE_SETUP_RUNBOOK.md'];
const SIZES = [['phone', { width: 390, height: 844 }, true], ['desktop', { width: 1280, height: 800 }, false]];
(async () => {
  const browser = await chromium.launch();
  const links = new Map();
  for (const [size, viewport, mobile] of SIZES) {
    const ctx = await browser.newContext({ viewport, isMobile: mobile, hasTouch: mobile });
    for (const p of PAGES) {
      const page = await ctx.newPage();
      const errs = [], bad = []; let bytes = 0, reqs = 0;
      page.on('pageerror', e => errs.push('JS ' + e.message.slice(0, 160)));
      page.on('console', m => { if (m.type() === 'error') errs.push(m.text().slice(0, 160)); });
      page.on('response', async r => { reqs++; if (r.status() >= 400) bad.push(r.status() + ' ' + r.url().slice(0, 170)); try { bytes += (await r.body()).length; } catch (e) {} });
      page.on('requestfailed', r => bad.push('FAILED ' + r.url().slice(0, 150)));
      const t0 = Date.now(); let st = 0, hdr = {};
      try { const r = await page.goto(BASE + p, { waitUntil: 'load', timeout: 45000 }); st = r.status(); hdr = r.headers(); } catch (e) { errs.push('NAV ' + e.message.slice(0, 100)); }
      const tLoad = Date.now() - t0;
      await page.waitForLoadState('networkidle', { timeout: 15000 }).catch(() => errs.push('never idle'));
      const tIdle = Date.now() - t0;
      await page.waitForTimeout(500);
      let axe = [];
      try {
        await page.addScriptTag({ path: require.resolve('axe-core') });
        axe = await page.evaluate(async () => (await axe.run(document, { runOnly: ['wcag2a', 'wcag2aa'] })).violations.map(v => v.id + 'x' + v.nodes.length + ' e.g. ' + v.nodes[0].target.join(' ').slice(0, 80) + (v.id === 'color-contrast' ? ' ' + v.nodes.slice(0, 4).map(n => (n.any[0] && n.any[0].data ? n.any[0].data.contrastRatio + ' ' + n.any[0].data.fgColor + '/' + n.any[0].data.bgColor : '')).join('; ') : '')));
      } catch (e) { axe = ['axe failed ' + e.message.slice(0, 80)]; }
      const m = await page.evaluate(() => {
        const W = document.documentElement.clientWidth;
        const vis = e => { const r = e.getBoundingClientRect(), s = getComputedStyle(e); return r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && +s.opacity > 0; };
        const scrollBox = e => { for (let q = e.parentElement; q && q !== document.body; q = q.parentElement) { const o = getComputedStyle(q).overflowX; if (o !== 'visible') return true; } return false; };
        const name = e => e.tagName.toLowerCase() + (e.id ? '#' + e.id : '') + '.' + String(e.className.baseVal ?? e.className).trim().split(/\s+/).slice(0, 2).join('.');
        const all = [...document.querySelectorAll('body *')].filter(vis);
        const over = all.filter(e => e.getBoundingClientRect().right > W + 1 && !scrollBox(e)).slice(0, 4).map(e => name(e) + ' ' + Math.round(e.getBoundingClientRect().right));
        const scrollers = all.filter(e => e.scrollWidth > e.clientWidth + 2 && /auto|scroll/.test(getComputedStyle(e).overflowX)).slice(0, 4).map(e => name(e) + ' ' + e.clientWidth + '<' + e.scrollWidth);
        const sizes = {}; const tiny = new Map();
        for (const e of all) { const t = [...e.childNodes].filter(n => n.nodeType === 3).map(n => n.data.trim()).join(''); if (!t) continue; const f = Math.round(parseFloat(getComputedStyle(e).fontSize)); sizes[f] = (sizes[f] || 0) + t.length; if (f < 11) tiny.set(name(e), t.slice(0, 24)); }
        const taps = all.filter(e => e.matches('a[href],button,select,input,summary,[role=button]') && !e.closest('p,li')).map(e => [e, e.getBoundingClientRect()]).filter(([, r]) => r.height < 32);
        const tx = document.body.innerText;
        return { title: document.title, url: location.pathname + location.search, over, sw: document.documentElement.scrollWidth, H: document.documentElement.scrollHeight, words: tx.split(/\s+/).length, scrollers, sizes, tiny: [...tiny].slice(0, 6).map(x => x.join('=')), tapN: taps.length, taps: taps.slice(0, 6).map(([e, r]) => name(e) + ' ' + Math.round(r.width) + 'x' + Math.round(r.height)),
          oddText: (tx.match(/.{0,30}(undefined|NaN|\[object|Loading|null).{0,30}/g) || []).slice(0, 5), h1: document.querySelectorAll('h1').length, robots: (document.querySelector('meta[name=robots]') || {}).content || '', hrefs: [...document.querySelectorAll('a[href]')].map(a => a.href), text: tx.replace(/\s*\n\s*/g, ' | ').slice(0, location.search ? 1800 : 1500) };
      }).catch(e => ({ fail: e.message.slice(0, 100), hrefs: [] }));
      m.hrefs.forEach(h => links.set(h, p));
      const sec = ['content-security-policy', 'x-frame-options', 'strict-transport-security', 'content-type'].map(k => k + '=' + (hdr[k] || '-')).join(' ');
      delete m.hrefs; if (size === 'desktop') { delete m.text; axe = axe.filter(a => /contrast/.test(a)); }
      console.log('AUDIT ' + JSON.stringify({ size, p, st, tLoad, tIdle, reqs, kb: Math.round(bytes / 1024), errs: errs.slice(0, 5), bad: bad.slice(0, 5), axe, ...m, sec: size === 'phone' ? sec : undefined }));
      await page.close();
    }
    // Interactions: phone menu, open every fight on the card, slow-price state.
    const page = await ctx.newPage(); await page.goto(BASE + '/', { waitUntil: 'networkidle' }).catch(() => {});
    console.log('AUDIT-NAV ' + size + ' ' + JSON.stringify(await page.evaluate(() => [...document.querySelectorAll('.cfl-nav a,.cfl-nav button')].map(e => { const r = e.getBoundingClientRect(); return (e.innerText || e.getAttribute('aria-label') || '').trim() + '@' + [r.x, r.y, r.width, r.height].map(Math.round); }))));
    const rows = await page.locator('#fightsList .cl-item .cl-row').count();
    for (let i = 0; i < Math.min(rows, 3); i++) { await page.locator('#fightsList .cl-item .cl-row').nth(i).click({ timeout: 5000 }).catch(e => console.log('AUDIT-CLICK fail ' + i + ' ' + e.message.slice(0, 120))); }
    await page.waitForTimeout(3000);
    console.log('AUDIT-CARD ' + size + ' ' + rows + ' ' + JSON.stringify(await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, H: document.documentElement.scrollHeight, txt: [...document.querySelectorAll('#fightsList .cl-item')].slice(0, 2).map(e => e.innerText.replace(/\s*\n\s*/g, ' | ').slice(0, 2500)) }))));
    await ctx.close();
  }
  const own = [...links].filter(([h]) => h.startsWith(BASE)).map(([h, f]) => [h.split('#')[0], f]);
  const seen = new Set();
  for (const [h, f] of own) { if (seen.has(h) || seen.size > 250) continue; seen.add(h); const r = await fetch(h).catch(() => ({ status: 'ERR' })); if (r.status !== 200) console.log('AUDIT-LINK ' + r.status + ' ' + h + ' from ' + f); }
  console.log('AUDIT-LINKS checked ' + seen.size + ' external ' + JSON.stringify([...new Set([...links.keys()].filter(h => !h.startsWith(BASE)))].slice(0, 60)));
  await browser.close();
})();
