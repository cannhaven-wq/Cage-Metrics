/* Plain words, simple menu, hidden pages (owner decision D-034, 2026-12-29).

   The CFL Owner asked for all jargon off the site, the Proof Center hidden until the
   models come back, and an easier menu. This file keeps those three things
   true. Comments in the code may use any word; what a visitor can read may not.
   Run with: node tests/plain-words.test.js */
'use strict';
const fs = require('fs');
const path = require('path');
const read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');

const PAGES = ['index.html', 'market.html', 'fight.html', 'event.html', 'fighter.html',
  'stats.html', 'cardio.html', 'parlay.html', 'pricing.html', 'about.html',
  'how-it-works.html', 'mybook.html', 'watchlist.html', 'account.html', 'signup.html',
  'confirm.html', 'contact.html', 'login.html'];
const SCRIPTS = ['_shared.js', 'market.js', 'market-chart.js', 'fight-insights.js', 'fight-lab.js',
  'card-research.js', 'fight-overview.js', 'similar-fights.js', 'fight-workspace.js', 'fight-workspace-ui.js',
  'alerts.js', 'watchlist-ui.js', 'data-view.js'];
const TEMPLATES = ['build/templates.js', 'build/preview-templates.js',
  'build/event-preview-templates.js', 'build/send-digest.js', 'build/send-alerts.js'];
// Kept in the repo, not reachable by a visitor.
const HIDDEN = { 'proof.html': '/', 'track-record.html': '/', 'predictor.html': '/',
  'edges.html': '/', 'props.html': '/', 'methodology.html': '/how-it-works.html' };

const JARGON = [
  /\bvig\b|vig-free|no-vig|de-?vig/i, /\bconsensus\b/i, /\bmedian\b/i, /\bcohort\b/i,
  /broad capture/i, /\bmethodology\b/i, /\bcalibrat/i, /\bCLV\b/, /closing line value/i,
  /\bprovenance\b/i, /point-in-time/i, /sample size/i, /market control/i, /statistical/i,
  /(?:Card|Market|Factor) Lab\b/, /(?<!Cannon )\bFight Lab\b/, /Proof Center/i, /Model Archive/i,
  /\bR[13]\+/, /market-intelligence/i, /\bP&L\b/, /\bROI\b/, /\bKelly\b/, /deep waters?/i,
];

// What a visitor can read: page text and quoted strings, never comments.
function visible(src, isHtml) {
  // cfl.ENGINE describes the retired models; only the hidden pages print it.
  let s = src.replace(/cfl\.ENGINE = \{[\s\S]*?\n  \};/, ' ').replace(/<!--[\s\S]*?-->/g, ' ').replace(/<style>[\s\S]*?<\/style>/g, ' ')
    .replace(/\/\*[\s\S]*?\*\//g, ' ')
    .replace(/^\s*\/\/.*$/gm, ' ').replace(/([\s;{},)])\/\/ .*$/gm, '$1');
  if (!isHtml) return strings(s);
  const scripts = [];
  s = s.replace(/<script(?![^>]*ld\+json)[^>]*>([\s\S]*?)<\/script>/g, (_, b) => { scripts.push(b); return ' '; });
  return s.replace(/\s(?:id|class|href|src|for|data-[\w-]+)="[^"]*"/g, ' ') + '\n' + strings(scripts.join('\n'));
}
// Only strings with a space in them: one-word strings are keys and column names.
function strings(js) {
  return (js.match(/'(?:\\.|[^'\\\n])*'|"(?:\\.|[^"\\\n])*"|`(?:\\.|[^`\\])*`/g) || [])
    .map(x => x.replace(/\$\{[^}]*\}/g, ' ').replace(/\s(?:id|class|href|src|for|data-[\w-]+)=\\?"[^"]*"?/g, ' '))
    .filter(x => /[A-Za-z] |>[A-Z]/.test(x)).join('\n');
}

let passed = 0; const failures = [];
function t(name, fn) { try { fn(); passed++; } catch (e) { failures.push(name + ' — ' + e.message); } }
function ok(c, m) { if (!c) throw new Error(m || 'expected truthy'); }

t('the jargon check itself catches jargon', () => {
  ok(JARGON.some(re => re.test(visible("x('the vig-free price');", false))), 'a quoted jargon word slipped through');
  ok(!JARGON.some(re => re.test(visible('// the vig-free price\nx(1);', false))), 'a comment was read as page text');
});
[...PAGES, ...SCRIPTS, ...TEMPLATES].forEach(f => t(f + ' uses plain words', () => {
  const txt = visible(read(f), f.endsWith('.html'));
  JARGON.forEach(re => {
    const m = txt.match(re);
    ok(!m, 'says "' + (m && m[0]) + '": …' + (m && txt.slice(Math.max(0, m.index - 60), m.index + 60).replace(/\s+/g, ' ')) + '…');
  });
}));
Object.keys(HIDDEN).forEach(f => t(f + ' is hidden but kept', () => {
  const src = read(f), head = src.slice(0, 1800);
  ok(/HIDDEN-PAGE/.test(head) && /name="robots" content="noindex/.test(head), 'no noindex block at the top');
  ok(head.includes("location.replace('" + HIDDEN[f] + "')") || head.includes('location.replace("' + HIDDEN[f] + '")'), 'does not send visitors to ' + HIDDEN[f]);
  ok(src.length > 5000, 'the page content was deleted, it was meant to be kept');
  ok(!read('sitemap.xml').includes('cannonfightlab.com/' + f), 'still in the sitemap');
}));
t('nothing links to a hidden page', () => {
  [...PAGES, ...SCRIPTS, ...TEMPLATES].forEach(f => {
    const src = read(f).replace(/<!--[\s\S]*?-->/g, ' ').replace(/^\s*(\/\/|\*).*$/gm, ' ');
    Object.keys(HIDDEN).forEach(h => ok(!new RegExp('(?<![\\w-])' + h.replace('.', '\\.')).test(src), f + ' links to ' + h));
  });
});
t('the menu is five plain names', () => {
  const nav = read('_shared.js');
  ['Fight Card', 'Compare Odds', 'Fight Stats', 'Cardio', 'Parlay Calculator'].forEach(n => ok(nav.includes("'" + n + "'"), 'menu lost ' + n));
});

t('no page calls a shared helper that does not exist', () => {
  // event.html called cfl.h2hUrl() after it was removed, which broke every event page.
  const shared = SCRIPTS.concat(['_auth.js', 'data-view.js']).map(read).join('\n');
  [...PAGES].forEach(f => {
    const src = read(f);
    (src.match(/\bcfl\.([a-zA-Z]\w*)\(/g) || []).forEach(c => {
      const name = c.slice(4, -1);
      ok(new RegExp('cfl\\.' + name + '\\s*=|\\b' + name + '\\s*[:(]').test(shared), f + ' calls cfl.' + name + '(), which is not defined');
    });
  });
});

if (failures.length) { console.log('  ' + passed + ' passed, ' + failures.length + ' FAILED'); failures.forEach(f => console.log('  ✗ ' + f)); process.exit(1); }
console.log('  ' + passed + ' passed');
