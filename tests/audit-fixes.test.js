// Pins the site-audit fixes of 2026-12-29 (T-114).
const assert = require('assert'), fs = require('fs'), path = require('path'), vm = require('vm');
const read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');

// Sign-in and sign-up never send anyone to another site.
for (const f of ['login.html', 'signup.html']) {
  const m = read(f).match(/function safeNext\([\s\S]*?\n(\s*)\}\n/);
  assert.ok(m, f + ' has no safeNext');
  const ctx = { URL, location: { origin: 'https://cannonfightlab.com' }, window: {} };
  ctx.window.location = ctx.location;
  vm.createContext(ctx); vm.runInContext(m[0] + ';this.fn = safeNext;', ctx);
  for (const bad of ['//evil.test', '/\\evil.test', '/\t/evil.test', '/\n/evil.test', 'https://evil.test/', 'javascript:alert(1)', '\\\\evil.test', '/a/..//evil.test'])  {
    const out = ctx.fn(bad);
    assert.ok(!out || new URL(out, ctx.location.origin).origin === ctx.location.origin, f + ' lets through ' + JSON.stringify(bad) + ' as ' + out);
  }
  const good = ctx.fn('/fight.html?id=7#prices');
  assert.strictEqual(new URL(good, ctx.location.origin).href, 'https://cannonfightlab.com/fight.html?id=7#prices', f + ' drops a good address');
}

// Sportsbook links: known licensed books only, name always escaped, no tracking.
{
  const window = {};
  const ctx = { window, document: { addEventListener() {} }, console, setTimeout, Date, URL };
  vm.createContext(ctx); vm.runInContext(read('market.js'), ctx);
  const M = window.cflMarket;
  assert.ok(/href="https:\/\/sportsbook\.draftkings\.com\/"/.test(M.bookHtml('DraftKings')));
  assert.ok(/rel="noopener noreferrer nofollow"/.test(M.bookHtml('FanDuel')));
  assert.strictEqual(M.bookHtml('Bovada'), 'Bovada');
  assert.strictEqual(M.bookHtml('constructor'), 'constructor');
  assert.ok(!/<img/.test(M.bookHtml('<img src=x>')));
}

// lab.html is an internal page: it must not open for visitors.
assert.ok(/location\.replace\('\/'\)/.test(read('lab.html')), 'lab.html is open to visitors');
console.log('audit-fixes: all checks passed');
