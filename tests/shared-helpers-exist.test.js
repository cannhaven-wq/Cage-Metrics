// Every `cfl.<name>(` a root page calls must be defined in _shared.js.
// event.html kept calling cfl.h2hUrl after T-103 removed it, and every event
// page failed to render on production until 2026-12-14. This stops a repeat.
'use strict';
const fs = require('fs');
const path = require('path');
const assert = require('assert');
const root = path.join(__dirname, '..');
const shared = fs.readFileSync(path.join(root, '_shared.js'), 'utf8');
const defined = new Set();
for (const m of shared.matchAll(/\bcfl\.([A-Za-z_$][\w$]*)\s*=/g)) defined.add(m[1]);
const pages = fs.readdirSync(root).filter(f => f.endsWith('.html'));
const missing = [];
for (const page of pages) {
  const src = fs.readFileSync(path.join(root, page), 'utf8');
  for (const m of src.matchAll(/\bcfl\.([A-Za-z_$][\w$]*)\s*\(/g)) {
    // a page may define its own helper on cfl
    const local = new RegExp('\\bcfl\\.' + m[1].replace(/\$/g, '\\$') + '\\s*=').test(src);
    if (!defined.has(m[1]) && !local) missing.push(page + ': cfl.' + m[1]);
  }
}
assert.deepStrictEqual([...new Set(missing)], [], 'pages call cfl helpers that _shared.js does not define');
assert.ok(defined.size > 10, 'helper scan found suspiciously few definitions');
console.log('shared-helpers-exist: ' + pages.length + ' pages, ' + defined.size + ' helpers, all calls resolve');
