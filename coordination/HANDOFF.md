# Handoff

The live baton. Newest entry at the top; keep the last three, drop the rest —
git history holds the others.

Every entry carries **From**, **To**, **Date**, and a `## Next action` that
names something specific enough to start on without asking a question back.
"Continue the work" is not a next action.

Whoever writes an entry updates [`STATE.md`](STATE.md) in the same commit.

---

## 2026-12-30 — What most people miss, January 16 card (T-118, D-040)

**From:** Claude
**To:** CFL Owner
**Date:** 2026-12-30

- **Ask (owner):** "Can we generate fight intelligence now with 5.6", then "Yes,
  do the whole card" on the Rodriguez vs Garcia sample.
- **Where:** first section under "Where to bet" on `fight.html`, or top of
  Compare when a fight has no odds. `fight-notes.js` places it.
- **Covered:** 12 of the 13 listed fights. Urbina vs Valentin has none: Urbina
  was reported out hurt, and no replacement was named.
- **Main events now say five rounds.** Upcoming ones are stored as three.
- **To write the next card:** count from `fights` and `fight_rounds`, check the
  news for pull-outs, add the fight ids to `fight-notes.json`, run
  `node tests/fight-notes.test.js`.

## Next action

1. **Claude:** write notes for UFC Fight Night: Brady vs. Bonfim (January 23) if
   the owner wants them on every card.

---

## 2026-12-29 (g) — A home page that moves (T-117, D-039)

**From:** Claude
**To:** CFL Owner
**Date:** 2026-12-29

- **Ask (owner):** "i dont know how to explain what i am saying but the website
  feels dead", then "Yes, put it on the site" on the preview.
- **Why it felt dead:** the home page only knew the next card. That card was 18
  days off with prices on 2 of 13 fights, while a favorite had flipped on the
  card after it.
- **Home page:** moving price strip, up to five stories, What's new, a button per
  upcoming card, a countdown to fight day, facts that take turns on each fight,
  last-five bars, upsets on the last card, this day in UFC history. "Explore the
  site" and "What we track" are gone; the menu and How it works cover them.
- **Fight page:** "Worth knowing" facts, flags behind the names, last-five bars.
- **How it stays fresh:** `alive.js` reads live data. `home-extras.json` holds the
  two parts that look back and is rebuilt by `prerender.yml` every six hours.
- **Bug fixed on the way:** the odds chart read a view that took 39 seconds on a
  fight checked 54 times. The browser stops at 8, so busy fights said "not
  enough history". The page now works the same line out from the raw prices in
  about a second.
- No database change, no pick, no colour change.

## Next action

1. **CFL Owner:** open it on a phone over a few days and say if it still feels
   dead, and which part to drop.

---

## 2026-12-29 (f) — New navigation (T-116, D-038)

**From:** Claude
**To:** CFL Owner
**Date:** 2026-12-29

- **Ask (owner):** "The color scheme is realy not the problem is that
  navigation", then "Yes, put it on the site" on the working preview.
- **Menu:** Fights, Odds, Stats, Parlay. Fixed to the bottom on phones. Cardio is
  a tab inside Stats. Find a fighter is on every page.
- **Fight page:** the only place for a fight. Four tabs, Prev and Next, the card
  list down the left on a computer. The tab you are on is kept between fights.
- **Fight Card:** a row is one link; nothing opens in place. Back returns to the
  same spot.
- **Parlay:** Add to parlay beside each best price. The list is kept in the
  browser. It shows what the parlay pays at each single sportsbook.
- **Stats and Cardio:** each starts from the next card and links to its fights.
- No database change, no pick, no colour change.

## Next action

1. **CFL Owner:** use it on a phone and say what is still hard to find.
