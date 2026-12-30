/* paid-links.js — sportsbook links that pay CFL when someone signs up (T-118).

   EVERYTHING HERE IS OFF. A link turns on only when the CFL Owner says so for
   that sportsbook (monetisation is L3 in coordination/CRITICAL_GATES.md).
   To turn one on, in one pull request: paste the link the sportsbook gave us,
   set `on: true`, and put in the wording from legal-review/PAID_LINKS_WORDING.md.
   tests/paid-links.test.js fails if the wording is missing.

   This file is kept apart from market.js on purpose. market.js decides which
   price is best and must never know who pays us. This file only changes where
   a sportsbook's name points and adds the "Paid link" label beside it. */
(function () {
  'use strict';
  const LINKS = {
    draftkings: { url: '', on: false },
    fanduel: { url: '', on: false },
    betmgm: { url: '', on: false },
    betrivers: { url: '', on: false }
  };
  const P = window.cflPaidLinks = { LINKS };

  // The paid address for a sportsbook, or null. Needs both the switch and a
  // real https address, so half a change shows the plain link, not a broken one.
  P.urlFor = function (key) {
    const l = Object.prototype.hasOwnProperty.call(LINKS, key) ? LINKS[key] : null;
    return l && l.on === true && /^https:\/\/[^\s"'<>]+$/.test(l.url) ? l.url : null;
  };

  // `safeName` is already escaped by market.js. The label sits right beside the
  // link: the FTC accepts "Paid link" there and says "affiliate link" is not clear.
  // No `noreferrer`: a sportsbook may use the referrer to credit the sign-up.
  P.html = function (key, safeName) {
    const url = P.urlFor(key);
    return url ? '<a class="book-link" href="' + url.replace(/&/g, '&amp;') +
      '" target="_blank" rel="noopener nofollow sponsored">' + safeName +
      '</a> <span class="paid-tag" style="font:500 11px/1.3 var(--font-body);color:var(--text-2);white-space:nowrap">Paid link</span>' : null;
  };
})();
