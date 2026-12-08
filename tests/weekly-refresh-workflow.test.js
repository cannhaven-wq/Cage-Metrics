/* ==========================================================================
   tests/weekly-refresh-workflow.test.js — the GitHub replacement for the
   Railway Weekly Scraper (.github/workflows/weekly-refresh.yml).

   What must never happen: the read-only source check is handed a secret; the
   write job runs because of a merge or a pull request rather than an owner
   switch; two runs write at once; the scraper is run from a moving branch.

   Run:  node tests/weekly-refresh-workflow.test.js
   ========================================================================== */
'use strict';
const fs = require('fs');
const path = require('path');
let passed = 0; const failures = [];
function t(name, fn) { try { fn(); passed += 1; } catch (err) { failures.push(name + '\n      ' + err.message); } }
function ok(c, what) { if (!c) throw new Error(what || 'expected truthy'); }

const root = path.join(__dirname, '..');
const yml = fs.readFileSync(path.join(root, '.github/workflows/weekly-refresh.yml'), 'utf8');
// Comments explain the rules; only the configuration is tested.
const code = yml.split('\n').filter(l => !/^\s*#/.test(l)).join('\n');

// A job is everything from its two-space key to the next two-space key.
function job(name) {
  const m = code.match(new RegExp(`\\n  ${name}:\\n([\\s\\S]*?)(?=\\n  [a-z][a-z-]*:\\n|$)`));
  ok(m, `job ${name} not found`);
  return m[1];
}
const jobsBlock = code.slice(code.indexOf('\njobs:'));
const source = job('source-check');
const refresh = job('refresh');

t('there are exactly two jobs', () => {
  const names = [...jobsBlock.matchAll(/\n  ([a-z][a-z-]*):\n/g)].map(m => m[1]);
  ok(JSON.stringify(names) === JSON.stringify(['source-check', 'refresh']), 'jobs are ' + names.join(', '));
});

t('scheduled, and startable by hand', () => {
  ok(/\n  schedule:\n\s+- cron: '[^']+'/.test(code), 'no schedule');
  ok(/\n  workflow_dispatch:/.test(code), 'no manual trigger');
  ok(/default: source-check/.test(code), 'a manual run must default to the read-only mode');
});

t('the workflow token is read-only', () => {
  ok(/\npermissions:\n  contents: read\n/.test(code));
  ok(!/:\s*write\b/.test(code), 'no write permission anywhere');
});

t('one run at a time, and a running one is never cancelled', () => {
  ok(/\nconcurrency:\n  group: weekly-refresh\n  cancel-in-progress: false\n/.test(code));
  ok(!/\n    concurrency:/.test(code), 'a job-level group would let the two jobs of different runs interleave');
});

t('the source check is given no secret and no database address', () => {
  ok(!/secrets\./.test(source), 'source-check references a secret');
  ok(!/SUPABASE/i.test(source), 'source-check names Supabase');
  ok(!/\n    env:/.test(source), 'source-check has a job env block');
  ok(/python source_check\.py/.test(source));
  ok(!/weekly_refresh\.py/.test(source), 'the read-only job must not run the writer');
});

t('no secret is set where every job would inherit it', () => {
  const top = code.slice(0, code.indexOf('\njobs:'));
  ok(!/secrets\./.test(top));
});

t('writes need the owner switch AND a schedule or an explicit manual refresh', () => {
  const cond = (refresh.match(/\n    if: >-\n([\s\S]*?)\n    runs-on:/) || [])[1] || '';
  const flat = cond.replace(/\s+/g, ' ').trim();
  ok(flat.startsWith("vars.WEEKLY_REFRESH_WRITES == 'enabled' && ("), 'the switch must gate every path: ' + flat);
  ok(flat.includes("github.event_name == 'schedule'"));
  ok(flat.includes("github.event_name == 'workflow_dispatch' && inputs.mode == 'refresh'"));
  ok(!/pull_request|push/.test(flat), 'a pull request or push must never write');
  ok(!/always\(\)|failure\(\)|cancelled\(\)/.test(flat), 'must not run after a failed source check');
});

t('the write job waits for the source check', () => {
  ok(/\n    needs: source-check\n/.test(refresh));
});

t('the write job uses the existing service-role secret and nothing else', () => {
  const used = [...refresh.matchAll(/secrets\.([A-Z_]+)/g)].map(m => m[1]);
  ok(JSON.stringify(used) === JSON.stringify(['SUPABASE_SERVICE_ROLE_KEY']), 'secrets used: ' + used.join(', '));
  ok(!/echo[^\n]*\$\{?SUPABASE_SECRET_KEY/.test(refresh), 'the key must never be echoed');
  ok(!/set -x/.test(code), 'shell tracing would print the environment');
});

t('the scraper is the existing weekly_refresh.py at a pinned commit', () => {
  ok(/SCRAPER_REPO: cannhaven-wq\/cage-metrics-event-scrapper\n/.test(code));
  ok(/SCRAPER_REF: [0-9a-f]{40}\n/.test(code), 'SCRAPER_REF must be a full commit id, not a branch');
  ok(/run: python weekly_refresh\.py\n/.test(refresh));
  for (const j of [source, refresh]) {
    ok(/ref: \$\{\{ env\.SCRAPER_REF \}\}/.test(j) && /persist-credentials: false/.test(j));
  }
});

t('no step hides a failure', () => {
  ok(!/continue-on-error/.test(code));
  ok(!/\|\|\s*true/.test(code));
  ok(/timeout-minutes: \d+/.test(source) && /timeout-minutes: \d+/.test(refresh));
});

t('pipeline health still describes the writer that is actually on', () => {
  // Until the switch-over, Railway is the writer. The transition document
  // lists changing this wording and watching weekly-refresh.yml as a step.
  const doc = fs.readFileSync(path.join(root, 'research/ops/WEEKLY_SCRAPER_GITHUB_TRANSITION.md'), 'utf8');
  ok(/WEEKLY_REFRESH_WRITES/.test(doc) && /Rollback/i.test(doc) && /check-pipeline-health\.js/.test(doc));
});

if (failures.length) {
  console.error(`\n${failures.length} failed, ${passed} passed\n`);
  for (const f of failures) console.error('  ✗ ' + f);
  process.exit(1);
}
console.log(`weekly-refresh-workflow: ${passed} passed`);
