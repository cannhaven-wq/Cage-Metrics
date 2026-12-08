#!/usr/bin/env node
/* ==========================================================================
   tools/preview/build-preview.js — build the clickable membership preview.

   PLAIN ENGLISH: takes the REAL pricing, sign-up, sign-in, member and brief
   pages, swaps the database library for a pretend one, and writes a folder
   that can be opened anywhere with no server, no keys and no network.

   It changes no file outside its output folder. The output is never deployed:
   GitHub Pages serves the repo root, and this writes to tools/preview/dist/
   (git-ignored) or to the folder given as the first argument.

   Run:   node tools/preview/build-preview.js [outDir]
   ========================================================================== */
'use strict';
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..', '..');
const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
// --brief <draft.json> previews one real DRAFT brief instead of the made-up ones.
const argv = process.argv.slice(2);
const bi = argv.indexOf('--brief');
const DRAFT = bi !== -1 ? path.resolve(argv.splice(bi, 2)[1]) : null;
const OUT = path.resolve(argv[0] || path.join(__dirname, 'dist'));

const PAGES = { '/pricing.html': 'page-pricing.html', '/signup.html': 'page-signup.html', '/login.html': 'page-login.html',
                '/account.html': 'page-account.html', '/brief.html': 'page-brief.html' };

const inlineJs = js => js.replace(/<\/script/gi, '<\\/script').replace(/<!--/g, '<\\!--');

// The pages read their own address and the browser's storage. Inside the
// preview frame neither is what they expect, so both are pointed at the shim.
function rewire(code) {
  return code
    .replace(/(?<![.\w])(?:window\.)?location\.(search|pathname|href|origin)\b/g, '__sim.$1')
    .replace(/(?<![.\w])(?:window\.)?(?:localStorage|sessionStorage)\b/g, '__sim.storage');
}

const BOOT = `<script>
window.CFL_PREVIEW = true;
try { window.__SIM_PAGE = JSON.parse(window.name); } catch (e) { window.__SIM_PAGE = { path: '/pricing.html', search: '' }; }
</script>
<script>${inlineJs(fs.readFileSync(path.join(__dirname, 'sim-client.js'), 'utf8'))}
(function () { const mem = {}; window.__sim.storage = {
  getItem: k => (k in mem ? mem[k] : null), setItem: (k, v) => { mem[k] = String(v); }, removeItem: k => { delete mem[k]; } }; })();
</script>`;

function buildPage(file) {
  let html = read(file);
  // Nothing remote: fonts, analytics, preconnects, icons, the canonical link.
  html = html.replace(/<link[^>]+(preconnect|dns-prefetch|fonts\.googleapis|rel="canonical"|rel="icon"|apple-touch-icon)[^>]*>\s*/g, '');
  html = html.replace(/<script[^>]+plausible\.io[^>]*><\/script>\s*/g, '');
  html = html.replace(/<meta[^>]+(og:|twitter:)[^>]*>\s*/g, '');
  // The database library becomes the pretend one.
  const before = html;
  html = html.replace(/<script[^>]+supabase-js[^>]*><\/script>/, () => BOOT);
  if (html === before) throw new Error(file + ': no Supabase script tag to replace');
  // Local stylesheets and scripts are inlined so each page is one file.
  html = html.replace(/<link rel="stylesheet" href="([\w.\-]+\.css)(\?[^"]*)?">/g, (m, f) => '<style>' + read(f) + '</style>');
  html = html.replace(/<script src="([\w.\-]+\.js)(\?[^"]*)?"><\/script>/g, (m, f) => '<script>' + inlineJs(rewire(read(f))) + '</script>');
  // The page's own inline scripts.
  html = html.replace(/<script>([\s\S]*?)<\/script>/g, (m, js) => js.indexOf('window.CFL_PREVIEW = true') !== -1 || js.indexOf('__simReply') !== -1
    ? m : '<script>' + rewire(js) + '</script>');
  if (/<script[^>]+src=/.test(html)) throw new Error(file + ': a script still loads from outside the file');
  return html;
}

// A real draft: checked again here, shown with NO published date because it
// has none. The preview is the only place a draft can be read as a page.
function loadDraft() {
  const Brief = require(path.join(ROOT, 'brief.js'));
  const d = JSON.parse(fs.readFileSync(DRAFT, 'utf8'));
  if (d.status !== 'draft') throw new Error('--brief expects a draft file');
  const problems = Brief.validate(d);
  if (problems.length) throw new Error('draft brief fails its own checks: ' + problems.join('; '));
  return d;
}

function buildBriefs() {
  if (DRAFT) return [loadDraft()];
  const { build } = require(path.join(ROOT, 'build/publish-brief.js'));
  const Brief = require(path.join(ROOT, 'brief.js'));
  const rows = JSON.parse(read('tests/fixtures/brief-rows.json'));
  const at = '2026-12-07T09:00:00Z';
  const second = JSON.parse(JSON.stringify(rows));
  second.event = { id: 9002, name: 'CFL Preview Night 2: Placeholder vs Fixture', event_date: '2027-01-09', location: 'Nowhere Arena' };
  second.fights = second.fights.filter(f => f.id !== 501).map(f => Object.assign(f, { event_id: 9002, is_main_event: f.id === 502 }));
  second.market = second.market.filter(m => m.fight_id !== 501);
  return [rows, second].map(r => {
    const b = build(r, at, {});
    const problems = Brief.validate(b);
    if (problems.length) throw new Error('preview brief fails its own checks: ' + problems.join('; '));
    return Object.assign(b, { event_name: r.event.name, event_date: r.event.event_date, published_at: at, updated_at: at });
  });
}

function buildShell() {
  const scripts = '<script>window.CFL_PREVIEW = true;</script>' +
    ['entitlements.js', 'access.js', 'billing-lifecycle.js'].map(f => '<script>' + inlineJs(read(f)) + '</script>').join('') +
    '<script>window.__SIM_PAGES = ' + JSON.stringify(PAGES) + '; window.__SIM_DRAFT = ' + (DRAFT ? JSON.stringify((d => ({ event_id: d.event_id, event_name: d.event_name, built_at: d.built_at }))(loadDraft())) : 'null') + '; window.__SIM_BRIEFS = ' + inlineJs(JSON.stringify(buildBriefs())) + ';</script>' +
    '<script>' + inlineJs(fs.readFileSync(path.join(__dirname, 'sim-backend.js'), 'utf8')) + '</script>';
  return fs.readFileSync(path.join(__dirname, 'shell.html'), 'utf8').replace('<!--SIM_SCRIPTS-->', () => scripts);
}

function main() {
  fs.mkdirSync(OUT, { recursive: true });
  Object.keys(PAGES).forEach(p => fs.writeFileSync(path.join(OUT, PAGES[p]), buildPage(p.slice(1))));
  fs.writeFileSync(path.join(OUT, 'index.html'), buildShell());
  console.log('[preview] wrote ' + (Object.keys(PAGES).length + 1) + ' files to ' + OUT);
}

if (require.main === module) main();
module.exports = { buildPage, buildShell, PAGES, rewire };
