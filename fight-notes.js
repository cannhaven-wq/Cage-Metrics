/* ==========================================================================
   fight-notes.js — "What most people miss" on the fight page (D-040, T-118).

   The notes are written ahead of a card by Claude, checked against the stored
   results, and committed in fight-notes.json. This file only places them.

     - A note describes what already happened. It never says who wins.
     - Every note carries a "But" line that cuts the other way.
     - The two fighter ids must match the booking. A late replacement hides the
       notes rather than pinning them on the wrong opponent.
     - A finished or cancelled fight shows none: they were written before it.
   ========================================================================== */
(function (root) {
  'use strict';
  const N = {};
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  // The cards for this booking, or [] when the notes do not belong to it.
  N.forFight = function (data, fight) {
    const n = data && data.fights && fight && data.fights[fight.id];
    if (!n || !Array.isArray(n.cards) || fight.method || fight.winner_id || fight.is_active === false) return [];
    const key = l => l.map(Number).sort((x, y) => x - y).join();
    return key(n.fighters) === key([fight.fighter_a_id, fight.fighter_b_id]) ? n.cards : [];
  };

  N.picture = function (p) {
    if (!p) return '';
    if (p.nums) return '<div class="fn-nums">' + p.nums.map(([v, l]) => '<div><b>' + esc(v) + '</b>' + esc(l) + '</div>').join('') + '</div>';
    if (p.dots) return p.dots.map(([l, on]) => '<div class="fn-lbl">' + esc(l) + '</div><div class="fn-dots" role="img" aria-label="' +
      esc(l + ', ' + on.filter(Boolean).length + ' of ' + on.length) + '">' + on.map(x => '<i' + (x ? ' class="on"' : '') + '></i>').join('') + '</div>').join('');
    const max = p.max || Math.max(...p.bars.map(b => b[1])) || 1;
    return '<div class="fn-lbl">' + esc(p.label) + '</div>' + p.bars.map(([n, v, t]) =>
      '<div class="fn-bar"><span>' + esc(n) + '</span><span class="t"><i style="width:' + (v / max * 100).toFixed(1) + '%"></i></span><span>' + esc(t) + '</span></div>').join('');
  };

  // The first note is open, the rest open on a tap, so the list stays short.
  N.html = cards => cards.map((c, i) => '<details class="fn"' + (i ? '' : ' open') + '><summary>' + esc(c.title) + '</summary><div class="fn-in">' +
    '<p>' + esc(c.text) + '</p>' + N.picture(c.pic) + (c.after ? '<p>' + esc(c.after) + '</p>' : '') +
    '<p class="fn-but"><b>But:</b> ' + esc(c.but) + '</p>' +
    '<details class="fn-see"><summary>See the fights</summary>' + c.see.map(s => '<p>' + esc(s) + '</p>').join('') + '</details></div></details>').join('');

  N.mount = async function (fight, noOdds) {
    const sec = document.getElementById('secMiss');
    if (!sec) return;
    try {
      const r = await fetch('fight-notes.json', { cache: 'no-cache' });
      const cards = r.ok ? N.forFight(await r.json(), fight) : [];
      if (!cards.length) return;
      document.getElementById('flMiss').innerHTML = N.html(cards);
      if (noOdds) document.querySelector('[data-pane="compare"]').prepend(sec);
      sec.hidden = false;
    } catch (e) { /* the page is complete without the notes */ }
  };

  root.cflNotes = N;
  if (typeof module !== 'undefined' && module.exports) module.exports = N;
})(typeof window !== 'undefined' ? window : globalThis);
