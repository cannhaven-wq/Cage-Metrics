/* ==========================================================================
   tools/preview/sim-client.js — PREVIEW ONLY. Never loaded by the live site.

   Runs inside each previewed page in place of the Supabase library. It has no
   data and makes no decisions: every call is posted to the preview shell
   (sim-backend.js), which holds the pretend database.

   tests/product-offers.test.js fails if any page in the repo root loads this.
   ========================================================================== */
(function () {
  'use strict';
  const PAGE = window.__SIM_PAGE || { path: '/pricing.html', search: '' };
  let seq = 0;
  const waiting = {};
  window.addEventListener('message', function (e) {
    const m = e.data;
    if (!m || !m.__simReply) return;
    const w = waiting[m.id];
    if (w) { delete waiting[m.id]; w(m.result); }
  });
  function ask(op, args) {
    return new Promise(function (resolve) {
      const id = ++seq;
      waiting[id] = resolve;
      window.parent.postMessage({ __sim: true, id: id, op: op, args: args }, '*');
    });
  }

  // The pages read and set window.location. Inside the preview frame that is
  // "about:srcdoc", so the build rewrites those reads to this object.
  window.__sim = {
    search: PAGE.search, path: PAGE.path,
    get pathname() { return PAGE.path; },
    get href() { return PAGE.path + PAGE.search; },
    set href(v) { ask('navigate', { to: String(v) }); },
    origin: ''
  };

  function Query(table) { this.q = { table: table, op: 'select', filters: [], order: null, limit: null, one: null, values: null }; }
  Query.prototype.select = function () { if (this.q.op === 'select') this.q.op = 'select'; else this.q.returning = true; return this; };
  Query.prototype.insert = function (v) { this.q.op = 'insert'; this.q.values = v; return this; };
  Query.prototype.update = function (v) { this.q.op = 'update'; this.q.values = v; return this; };
  Query.prototype.upsert = function (v) { this.q.op = 'upsert'; this.q.values = v; return this; };
  Query.prototype.delete = function () { this.q.op = 'delete'; return this; };
  Query.prototype.eq = function (k, v) { this.q.filters.push([k, v]); return this; };
  ['neq', 'gt', 'gte', 'lt', 'lte', 'in', 'is', 'not', 'or', 'ilike', 'like', 'range'].forEach(function (n) {
    Query.prototype[n] = function () { return this; };
  });
  Query.prototype.order = function (k, o) { this.q.order = [k, !(o && o.ascending === false)]; return this; };
  Query.prototype.limit = function (n) { this.q.limit = n; return this; };
  Query.prototype.single = function () { this.q.one = 'single'; return this; };
  Query.prototype.maybeSingle = function () { this.q.one = 'maybe'; return this; };
  Query.prototype.then = function (a, b) { return ask('query', this.q).then(a, b); };

  const listeners = [];
  function announce(event, session) { listeners.forEach(function (fn) { try { fn(event, session); } catch (e) {} }); }

  const client = {
    from: function (t) { return new Query(t); },
    rpc: function (name, args) { return ask('rpc', { name: name, args: args || {} }); },
    functions: { invoke: function (name, opts) { return ask('fn', { name: name, body: (opts && opts.body) || {} }); } },
    auth: {
      getSession: function () { return ask('auth.getSession'); },
      getUser: function () { return ask('auth.getSession').then(function (r) { return { data: { user: r.data.session ? r.data.session.user : null }, error: null }; }); },
      onAuthStateChange: function (fn) { listeners.push(fn); return { data: { subscription: { unsubscribe: function () {} } } }; },
      signUp: function (a) { return ask('auth.signUp', a).then(function (r) { if (r.data && r.data.session) announce('SIGNED_IN', r.data.session); return r; }); },
      signInWithPassword: function (a) { return ask('auth.signIn', a).then(function (r) { if (r.data && r.data.session) announce('SIGNED_IN', r.data.session); return r; }); },
      signOut: function () { return ask('auth.signOut').then(function (r) { announce('SIGNED_OUT', null); return r; }); },
      resetPasswordForEmail: function () { return Promise.resolve({ data: {}, error: null }); },
      updateUser: function () { return Promise.resolve({ data: {}, error: null }); }
    }
  };
  window.supabase = { createClient: function () { return client; } };

  // Links: pages inside the preview navigate inside it; anything else says so.
  document.addEventListener('click', function (e) {
    const a = e.target && e.target.closest ? e.target.closest('a[href]') : null;
    if (!a) return;
    const href = a.getAttribute('href');
    if (!href || href.charAt(0) === '#') return;
    e.preventDefault();
    ask('navigate', { to: href });
  }, true);
})();
