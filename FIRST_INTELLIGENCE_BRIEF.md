# UFC 335: Oliveira vs. Lopes — Fight Intelligence brief

**Historical demonstration. Sample of the Cannon Fight Lab Intelligence Brief.**

This is a historical demonstration. The card took place on 2026-12-12. This sample was assembled on 2026-12-14 from data frozen on 2026-12-07 plus fight history from before the card. Results are deliberately left out: nothing that happened on or after 2026-12-12 is in it, so it reads as it would have before the first bout.

- **Event:** UFC 335: Oliveira vs. Lopes, 2026-12-12
- **Publication timestamp:** built 2026-12-14 20:15 UTC. Not published: this is a draft, and it has not been put on the site.
- **Market data as of:** 2026-12-07 14:52 UTC (the last sportsbook capture in it)
- **Labels:** every line carries one of four: VERIFIED STATISTIC, CALCULATED METRIC, EDITORIAL READING, REPORTED BY OTHERS.
- **This document contains no predictions and is not betting advice.** No winner is named and CFL gives no chance of winning.
- **How it was produced:** `build/brief-rows.js` read fight history through the public read-only API, keeping only fights at events dated before 2026-12-12 and never asking for a result of a bout on this card. Market prices, ages, reach, stance and career rates were not re-read after the card: they are the lines of the brief frozen on 2026-12-08 from data as of 2026-12-07 (`research/briefs/drafts/ufc-335-oliveira-vs-lopes.draft.json`), read back word for word. `build/publish-brief.js` built the brief (`research/briefs/drafts/ufc-335-oliveira-vs-lopes.v2.draft.json`) from those rows (`research/briefs/ufc-335.rows.json`) and the sourced reports (`research/briefs/ufc-335.developments.json`), and `build/render-brief-md.js` printed this document from it. A test checks that every frozen line is still there unchanged.
- **Branch:** `claude/loving-dirac-7yzbma-brief`. Nothing was written to the production database and nothing was published.

---

# PART 1: FREE PREVIEW

Exactly what a visitor who has not paid sees: the event overview, one whole fight (the main event), the list of what is behind the paywall, the sources and the limitations.

### Event overview

| Label | Line | Source and basis |
|---|---|---|
| **VERIFIED STATISTIC** | UFC 335: Oliveira vs. Lopes, 2026-12-12, Las Vegas, Nevada, USA (the location as UFCStats lists it). | UFCStats |
| **CALCULATED METRIC** | 13 bouts in this brief, each one checked against the official bout list on 2026-12-07. | UFC.com event page · method M1 |
| **CALCULATED METRIC** | 13 of 13 bouts have sportsbook prices that CFL captured. | Sportsbook prices (The Odds API) · method M2 |
| **CALCULATED METRIC** | 3 of 26 fighters have no completed fight on record at a UFC event: Chris Ewert, Quentin Pasley, Roque Conceicao. Their sections say so instead of showing statistics. | UFCStats · method M3 |
| **REPORTED BY OTHERS** | The official event page lists 13 bouts for Saturday 12 December at T-Mobile Arena, Las Vegas. | [UFC.com](https://www.ufc.com/event/ufc-335). Not confirmed by CFL. |
| **REPORTED BY OTHERS** | Reported as removed from this card before fight week: Pyfer vs Nickal (rescheduled to February 2027 after injuries on Nickal's side), Machado Garry vs Amosov and Santos vs Riley (moved to another event), Rodriguez vs Garcia (moved to headline a January event), Barber vs Judice and Veretennikov vs Humphrey (withdrawals, no replacement). | [Wikipedia, UFC 335](https://en.wikipedia.org/wiki/UFC_335). Not confirmed by CFL. |
| **REPORTED BY OTHERS** | Outlets note that the card and bout order are subject to change. | [SB Nation, via Yahoo Sports](https://sports.yahoo.com/general/articles/updated-ufc-335-fight-card-144300645.html), 2026-12-07. Not confirmed by CFL. |

### How to read this brief

| Label | What it means |
|---|---|
| **VERIFIED STATISTIC** | A figure taken as its source published it. CFL did not change it. |
| **CALCULATED METRIC** | CFL arithmetic on source figures: a count, a rate, a gap. The method is stated beside it. |
| **EDITORIAL READING** | What CFL makes of the figures. Neutral interpretation, built only from numbers printed in the same section. |
| **REPORTED BY OTHERS** | Something another outlet reported, named and linked. CFL has not confirmed it. |

**There is a fifth kind of line, a PREDICTION. This brief contains none: no winner is named, no chance of winning is given by CFL, and nothing here is betting advice.**

### What changed since this was written

This is a historical demonstration. The card took place on 2026-12-12. This sample was assembled on 2026-12-14 from data frozen on 2026-12-07 plus fight history from before the card. Results are deliberately left out: nothing that happened on or after 2026-12-12 is in it, so it reads as it would have before the first bout.

### Charles Oliveira vs Diego Lopes

*Lightweight · Main event · Main card*

**Talking points** (each restates a figure in this section; none is a forecast)

- **CALCULATED METRIC** Charles Oliveira has not fought in 280 days. *(from: Run and activity: Charles Oliveira)*
- **CALCULATED METRIC** Charles Oliveira has won 2 fights in a row at UFC events. *(from: Run and activity: Charles Oliveira)*
- **CALCULATED METRIC** Charles Oliveira's last 5 opponents were a combined 49-16 at UFC events going in. Diego Lopes's last 5 opponents were 48-11. *(from: Strength of opposition: Charles Oliveira; Strength of opposition: Diego Lopes)*
- **CALCULATED METRIC** Over the last five fights, Charles Oliveira landed 2.35 significant strikes a minute and Diego Lopes landed 4.08. *(from: Striking and grappling: last five fights)*
- **CALCULATED METRIC** Charles Oliveira has been stopped 9 times in 11 losses on record. *(from: Late rounds and how losses came)*

**Measured**

| Label | Line | Source and basis |
|---|---|---|
| **VERIFIED STATISTIC** | Charles Oliveira vs Diego Lopes is on the official bout list as a lightweight bout (checked 2026-12-07). | UFC.com event page |
| **CALCULATED METRIC** | Charles Oliveira is 25-11 in the fights CFL has on record from UFC events, plus 1 with no winner recorded. | UFCStats · 36 fights on record · method M4 |
| **CALCULATED METRIC** | Charles Oliveira last fought on 2026-03-07: a win over Max Holloway (Decision - Unanimous, round 5). That is 280 days before this card. | UFCStats · method M5 |
| **CALCULATED METRIC** | Charles Oliveira is 37. | UFCStats · method M6 |
| **VERIFIED STATISTIC** | Charles Oliveira's reach is 74 inches. | UFCStats |
| **VERIFIED STATISTIC** | Charles Oliveira fights orthodox. | UFCStats |
| **VERIFIED STATISTIC** | Charles Oliveira lands 3.2 significant strikes a minute. | UFCStats · career rate, last refreshed 2026-05-01 |
| **VERIFIED STATISTIC** | Charles Oliveira absorbs 3.0 significant strikes a minute. | UFCStats · career rate, last refreshed 2026-05-01 |
| **VERIFIED STATISTIC** | Charles Oliveira averages 2.3 takedowns per 15 minutes. | UFCStats · career rate, last refreshed 2026-05-01 |
| **VERIFIED STATISTIC** | Charles Oliveira stops 54% of takedowns attempted on them. | UFCStats · career rate, last refreshed 2026-05-01 |
| **CALCULATED METRIC** | Diego Lopes is 7-3 in the fights CFL has on record from UFC events. | UFCStats · 10 fights on record · method M4 |
| **CALCULATED METRIC** | Diego Lopes last fought on 2026-06-14: a win over Steve Garcia (KO/TKO, round 2). That is 181 days before this card. | UFCStats · method M5 |
| **CALCULATED METRIC** | Diego Lopes is 31. | UFCStats · method M6 |
| **VERIFIED STATISTIC** | Diego Lopes's reach is 72 inches. | UFCStats |
| **VERIFIED STATISTIC** | Diego Lopes fights orthodox. | UFCStats |
| **VERIFIED STATISTIC** | Diego Lopes lands 3.8 significant strikes a minute. | UFCStats · career rate, last refreshed 2026-05-01 (before the last fight above) |
| **VERIFIED STATISTIC** | Diego Lopes absorbs 4.7 significant strikes a minute. | UFCStats · career rate, last refreshed 2026-05-01 (before the last fight above) |
| **VERIFIED STATISTIC** | Diego Lopes averages 0.8 takedowns per 15 minutes. | UFCStats · career rate, last refreshed 2026-05-01 (before the last fight above) |
| **VERIFIED STATISTIC** | Diego Lopes stops 68% of takedowns attempted on them. | UFCStats · career rate, last refreshed 2026-05-01 (before the last fight above) |
| **CALCULATED METRIC** | Across 6 sportsbooks, with the bookmaker's margin removed, the market puts Charles Oliveira at 57% (captured 2026-12-07 14:52 UTC). | Sportsbook prices (The Odds API) · method M7 |
| **VERIFIED STATISTIC** | Best captured price on Charles Oliveira: -142 at Bovada. | Sportsbook prices (The Odds API) |
| **VERIFIED STATISTIC** | Best captured price on Diego Lopes: +126 at BetOnline.ag. | Sportsbook prices (The Odds API) |
| **CALCULATED METRIC** | The market has moved 1.7 points toward Diego Lopes since CFL's first broad capture on 2026-10-05 (3 sportsbooks compared). | Sportsbook prices (The Odds API) · method M8 |
| **CALCULATED METRIC** | Sportsbooks disagree by 1.2 points on this fight. | Sportsbook prices (The Odds API) · method M9 |

**Recent form: Charles Oliveira** **VERIFIED STATISTIC** *(UFCStats · last 5 of 37 fights on record (1 of them with no winner recorded), most recent first)*

| Date | Opponent | Result | Method | Round |
|---|---|---|---|---|
| 2026-03-07 | Max Holloway | Win | Decision - Unanimous | 5 |
| 2025-10-11 | Mateusz Gamrot | Win | Submission | 2 |
| 2025-06-28 | Ilia Topuria | Loss | KO/TKO | 1 |
| 2024-11-16 | Michael Chandler | Win | Decision - Unanimous | 5 |
| 2024-04-13 | Arman Tsarukyan | Loss | Decision - Split | 3 |

**Run and activity: Charles Oliveira** **CALCULATED METRIC** *(UFCStats · 37 fights on record · method M10)*

- Charles Oliveira has won 2 fights in a row.
- Charles Oliveira has fought 3 times in the 24 months before this card.
- Charles Oliveira comes in 280 days after the last fight on record. The gaps before the last 5 fights on record, most recent first: 147, 105, 224, 217, 308 days.

**Strength of opposition: Charles Oliveira** **CALCULATED METRIC** *(UFCStats · the opponents in the last 5 fights on record · method M11)*

| Opponent | Fought on | Opponent's record going in |
|---|---|---|
| Max Holloway | 2026-03-07 | 23-8 |
| Mateusz Gamrot | 2025-10-11 | 8-3 |
| Ilia Topuria | 2025-06-28 | 8-0 |
| Michael Chandler | 2024-11-16 | 2-3 |
| Arman Tsarukyan | 2024-04-13 | 8-2 |

- Charles Oliveira's last 5 opponents had a combined 49-16 record at UFC events going into those fights.

**Recent form: Diego Lopes** **VERIFIED STATISTIC** *(UFCStats · last 5 of 10 fights on record, most recent first)*

| Date | Opponent | Result | Method | Round |
|---|---|---|---|---|
| 2026-06-14 | Steve Garcia | Win | KO/TKO | 2 |
| 2026-01-31 | Alexander Volkanovski | Loss | Decision - Unanimous | 5 |
| 2025-09-13 | Jean Silva | Win | KO/TKO | 2 |
| 2025-04-12 | Alexander Volkanovski | Loss | Decision - Unanimous | 5 |
| 2024-09-14 | Brian Ortega | Win | Decision - Unanimous | 3 |

**Run and activity: Diego Lopes** **CALCULATED METRIC** *(UFCStats · 10 fights on record · method M10)*

- Diego Lopes has won the most recent fight on record.
- Diego Lopes has fought 4 times in the 24 months before this card.
- Diego Lopes comes in 181 days after the last fight on record. The gaps before the last 5 fights on record, most recent first: 134, 140, 154, 210, 77 days.

**Strength of opposition: Diego Lopes** **CALCULATED METRIC** *(UFCStats · the opponents in the last 5 fights on record · method M11)*

| Opponent | Fought on | Opponent's record going in |
|---|---|---|
| Steve Garcia | 2026-06-14 | 8-2 |
| Alexander Volkanovski | 2026-01-31 | 14-3 |
| Jean Silva | 2025-09-13 | 5-0 |
| Alexander Volkanovski | 2025-04-12 | 13-3 |
| Brian Ortega | 2024-09-14 | 8-3 (1 with no winner) |

- Diego Lopes's last 5 opponents had a combined 48-11 record at UFC events going into those fights.

**Striking and grappling: last five fights** **CALCULATED METRIC** *(UFCStats · Charles Oliveira: 5 fights, 75.3 minutes; Diego Lopes: 5 fights, 82.5 minutes · method M12)*

| Fighter | Fights | Minutes | Sig. strikes landed / min | Sig. strikes absorbed / min | Takedowns / 15 min | Time in control | Time being controlled |
|---|---|---|---|---|---|---|---|
| Charles Oliveira | 5 | 75.3 | 2.35 | 2.63 | 2.2 | 56% | 19% |
| Diego Lopes | 5 | 82.5 | 4.08 | 4.96 | 1.1 | 9% | 5% |

**Round by round: significant strikes** **CALCULATED METRIC** *(UFCStats · Charles Oliveira: 37 fights; Diego Lopes: 10 fights · method M13)*

| Fighter | Round | Rounds fought | Landed per round | Absorbed per round |
|---|---|---|---|---|
| Charles Oliveira | Round 1 | 37 | 13.1 | 13.2 |
| Charles Oliveira | Round 2 | 23 | 13.7 | 10.0 |
| Charles Oliveira | Round 3 and later | 16 | 9.6 | 11.2 |
| Diego Lopes | Round 1 | 10 | 17.6 | 12.1 |
| Diego Lopes | Round 2 | 7 | 17.9 | 23.3 |
| Diego Lopes | Round 3 and later | 9 | 17.9 | 29.3 |

**Late rounds and how losses came** **CALCULATED METRIC** *(UFCStats · Charles Oliveira: 37 fights; Diego Lopes: 10 fights · method M14)*

- 12 of Charles Oliveira's 37 fights on record reached round 3.
- In the 11 fights where round 3 lasted at least a minute, Charles Oliveira landed 3.47 significant strikes a minute in round 1 and 2.74 in round 3. Round 3 was 79% of the round 1 pace.
- Charles Oliveira's 11 losses on record: 5 by knockout or technical knockout (doctor stoppages included), 4 by submission, 2 by decision. Stopped 9 times.
- Charles Oliveira has scored 8 knockdowns and been knocked down 6 times in those 37 fights.
- 5 of Diego Lopes's 10 fights on record reached round 3.
- In the 5 fights where round 3 lasted at least a minute, Diego Lopes landed 3.52 significant strikes a minute in round 1 and 4.24 in round 3. Round 3 was 120% of the round 1 pace.
- Diego Lopes's 3 losses on record: 0 by knockout or technical knockout (doctor stoppages included), 0 by submission, 3 by decision. Stopped 0 times.
- Diego Lopes has scored 6 knockdowns and been knocked down 0 times in those 10 fights.

> This describes what happened in past fights. It is not a prediction. In CFL's own testing, cardio does not predict winners: late-round pace has gone with how long fights last, not with who wins them.

**CFL's reading** (interpretation, not a forecast)

- **EDITORIAL READING** Lopes is 6 years younger than Oliveira *(CFL's reading of the UFCStats figures above. A measured difference, not a forecast.)*
- **EDITORIAL READING** Takedown defence: Lopes 68%, Oliveira 54% *(CFL's reading of the UFCStats figures above. A measured difference, not a forecast.)*
- **EDITORIAL READING** Oliveira is 2" longer — a raw reach edge does not survive controlling for the betting line, so read it as physical context *(CFL's reading of the UFCStats figures above. A measured difference, not a forecast.)*

**Reported developments**

- **REPORTED BY OTHERS** Reported as a fight for the BMF title, which Oliveira holds. The official event page lists it as a lightweight bout and does not mention a title in its text. *([Forbes, via Yahoo Sports](https://sports.yahoo.com/mma/articles/alex-pereira-underdog-ufc-335-204411485.html), 2026-12-07. Not confirmed by CFL.)*
- **REPORTED BY OTHERS** Reported as Lopes's first fight at lightweight (Wikipedia cites MMA Junkie, 3 October 2026). *([Wikipedia, UFC 335](https://en.wikipedia.org/wiki/UFC_335). Not confirmed by CFL.)*

**Storyline**

- No storyline has been written for this fight.

### The rest of this brief is for members

The other 12 fights are written the same way, and members also get the card-level unusual findings.

- Alex Pereira vs Sergei Pavlovich (members)
- Brandon Moreno vs Charles Johnson (members)
- King Green vs Jared Gordon (members)
- Damian Pinas vs Chris Ewert (members)
- Kyler Phillips vs Ethyn Ewing (members)
- Chase Hooper vs Chris Padilla (members)
- Chris Gutierrez vs Cody Haddon (members)
- Quentin Pasley vs Junior Tafa (members)
- Jacqueline Cavalcanti vs Michelle Montague (members)
- Malcolm Wellmaker vs John Yannis (members)
- Angela Hill vs Shanelle Dyer (members)
- Roque Conceicao vs Nilson Rojas (members)

### Where the numbers come from

- **UFCStats.** Fighter records and career statistics, as published by UFCStats and collected by CFL's scraper.
- **Sportsbook prices (The Odds API).** Prices CFL captured from sportsbooks on its own schedule. Captures, not live quotes.
- **UFC.com event page.** The official bout list: who is fighting whom, at what weight, on which part of the card.
- **Published reports.** News outlets and Wikipedia, named and linked on each line. CFL did not witness these and repeats them as reported.
- **CFL Factor Lab.** CFL's own tests of which statistics have gone with winning, scored fight by fight.

### What this brief cannot tell you

- Prices are the last ones CFL captured, not live quotes. Check the sportsbook before acting on anything here.
- Movement is measured from CFL's first broad capture of a fight, across the sportsbooks quoting at both ends. CFL has never seen a sportsbook's opening line and does not claim to.
- Statistics describe fights that already happened. A measurable advantage is not a forecast, and nothing here is added up into one.
- This brief does not name a winner and is not betting advice.
- A fighter with no UFC fights on record has no UFC statistics. Where that is the case the brief says so instead of filling the gap.
- Fighter records are counted from the fight results CFL holds from UFC events, which can include Dana White's Contender Series. They are not a fighter's whole professional record.
- Career rates (strikes a minute, takedowns, takedown defence) are refreshed on CFL's schedule, not after every fight. Each one carries the date it was last refreshed, and they are left out for a fighter with fewer than three fights on record.
- Developments are things other people reported. Each names who reported it and links to it. CFL has not confirmed them independently, and a card can change after this brief was written.
- Storylines are written by a person and are opinion. Where none has been written, none is shown.
- Recent form, opposition records, round data and late-round figures count only the fights CFL holds from UFC events. A fighter's bouts elsewhere are not in them.
- Round-by-round figures come from small numbers of rounds. Each one shows how many rounds or fights are behind it, and is left out when there are too few.
- An opponent's record going into a fight is a count of wins and losses. It does not measure how good that opponent was.
- Talking points restate figures printed in the same section. They are not reasons to expect a result.

---

# PART 2: COMPLETE PREMIUM BRIEF

Everything a member sees: the overview again, the unusual findings across the card, then all 13 fights.

### Event overview

| Label | Line | Source and basis |
|---|---|---|
| **VERIFIED STATISTIC** | UFC 335: Oliveira vs. Lopes, 2026-12-12, Las Vegas, Nevada, USA (the location as UFCStats lists it). | UFCStats |
| **CALCULATED METRIC** | 13 bouts in this brief, each one checked against the official bout list on 2026-12-07. | UFC.com event page · method M1 |
| **CALCULATED METRIC** | 13 of 13 bouts have sportsbook prices that CFL captured. | Sportsbook prices (The Odds API) · method M2 |
| **CALCULATED METRIC** | 3 of 26 fighters have no completed fight on record at a UFC event: Chris Ewert, Quentin Pasley, Roque Conceicao. Their sections say so instead of showing statistics. | UFCStats · method M3 |
| **REPORTED BY OTHERS** | The official event page lists 13 bouts for Saturday 12 December at T-Mobile Arena, Las Vegas. | [UFC.com](https://www.ufc.com/event/ufc-335). Not confirmed by CFL. |
| **REPORTED BY OTHERS** | Reported as removed from this card before fight week: Pyfer vs Nickal (rescheduled to February 2027 after injuries on Nickal's side), Machado Garry vs Amosov and Santos vs Riley (moved to another event), Rodriguez vs Garcia (moved to headline a January event), Barber vs Judice and Veretennikov vs Humphrey (withdrawals, no replacement). | [Wikipedia, UFC 335](https://en.wikipedia.org/wiki/UFC_335). Not confirmed by CFL. |
| **REPORTED BY OTHERS** | Outlets note that the card and bout order are subject to change. | [SB Nation, via Yahoo Sports](https://sports.yahoo.com/general/articles/updated-ufc-335-fight-card-144300645.html), 2026-12-07. Not confirmed by CFL. |

### How to read this brief

| Label | What it means |
|---|---|
| **VERIFIED STATISTIC** | A figure taken as its source published it. CFL did not change it. |
| **CALCULATED METRIC** | CFL arithmetic on source figures: a count, a rate, a gap. The method is stated beside it. |
| **EDITORIAL READING** | What CFL makes of the figures. Neutral interpretation, built only from numbers printed in the same section. |
| **REPORTED BY OTHERS** | Something another outlet reported, named and linked. CFL has not confirmed it. |

**There is a fifth kind of line, a PREDICTION. This brief contains none: no winner is named, no chance of winning is given by CFL, and nothing here is betting advice.**

### What changed since this was written

This is a historical demonstration. The card took place on 2026-12-12. This sample was assembled on 2026-12-14 from data frozen on 2026-12-07 plus fight history from before the card. Results are deliberately left out: nothing that happened on or after 2026-12-12 is in it, so it reads as it would have before the first bout.

## Unusual findings on this card

| Label | Finding | Source and basis |
|---|---|---|
| **CALCULATED METRIC** | Longest layoff on the card: Chris Gutierrez, 434 days since the last fight on record. | UFCStats · 23 of 26 fighters have a fight on record · method M15 |
| **CALCULATED METRIC** | Most UFC fights on record: Charles Oliveira, 37. | UFCStats · 23 of 26 fighters have a fight on record · method M15 |
| **CALCULATED METRIC** | Fewest UFC fights on record among fighters who have any: Nilson Rojas, 1. | UFCStats · 23 of 26 fighters have a fight on record · method M15 |
| **CALCULATED METRIC** | Longest winning run coming in: Sergei Pavlovich and Damian Pinas, 3 fights in a row. | UFCStats · 23 of 26 fighters have a fight on record · method M15 |
| **CALCULATED METRIC** | 3 fighters on the card have no completed fight on record at a UFC event, so no UFC statistics: Chris Ewert, Quentin Pasley, Roque Conceicao. | UFCStats · 26 fighters on the card · method M15 |
| **CALCULATED METRIC** | Biggest age gap: 16 years, Angela Hill (41) vs Shanelle Dyer (25). | UFCStats · 10 of 13 fights with both ages on file · method M15 |
| **CALCULATED METRIC** | Biggest reach gap: 5 inches, Alex Pereira (79") vs Sergei Pavlovich (84"). | UFCStats · 10 of 13 fights with both reaches on file · method M15 |
| **CALCULATED METRIC** | Largest disagreement between sportsbooks: 4.3 points, on Alex Pereira vs Sergei Pavlovich. | Sportsbook prices (The Odds API) · 13 of 13 fights with prices from two or more sportsbooks · method M15 |
| **CALCULATED METRIC** | Largest market move since CFL's first broad capture: 2.3 points, toward Michelle Montague in Jacqueline Cavalcanti vs Michelle Montague. | Sportsbook prices (The Odds API) · 8 of 13 fights have a movement figure CFL will print · method M15 |

---

## 1. Charles Oliveira vs Diego Lopes

*Lightweight · Main event · Main card*

**Talking points** (each restates a figure in this section; none is a forecast)

- **CALCULATED METRIC** Charles Oliveira has not fought in 280 days. *(from: Run and activity: Charles Oliveira)*
- **CALCULATED METRIC** Charles Oliveira has won 2 fights in a row at UFC events. *(from: Run and activity: Charles Oliveira)*
- **CALCULATED METRIC** Charles Oliveira's last 5 opponents were a combined 49-16 at UFC events going in. Diego Lopes's last 5 opponents were 48-11. *(from: Strength of opposition: Charles Oliveira; Strength of opposition: Diego Lopes)*
- **CALCULATED METRIC** Over the last five fights, Charles Oliveira landed 2.35 significant strikes a minute and Diego Lopes landed 4.08. *(from: Striking and grappling: last five fights)*
- **CALCULATED METRIC** Charles Oliveira has been stopped 9 times in 11 losses on record. *(from: Late rounds and how losses came)*

**Measured**

| Label | Line | Source and basis |
|---|---|---|
| **VERIFIED STATISTIC** | Charles Oliveira vs Diego Lopes is on the official bout list as a lightweight bout (checked 2026-12-07). | UFC.com event page |
| **CALCULATED METRIC** | Charles Oliveira is 25-11 in the fights CFL has on record from UFC events, plus 1 with no winner recorded. | UFCStats · 36 fights on record · method M4 |
| **CALCULATED METRIC** | Charles Oliveira last fought on 2026-03-07: a win over Max Holloway (Decision - Unanimous, round 5). That is 280 days before this card. | UFCStats · method M5 |
| **CALCULATED METRIC** | Charles Oliveira is 37. | UFCStats · method M6 |
| **VERIFIED STATISTIC** | Charles Oliveira's reach is 74 inches. | UFCStats |
| **VERIFIED STATISTIC** | Charles Oliveira fights orthodox. | UFCStats |
| **VERIFIED STATISTIC** | Charles Oliveira lands 3.2 significant strikes a minute. | UFCStats · career rate, last refreshed 2026-05-01 |
| **VERIFIED STATISTIC** | Charles Oliveira absorbs 3.0 significant strikes a minute. | UFCStats · career rate, last refreshed 2026-05-01 |
| **VERIFIED STATISTIC** | Charles Oliveira averages 2.3 takedowns per 15 minutes. | UFCStats · career rate, last refreshed 2026-05-01 |
| **VERIFIED STATISTIC** | Charles Oliveira stops 54% of takedowns attempted on them. | UFCStats · career rate, last refreshed 2026-05-01 |
| **CALCULATED METRIC** | Diego Lopes is 7-3 in the fights CFL has on record from UFC events. | UFCStats · 10 fights on record · method M4 |
| **CALCULATED METRIC** | Diego Lopes last fought on 2026-06-14: a win over Steve Garcia (KO/TKO, round 2). That is 181 days before this card. | UFCStats · method M5 |
| **CALCULATED METRIC** | Diego Lopes is 31. | UFCStats · method M6 |
| **VERIFIED STATISTIC** | Diego Lopes's reach is 72 inches. | UFCStats |
| **VERIFIED STATISTIC** | Diego Lopes fights orthodox. | UFCStats |
| **VERIFIED STATISTIC** | Diego Lopes lands 3.8 significant strikes a minute. | UFCStats · career rate, last refreshed 2026-05-01 (before the last fight above) |
| **VERIFIED STATISTIC** | Diego Lopes absorbs 4.7 significant strikes a minute. | UFCStats · career rate, last refreshed 2026-05-01 (before the last fight above) |
| **VERIFIED STATISTIC** | Diego Lopes averages 0.8 takedowns per 15 minutes. | UFCStats · career rate, last refreshed 2026-05-01 (before the last fight above) |
| **VERIFIED STATISTIC** | Diego Lopes stops 68% of takedowns attempted on them. | UFCStats · career rate, last refreshed 2026-05-01 (before the last fight above) |
| **CALCULATED METRIC** | Across 6 sportsbooks, with the bookmaker's margin removed, the market puts Charles Oliveira at 57% (captured 2026-12-07 14:52 UTC). | Sportsbook prices (The Odds API) · method M7 |
| **VERIFIED STATISTIC** | Best captured price on Charles Oliveira: -142 at Bovada. | Sportsbook prices (The Odds API) |
| **VERIFIED STATISTIC** | Best captured price on Diego Lopes: +126 at BetOnline.ag. | Sportsbook prices (The Odds API) |
| **CALCULATED METRIC** | The market has moved 1.7 points toward Diego Lopes since CFL's first broad capture on 2026-10-05 (3 sportsbooks compared). | Sportsbook prices (The Odds API) · method M8 |
| **CALCULATED METRIC** | Sportsbooks disagree by 1.2 points on this fight. | Sportsbook prices (The Odds API) · method M9 |

**Recent form: Charles Oliveira** **VERIFIED STATISTIC** *(UFCStats · last 5 of 37 fights on record (1 of them with no winner recorded), most recent first)*

| Date | Opponent | Result | Method | Round |
|---|---|---|---|---|
| 2026-03-07 | Max Holloway | Win | Decision - Unanimous | 5 |
| 2025-10-11 | Mateusz Gamrot | Win | Submission | 2 |
| 2025-06-28 | Ilia Topuria | Loss | KO/TKO | 1 |
| 2024-11-16 | Michael Chandler | Win | Decision - Unanimous | 5 |
| 2024-04-13 | Arman Tsarukyan | Loss | Decision - Split | 3 |

**Run and activity: Charles Oliveira** **CALCULATED METRIC** *(UFCStats · 37 fights on record · method M10)*

- Charles Oliveira has won 2 fights in a row.
- Charles Oliveira has fought 3 times in the 24 months before this card.
- Charles Oliveira comes in 280 days after the last fight on record. The gaps before the last 5 fights on record, most recent first: 147, 105, 224, 217, 308 days.

**Strength of opposition: Charles Oliveira** **CALCULATED METRIC** *(UFCStats · the opponents in the last 5 fights on record · method M11)*

| Opponent | Fought on | Opponent's record going in |
|---|---|---|
| Max Holloway | 2026-03-07 | 23-8 |
| Mateusz Gamrot | 2025-10-11 | 8-3 |
| Ilia Topuria | 2025-06-28 | 8-0 |
| Michael Chandler | 2024-11-16 | 2-3 |
| Arman Tsarukyan | 2024-04-13 | 8-2 |

- Charles Oliveira's last 5 opponents had a combined 49-16 record at UFC events going into those fights.

**Recent form: Diego Lopes** **VERIFIED STATISTIC** *(UFCStats · last 5 of 10 fights on record, most recent first)*

| Date | Opponent | Result | Method | Round |
|---|---|---|---|---|
| 2026-06-14 | Steve Garcia | Win | KO/TKO | 2 |
| 2026-01-31 | Alexander Volkanovski | Loss | Decision - Unanimous | 5 |
| 2025-09-13 | Jean Silva | Win | KO/TKO | 2 |
| 2025-04-12 | Alexander Volkanovski | Loss | Decision - Unanimous | 5 |
| 2024-09-14 | Brian Ortega | Win | Decision - Unanimous | 3 |

**Run and activity: Diego Lopes** **CALCULATED METRIC** *(UFCStats · 10 fights on record · method M10)*

- Diego Lopes has won the most recent fight on record.
- Diego Lopes has fought 4 times in the 24 months before this card.
- Diego Lopes comes in 181 days after the last fight on record. The gaps before the last 5 fights on record, most recent first: 134, 140, 154, 210, 77 days.

**Strength of opposition: Diego Lopes** **CALCULATED METRIC** *(UFCStats · the opponents in the last 5 fights on record · method M11)*

| Opponent | Fought on | Opponent's record going in |
|---|---|---|
| Steve Garcia | 2026-06-14 | 8-2 |
| Alexander Volkanovski | 2026-01-31 | 14-3 |
| Jean Silva | 2025-09-13 | 5-0 |
| Alexander Volkanovski | 2025-04-12 | 13-3 |
| Brian Ortega | 2024-09-14 | 8-3 (1 with no winner) |

- Diego Lopes's last 5 opponents had a combined 48-11 record at UFC events going into those fights.

**Striking and grappling: last five fights** **CALCULATED METRIC** *(UFCStats · Charles Oliveira: 5 fights, 75.3 minutes; Diego Lopes: 5 fights, 82.5 minutes · method M12)*

| Fighter | Fights | Minutes | Sig. strikes landed / min | Sig. strikes absorbed / min | Takedowns / 15 min | Time in control | Time being controlled |
|---|---|---|---|---|---|---|---|
| Charles Oliveira | 5 | 75.3 | 2.35 | 2.63 | 2.2 | 56% | 19% |
| Diego Lopes | 5 | 82.5 | 4.08 | 4.96 | 1.1 | 9% | 5% |

**Round by round: significant strikes** **CALCULATED METRIC** *(UFCStats · Charles Oliveira: 37 fights; Diego Lopes: 10 fights · method M13)*

| Fighter | Round | Rounds fought | Landed per round | Absorbed per round |
|---|---|---|---|---|
| Charles Oliveira | Round 1 | 37 | 13.1 | 13.2 |
| Charles Oliveira | Round 2 | 23 | 13.7 | 10.0 |
| Charles Oliveira | Round 3 and later | 16 | 9.6 | 11.2 |
| Diego Lopes | Round 1 | 10 | 17.6 | 12.1 |
| Diego Lopes | Round 2 | 7 | 17.9 | 23.3 |
| Diego Lopes | Round 3 and later | 9 | 17.9 | 29.3 |

**Late rounds and how losses came** **CALCULATED METRIC** *(UFCStats · Charles Oliveira: 37 fights; Diego Lopes: 10 fights · method M14)*

- 12 of Charles Oliveira's 37 fights on record reached round 3.
- In the 11 fights where round 3 lasted at least a minute, Charles Oliveira landed 3.47 significant strikes a minute in round 1 and 2.74 in round 3. Round 3 was 79% of the round 1 pace.
- Charles Oliveira's 11 losses on record: 5 by knockout or technical knockout (doctor stoppages included), 4 by submission, 2 by decision. Stopped 9 times.
- Charles Oliveira has scored 8 knockdowns and been knocked down 6 times in those 37 fights.
- 5 of Diego Lopes's 10 fights on record reached round 3.
- In the 5 fights where round 3 lasted at least a minute, Diego Lopes landed 3.52 significant strikes a minute in round 1 and 4.24 in round 3. Round 3 was 120% of the round 1 pace.
- Diego Lopes's 3 losses on record: 0 by knockout or technical knockout (doctor stoppages included), 0 by submission, 3 by decision. Stopped 0 times.
- Diego Lopes has scored 6 knockdowns and been knocked down 0 times in those 10 fights.

> This describes what happened in past fights. It is not a prediction. In CFL's own testing, cardio does not predict winners: late-round pace has gone with how long fights last, not with who wins them.

**CFL's reading** (interpretation, not a forecast)

- **EDITORIAL READING** Lopes is 6 years younger than Oliveira *(CFL's reading of the UFCStats figures above. A measured difference, not a forecast.)*
- **EDITORIAL READING** Takedown defence: Lopes 68%, Oliveira 54% *(CFL's reading of the UFCStats figures above. A measured difference, not a forecast.)*
- **EDITORIAL READING** Oliveira is 2" longer — a raw reach edge does not survive controlling for the betting line, so read it as physical context *(CFL's reading of the UFCStats figures above. A measured difference, not a forecast.)*

**Reported developments**

- **REPORTED BY OTHERS** Reported as a fight for the BMF title, which Oliveira holds. The official event page lists it as a lightweight bout and does not mention a title in its text. *([Forbes, via Yahoo Sports](https://sports.yahoo.com/mma/articles/alex-pereira-underdog-ufc-335-204411485.html), 2026-12-07. Not confirmed by CFL.)*
- **REPORTED BY OTHERS** Reported as Lopes's first fight at lightweight (Wikipedia cites MMA Junkie, 3 October 2026). *([Wikipedia, UFC 335](https://en.wikipedia.org/wiki/UFC_335). Not confirmed by CFL.)*

**Storyline**

- No storyline has been written for this fight.

---

## 2. Alex Pereira vs Sergei Pavlovich

*Heavyweight · Main card*

**Talking points** (each restates a figure in this section; none is a forecast)

- **CALCULATED METRIC** Sergei Pavlovich has not fought in 196 days. *(from: Run and activity: Sergei Pavlovich)*
- **CALCULATED METRIC** Sergei Pavlovich has won 3 fights in a row at UFC events. *(from: Run and activity: Sergei Pavlovich)*
- **CALCULATED METRIC** Alex Pereira's last 5 opponents were a combined 46-10 at UFC events going in. Sergei Pavlovich's last 5 opponents were 35-12. *(from: Strength of opposition: Alex Pereira; Strength of opposition: Sergei Pavlovich)*
- **CALCULATED METRIC** Over the last five fights, Alex Pereira landed 4.88 significant strikes a minute and Sergei Pavlovich landed 2.99. *(from: Striking and grappling: last five fights)*
- **CALCULATED METRIC** Alex Pereira has been stopped 2 times in 3 losses on record. *(from: Late rounds and how losses came)*

**Measured**

| Label | Line | Source and basis |
|---|---|---|
| **VERIFIED STATISTIC** | Alex Pereira vs Sergei Pavlovich is on the official bout list as a heavyweight bout (checked 2026-12-07). | UFC.com event page |
| **CALCULATED METRIC** | Alex Pereira is 10-3 in the fights CFL has on record from UFC events. | UFCStats · 13 fights on record · method M4 |
| **CALCULATED METRIC** | Alex Pereira last fought on 2026-06-14: a loss to Ciryl Gane (KO/TKO, round 2). That is 181 days before this card. | UFCStats · method M5 |
| **CALCULATED METRIC** | Alex Pereira is 39. | UFCStats · method M6 |
| **VERIFIED STATISTIC** | Alex Pereira's reach is 79 inches. | UFCStats |
| **VERIFIED STATISTIC** | Alex Pereira fights orthodox. | UFCStats |
| **VERIFIED STATISTIC** | Alex Pereira lands 5.0 significant strikes a minute. | UFCStats · career rate, last refreshed 2026-05-01 (before the last fight above) |
| **VERIFIED STATISTIC** | Alex Pereira absorbs 3.7 significant strikes a minute. | UFCStats · career rate, last refreshed 2026-05-01 (before the last fight above) |
| **VERIFIED STATISTIC** | Alex Pereira averages 0.1 takedowns per 15 minutes. | UFCStats · career rate, last refreshed 2026-05-01 (before the last fight above) |
| **VERIFIED STATISTIC** | Alex Pereira stops 80% of takedowns attempted on them. | UFCStats · career rate, last refreshed 2026-05-01 (before the last fight above) |
| **CALCULATED METRIC** | Sergei Pavlovich is 9-3 in the fights CFL has on record from UFC events. | UFCStats · 12 fights on record · method M4 |
| **CALCULATED METRIC** | Sergei Pavlovich last fought on 2026-05-30: a win over Tallison Teixeira (KO/TKO, round 1). That is 196 days before this card. | UFCStats · method M5 |
| **CALCULATED METRIC** | Sergei Pavlovich is 34. | UFCStats · method M6 |
| **VERIFIED STATISTIC** | Sergei Pavlovich's reach is 84 inches. | UFCStats |
| **VERIFIED STATISTIC** | Sergei Pavlovich fights southpaw. | UFCStats |
| **VERIFIED STATISTIC** | Sergei Pavlovich lands 4.4 significant strikes a minute. | UFCStats · career rate, last refreshed 2026-05-01 (before the last fight above) |
| **VERIFIED STATISTIC** | Sergei Pavlovich absorbs 3.6 significant strikes a minute. | UFCStats · career rate, last refreshed 2026-05-01 (before the last fight above) |
| **VERIFIED STATISTIC** | Sergei Pavlovich averages 0.5 takedowns per 15 minutes. | UFCStats · career rate, last refreshed 2026-05-01 (before the last fight above) |
| **VERIFIED STATISTIC** | Sergei Pavlovich stops 75% of takedowns attempted on them. | UFCStats · career rate, last refreshed 2026-05-01 (before the last fight above) |
| **CALCULATED METRIC** | Across 5 sportsbooks, with the bookmaker's margin removed, the market puts Sergei Pavlovich at 63% (captured 2026-12-07 14:52 UTC). | Sportsbook prices (The Odds API) · method M7 |
| **VERIFIED STATISTIC** | Best captured price on Alex Pereira: +180 at DraftKings. | Sportsbook prices (The Odds API) |
| **VERIFIED STATISTIC** | Best captured price on Sergei Pavlovich: -177 at BetOnline.ag. | Sportsbook prices (The Odds API) |
| **CALCULATED METRIC** | CFL's movement figure for this fight is withheld: the stored figure does not agree with the prices CFL captured, which have barely changed since 19 October. | Sportsbook prices (The Odds API) · method M16 |
| **CALCULATED METRIC** | Sportsbooks disagree by 4.3 points on this fight. | Sportsbook prices (The Odds API) · method M9 |

**Recent form: Alex Pereira** **VERIFIED STATISTIC** *(UFCStats · last 5 of 13 fights on record, most recent first)*

| Date | Opponent | Result | Method | Round |
|---|---|---|---|---|
| 2026-06-14 | Ciryl Gane | Loss | KO/TKO | 2 |
| 2025-10-04 | Magomed Ankalaev | Win | KO/TKO | 1 |
| 2025-03-08 | Magomed Ankalaev | Loss | Decision - Unanimous | 5 |
| 2024-10-05 | Khalil Rountree Jr. | Win | KO/TKO | 4 |
| 2024-06-29 | Jiri Prochazka | Win | KO/TKO | 2 |

**Run and activity: Alex Pereira** **CALCULATED METRIC** *(UFCStats · 13 fights on record · method M10)*

- Alex Pereira has lost the most recent fight on record.
- Alex Pereira has fought 3 times in the 24 months before this card.
- Alex Pereira comes in 181 days after the last fight on record. The gaps before the last 5 fights on record, most recent first: 253, 210, 154, 98, 77 days.

**Strength of opposition: Alex Pereira** **CALCULATED METRIC** *(UFCStats · the opponents in the last 5 fights on record · method M11)*

| Opponent | Fought on | Opponent's record going in |
|---|---|---|
| Ciryl Gane | 2026-06-14 | 10-2 (1 with no winner) |
| Magomed Ankalaev | 2025-10-04 | 12-1 (2 with no winner) |
| Magomed Ankalaev | 2025-03-08 | 11-1 (2 with no winner) |
| Khalil Rountree Jr. | 2024-10-05 | 9-5 (1 with no winner) |
| Jiri Prochazka | 2024-06-29 | 4-1 |

- Alex Pereira's last 5 opponents had a combined 46-10 record at UFC events going into those fights.

**Recent form: Sergei Pavlovich** **VERIFIED STATISTIC** *(UFCStats · last 5 of 12 fights on record, most recent first)*

| Date | Opponent | Result | Method | Round |
|---|---|---|---|---|
| 2026-05-30 | Tallison Teixeira | Win | KO/TKO | 1 |
| 2025-08-23 | Waldo Cortes Acosta | Win | Decision - Unanimous | 3 |
| 2025-02-01 | Jairzinho Rozenstruik | Win | Decision - Unanimous | 3 |
| 2024-06-22 | Alexander Volkov | Loss | Decision - Unanimous | 3 |
| 2023-11-11 | Tom Aspinall | Loss | KO/TKO | 1 |

**Run and activity: Sergei Pavlovich** **CALCULATED METRIC** *(UFCStats · 12 fights on record · method M10)*

- Sergei Pavlovich has won 3 fights in a row.
- Sergei Pavlovich has fought 3 times in the 24 months before this card.
- Sergei Pavlovich comes in 196 days after the last fight on record. The gaps before the last 5 fights on record, most recent first: 280, 203, 224, 224, 203 days.

**Strength of opposition: Sergei Pavlovich** **CALCULATED METRIC** *(UFCStats · the opponents in the last 5 fights on record · method M11)*

| Opponent | Fought on | Opponent's record going in |
|---|---|---|
| Tallison Teixeira | 2026-05-30 | 2-1 |
| Waldo Cortes Acosta | 2025-08-23 | 7-1 |
| Jairzinho Rozenstruik | 2025-02-01 | 9-5 |
| Alexander Volkov | 2024-06-22 | 11-4 |
| Tom Aspinall | 2023-11-11 | 6-1 |

- Sergei Pavlovich's last 5 opponents had a combined 35-12 record at UFC events going into those fights.

**Striking and grappling: last five fights** **CALCULATED METRIC** *(UFCStats · Alex Pereira: 5 fights, 57.5 minutes; Sergei Pavlovich: 5 fights, 46.8 minutes · method M12)*

| Fighter | Fights | Minutes | Sig. strikes landed / min | Sig. strikes absorbed / min | Takedowns / 15 min | Time in control | Time being controlled |
|---|---|---|---|---|---|---|---|
| Alex Pereira | 5 | 57.5 | 4.88 | 3.82 | 0.0 | 1% | 12% |
| Sergei Pavlovich | 5 | 46.8 | 2.99 | 3.31 | 0.6 | 14% | 0% |

**Round by round: significant strikes** **CALCULATED METRIC** *(UFCStats · Alex Pereira: 13 fights; Sergei Pavlovich: 12 fights · method M13)*

| Fighter | Round | Rounds fought | Landed per round | Absorbed per round |
|---|---|---|---|---|
| Alex Pereira | Round 1 | 13 | 18.3 | 11.8 |
| Alex Pereira | Round 2 | 10 | 18.9 | 18.7 |
| Alex Pereira | Round 3 and later | 10 | 27.0 | 17.7 |
| Sergei Pavlovich | Round 1 | 12 | 15.7 | 10.5 |
| Sergei Pavlovich | Round 2 | 3 | 13.3 | 19.0 |
| Sergei Pavlovich | Round 3 and later | 3 | 19.0 | 14.7 |

**Late rounds and how losses came** **CALCULATED METRIC** *(UFCStats · Alex Pereira: 13 fights; Sergei Pavlovich: 12 fights · method M14)*

- 5 of Alex Pereira's 13 fights on record reached round 3.
- In the 5 fights where round 3 lasted at least a minute, Alex Pereira landed 3.32 significant strikes a minute in round 1 and 5.72 in round 3. Round 3 was 172% of the round 1 pace.
- Alex Pereira's 3 losses on record: 2 by knockout or technical knockout (doctor stoppages included), 0 by submission, 1 by decision. Stopped 2 times.
- Alex Pereira has scored 7 knockdowns and been knocked down 2 times in those 13 fights.
- 3 of Sergei Pavlovich's 12 fights on record reached round 3.
- In the 3 fights where round 3 lasted at least a minute, Sergei Pavlovich landed 2.33 significant strikes a minute in round 1 and 3.80 in round 3. Round 3 was 163% of the round 1 pace.
- Sergei Pavlovich's 3 losses on record: 2 by knockout or technical knockout (doctor stoppages included), 0 by submission, 1 by decision. Stopped 2 times.
- Sergei Pavlovich has scored 8 knockdowns and been knocked down 1 time in those 12 fights.

> This describes what happened in past fights. It is not a prediction. In CFL's own testing, cardio does not predict winners: late-round pace has gone with how long fights last, not with who wins them.

**CFL's reading** (interpretation, not a forecast)

- **EDITORIAL READING** Pavlovich is 5 years younger than Pereira *(CFL's reading of the UFCStats figures above. A measured difference, not a forecast.)*
- **EDITORIAL READING** Pavlovich is 5" longer — a raw reach edge does not survive controlling for the betting line, so read it as physical context *(CFL's reading of the UFCStats figures above. A measured difference, not a forecast.)*

**Reported developments**

- **REPORTED BY OTHERS** Reported that Pereira is looking for his first win at heavyweight. *([Forbes, via Yahoo Sports](https://sports.yahoo.com/mma/articles/alex-pereira-underdog-ufc-335-204411485.html), 2026-12-07. Not confirmed by CFL.)*
- **REPORTED BY OTHERS** Wikipedia describes this as a five-round co-main event. The official event page does not state the number of rounds. *([Wikipedia, UFC 335](https://en.wikipedia.org/wiki/UFC_335). Not confirmed by CFL.)*

**Storyline**

- No storyline has been written for this fight.

---

## 3. Brandon Moreno vs Charles Johnson

*Flyweight · Main card*

**Talking points** (each restates a figure in this section; none is a forecast)

- **CALCULATED METRIC** Charles Johnson has not fought in 119 days. *(from: Run and activity: Charles Johnson)*
- **CALCULATED METRIC** Brandon Moreno's last 5 opponents were a combined 20-6 at UFC events going in. Charles Johnson's last 5 opponents were 20-11. *(from: Strength of opposition: Brandon Moreno; Strength of opposition: Charles Johnson)*
- **CALCULATED METRIC** Over the last five fights, Brandon Moreno landed 3.86 significant strikes a minute and Charles Johnson landed 4.23. *(from: Striking and grappling: last five fights)*
- **CALCULATED METRIC** Brandon Moreno has been stopped 1 time in 7 losses on record. *(from: Late rounds and how losses came)*
- **CALCULATED METRIC** Charles Johnson has been stopped 2 times in 7 losses on record. *(from: Late rounds and how losses came)*

**Measured**

| Label | Line | Source and basis |
|---|---|---|
| **VERIFIED STATISTIC** | Brandon Moreno vs Charles Johnson is on the official bout list as a flyweight bout (checked 2026-12-07). | UFC.com event page |
| **CALCULATED METRIC** | Brandon Moreno is 12-7 in the fights CFL has on record from UFC events, plus 2 with no winner recorded. | UFCStats · 19 fights on record · method M4 |
| **CALCULATED METRIC** | Brandon Moreno last fought on 2026-09-12: a win over Joseph Morales (Decision - Split, round 3). That is 91 days before this card. | UFCStats · method M5 |
| **CALCULATED METRIC** | Brandon Moreno is 33. | UFCStats · method M6 |
| **VERIFIED STATISTIC** | Brandon Moreno's reach is 70 inches. | UFCStats |
| **VERIFIED STATISTIC** | Brandon Moreno fights orthodox. | UFCStats |
| **VERIFIED STATISTIC** | Brandon Moreno lands 3.9 significant strikes a minute. | UFCStats · career rate, last refreshed 2026-05-01 (before the last fight above) |
| **VERIFIED STATISTIC** | Brandon Moreno absorbs 3.7 significant strikes a minute. | UFCStats · career rate, last refreshed 2026-05-01 (before the last fight above) |
| **VERIFIED STATISTIC** | Brandon Moreno averages 1.4 takedowns per 15 minutes. | UFCStats · career rate, last refreshed 2026-05-01 (before the last fight above) |
| **VERIFIED STATISTIC** | Brandon Moreno stops 67% of takedowns attempted on them. | UFCStats · career rate, last refreshed 2026-05-01 (before the last fight above) |
| **CALCULATED METRIC** | Charles Johnson is 9-7 in the fights CFL has on record from UFC events. | UFCStats · 16 fights on record · method M4 |
| **CALCULATED METRIC** | Charles Johnson last fought on 2026-08-15: a win over Eduardo Chapolin (Submission, round 3). That is 119 days before this card. | UFCStats · method M5 |
| **CALCULATED METRIC** | Charles Johnson is 35. | UFCStats · method M6 |
| **VERIFIED STATISTIC** | Charles Johnson's reach is 70 inches. | UFCStats |
| **VERIFIED STATISTIC** | Charles Johnson fights switch. | UFCStats |
| **VERIFIED STATISTIC** | Charles Johnson lands 4.6 significant strikes a minute. | UFCStats · career rate, last refreshed 2026-05-01 (before the last fight above) |
| **VERIFIED STATISTIC** | Charles Johnson absorbs 3.9 significant strikes a minute. | UFCStats · career rate, last refreshed 2026-05-01 (before the last fight above) |
| **VERIFIED STATISTIC** | Charles Johnson averages 0.4 takedowns per 15 minutes. | UFCStats · career rate, last refreshed 2026-05-01 (before the last fight above) |
| **VERIFIED STATISTIC** | Charles Johnson stops 66% of takedowns attempted on them. | UFCStats · career rate, last refreshed 2026-05-01 (before the last fight above) |
| **CALCULATED METRIC** | Across 6 sportsbooks, with the bookmaker's margin removed, the market puts Brandon Moreno at 67% (captured 2026-12-07 14:52 UTC). | Sportsbook prices (The Odds API) · method M7 |
| **VERIFIED STATISTIC** | Best captured price on Brandon Moreno: -235 at Bovada. | Sportsbook prices (The Odds API) |
| **VERIFIED STATISTIC** | Best captured price on Charles Johnson: +200 at BetMGM. | Sportsbook prices (The Odds API) |
| **CALCULATED METRIC** | The market has moved 1.8 points toward Brandon Moreno since CFL's first broad capture on 2026-12-04 (3 sportsbooks compared). | Sportsbook prices (The Odds API) · method M8 |
| **CALCULATED METRIC** | Sportsbooks disagree by 1.9 points on this fight. | Sportsbook prices (The Odds API) · method M9 |

**Recent form: Brandon Moreno** **VERIFIED STATISTIC** *(UFCStats · last 5 of 21 fights on record (2 of them with no winner recorded), most recent first)*

| Date | Opponent | Result | Method | Round |
|---|---|---|---|---|
| 2026-09-12 | Joseph Morales | Win | Decision - Split | 3 |
| 2026-02-28 | Lone'er Kavanagh | Loss | Decision - Unanimous | 5 |
| 2025-12-06 | Tatsuro Taira | Loss | KO/TKO | 2 |
| 2025-03-29 | Steve Erceg | Win | Decision - Unanimous | 5 |
| 2024-11-02 | Amir Albazi | Win | Decision - Unanimous | 5 |

**Run and activity: Brandon Moreno** **CALCULATED METRIC** *(UFCStats · 21 fights on record · method M10)*

- Brandon Moreno has won the most recent fight on record.
- Brandon Moreno has fought 4 times in the 24 months before this card.
- Brandon Moreno comes in 91 days after the last fight on record. The gaps before the last 5 fights on record, most recent first: 196, 84, 252, 147, 252 days.

**Strength of opposition: Brandon Moreno** **CALCULATED METRIC** *(UFCStats · the opponents in the last 5 fights on record · method M11)*

| Opponent | Fought on | Opponent's record going in |
|---|---|---|
| Joseph Morales | 2026-09-12 | 3-2 |
| Lone'er Kavanagh | 2026-02-28 | 2-1 |
| Tatsuro Taira | 2025-12-06 | 7-1 |
| Steve Erceg | 2025-03-29 | 3-2 |
| Amir Albazi | 2024-11-02 | 5-0 |

- Brandon Moreno's last 5 opponents had a combined 20-6 record at UFC events going into those fights.

**Recent form: Charles Johnson** **VERIFIED STATISTIC** *(UFCStats · last 5 of 16 fights on record, most recent first)*

| Date | Opponent | Result | Method | Round |
|---|---|---|---|---|
| 2026-08-15 | Eduardo Chapolin | Win | Submission | 3 |
| 2026-06-27 | Asu Almabayev | Loss | Submission | 3 |
| 2026-03-14 | Bruno Silva | Win | Decision - Split | 3 |
| 2026-01-24 | Alex Perez | Loss | KO/TKO | 1 |
| 2025-08-23 | Lone'er Kavanagh | Win | KO/TKO | 2 |

**Run and activity: Charles Johnson** **CALCULATED METRIC** *(UFCStats · 16 fights on record · method M10)*

- Charles Johnson has won the most recent fight on record.
- Charles Johnson has fought 6 times in the 24 months before this card.
- Charles Johnson comes in 119 days after the last fight on record. The gaps before the last 5 fights on record, most recent first: 49, 105, 49, 154, 175 days.

**Strength of opposition: Charles Johnson** **CALCULATED METRIC** *(UFCStats · the opponents in the last 5 fights on record · method M11)*

| Opponent | Fought on | Opponent's record going in |
|---|---|---|
| Eduardo Chapolin | 2026-08-15 | 0-0 |
| Asu Almabayev | 2026-06-27 | 6-1 |
| Bruno Silva | 2026-03-14 | 5-4 (1 with no winner) |
| Alex Perez | 2026-01-24 | 7-6 |
| Lone'er Kavanagh | 2025-08-23 | 2-0 |

- Charles Johnson's last 5 opponents had a combined 20-11 record at UFC events going into those fights, and 1 of them had no earlier fight on record.

**Striking and grappling: last five fights** **CALCULATED METRIC** *(UFCStats · Brandon Moreno: 5 fights, 97.4 minutes; Charles Johnson: 5 fights, 53.0 minutes · method M12)*

| Fighter | Fights | Minutes | Sig. strikes landed / min | Sig. strikes absorbed / min | Takedowns / 15 min | Time in control | Time being controlled |
|---|---|---|---|---|---|---|---|
| Brandon Moreno | 5 | 97.4 | 3.86 | 3.85 | 0.5 | 12% | 5% |
| Charles Johnson | 5 | 53.0 | 4.23 | 4.79 | 0.3 | 2% | 28% |

**Round by round: significant strikes** **CALCULATED METRIC** *(UFCStats · Brandon Moreno: 21 fights; Charles Johnson: 16 fights · method M13)*

| Fighter | Round | Rounds fought | Landed per round | Absorbed per round |
|---|---|---|---|---|
| Brandon Moreno | Round 1 | 21 | 15.9 | 14.9 |
| Brandon Moreno | Round 2 | 19 | 19.9 | 19.1 |
| Brandon Moreno | Round 3 and later | 33 | 20.1 | 19.3 |
| Charles Johnson | Round 1 | 16 | 17.1 | 19.8 |
| Charles Johnson | Round 2 | 14 | 23.6 | 20.6 |
| Charles Johnson | Round 3 and later | 13 | 25.5 | 14.8 |

**Late rounds and how losses came** **CALCULATED METRIC** *(UFCStats · Brandon Moreno: 21 fights; Charles Johnson: 16 fights · method M14)*

- 17 of Brandon Moreno's 21 fights on record reached round 3.
- In the 17 fights where round 3 lasted at least a minute, Brandon Moreno landed 3.53 significant strikes a minute in round 1 and 4.00 in round 3. Round 3 was 113% of the round 1 pace.
- Brandon Moreno's 7 losses on record: 1 by knockout or technical knockout (doctor stoppages included), 0 by submission, 6 by decision. Stopped 1 time.
- Brandon Moreno has scored 4 knockdowns and been knocked down 5 times in those 21 fights.
- 13 of Charles Johnson's 16 fights on record reached round 3.
- In the 12 fights where round 3 lasted at least a minute, Charles Johnson landed 2.88 significant strikes a minute in round 1 and 5.86 in round 3. Round 3 was 203% of the round 1 pace.
- Charles Johnson's 7 losses on record: 1 by knockout or technical knockout (doctor stoppages included), 1 by submission, 5 by decision. Stopped 2 times.
- Charles Johnson has scored 4 knockdowns and been knocked down 4 times in those 16 fights.

> This describes what happened in past fights. It is not a prediction. In CFL's own testing, cardio does not predict winners: late-round pace has gone with how long fights last, not with who wins them.

**CFL's reading** (interpretation, not a forecast)

- No reading for this fight: the measured lines above do not differ enough to say anything.

**Reported developments**

- Nothing reported for this fight that CFL could source.

**Storyline**

- No storyline has been written for this fight.

---

## 4. King Green vs Jared Gordon

*Catchweight · Main card*

**Talking points** (each restates a figure in this section; none is a forecast)

- **CALCULATED METRIC** King Green has not fought in 70 days. *(from: Run and activity: King Green)*
- **CALCULATED METRIC** Jared Gordon has lost 3 fights in a row at UFC events. *(from: Run and activity: Jared Gordon)*
- **CALCULATED METRIC** King Green's last 5 opponents were a combined 31-30 at UFC events going in. Jared Gordon's last 5 opponents were 55-35. *(from: Strength of opposition: King Green; Strength of opposition: Jared Gordon)*
- **CALCULATED METRIC** Over the last five fights, King Green landed 7.25 significant strikes a minute and Jared Gordon landed 4.84. *(from: Striking and grappling: last five fights)*
- **CALCULATED METRIC** King Green has been stopped 7 times in 13 losses on record. *(from: Late rounds and how losses came)*

**Measured**

| Label | Line | Source and basis |
|---|---|---|
| **VERIFIED STATISTIC** | King Green vs Jared Gordon is on the official bout list as a catchweight bout (checked 2026-12-07). | UFC.com event page |
| **CALCULATED METRIC** | King Green is 17-13 in the fights CFL has on record from UFC events, plus 2 with no winner recorded. | UFCStats · 30 fights on record · method M4 |
| **CALCULATED METRIC** | King Green last fought on 2026-10-03: a loss to Esteban Ribovics (KO/TKO, round 1). That is 70 days before this card. | UFCStats · method M5 |
| **CALCULATED METRIC** | King Green is 40. | UFCStats · method M6 |
| **VERIFIED STATISTIC** | King Green's reach is 71 inches. | UFCStats |
| **VERIFIED STATISTIC** | King Green fights orthodox. | UFCStats |
| **VERIFIED STATISTIC** | King Green lands 6.5 significant strikes a minute. | UFCStats · career rate, last refreshed 2026-05-01 (before the last fight above) |
| **VERIFIED STATISTIC** | King Green absorbs 3.7 significant strikes a minute. | UFCStats · career rate, last refreshed 2026-05-01 (before the last fight above) |
| **VERIFIED STATISTIC** | King Green averages 1.3 takedowns per 15 minutes. | UFCStats · career rate, last refreshed 2026-05-01 (before the last fight above) |
| **VERIFIED STATISTIC** | King Green stops 71% of takedowns attempted on them. | UFCStats · career rate, last refreshed 2026-05-01 (before the last fight above) |
| **CALCULATED METRIC** | Jared Gordon is 9-9 in the fights CFL has on record from UFC events, plus 1 with no winner recorded. | UFCStats · 18 fights on record · method M4 |
| **CALCULATED METRIC** | Jared Gordon last fought on 2026-11-14: a loss to Melquizael Costa (Decision - Unanimous, round 3). That is 28 days before this card. | UFCStats · method M5 |
| **CALCULATED METRIC** | Jared Gordon is 38. | UFCStats · method M6 |
| **VERIFIED STATISTIC** | Jared Gordon's reach is 68 inches. | UFCStats |
| **VERIFIED STATISTIC** | Jared Gordon fights orthodox. | UFCStats |
| **VERIFIED STATISTIC** | Jared Gordon lands 5.3 significant strikes a minute. | UFCStats · career rate, last refreshed 2026-05-01 (before the last fight above) |
| **VERIFIED STATISTIC** | Jared Gordon absorbs 4.1 significant strikes a minute. | UFCStats · career rate, last refreshed 2026-05-01 (before the last fight above) |
| **VERIFIED STATISTIC** | Jared Gordon averages 2.1 takedowns per 15 minutes. | UFCStats · career rate, last refreshed 2026-05-01 (before the last fight above) |
| **VERIFIED STATISTIC** | Jared Gordon stops 60% of takedowns attempted on them. | UFCStats · career rate, last refreshed 2026-05-01 (before the last fight above) |
| **CALCULATED METRIC** | Across 4 sportsbooks, with the bookmaker's margin removed, the market puts King Green at 68% (captured 2026-12-07 14:52 UTC). | Sportsbook prices (The Odds API) · method M7 |
| **VERIFIED STATISTIC** | Best captured price on King Green: -225 at BetOnline.ag. | Sportsbook prices (The Odds API) |
| **VERIFIED STATISTIC** | Best captured price on Jared Gordon: +205 at BetRivers. | Sportsbook prices (The Odds API) |
| **CALCULATED METRIC** | No movement figure yet: CFL first captured this fight across three sportsbooks on 2026-12-07, and there is no later capture to compare it with. | Sportsbook prices (The Odds API) · method M16 |
| **CALCULATED METRIC** | Sportsbooks disagree by 2.2 points on this fight. | Sportsbook prices (The Odds API) · method M9 |

**Recent form: King Green** **VERIFIED STATISTIC** *(UFCStats · last 5 of 32 fights on record (2 of them with no winner recorded), most recent first)*

| Date | Opponent | Result | Method | Round |
|---|---|---|---|---|
| 2026-10-03 | Esteban Ribovics | Loss | KO/TKO | 1 |
| 2026-07-11 | Terrance McKinney | Win | KO/TKO | 1 |
| 2026-05-09 | Jeremy Stephens | Win | Submission | 1 |
| 2026-02-28 | Daniel Zellhuber | Win | KO/TKO | 2 |
| 2025-12-13 | Lance Gibson Jr. | Win | Decision - Split | 3 |

**Run and activity: King Green** **CALCULATED METRIC** *(UFCStats · 32 fights on record · method M10)*

- King Green has lost the most recent fight on record.
- King Green has fought 6 times in the 24 months before this card.
- King Green comes in 70 days after the last fight on record. The gaps before the last 5 fights on record, most recent first: 84, 63, 70, 77, 280 days.

**Strength of opposition: King Green** **CALCULATED METRIC** *(UFCStats · the opponents in the last 5 fights on record · method M11)*

| Opponent | Fought on | Opponent's record going in |
|---|---|---|
| Esteban Ribovics | 2026-10-03 | 5-3 |
| Terrance McKinney | 2026-07-11 | 8-5 |
| Jeremy Stephens | 2026-05-09 | 15-19 (1 with no winner) |
| Daniel Zellhuber | 2026-02-28 | 3-3 |
| Lance Gibson Jr. | 2025-12-13 | 0-0 |

- King Green's last 5 opponents had a combined 31-30 record at UFC events going into those fights, and 1 of them had no earlier fight on record.

**Recent form: Jared Gordon** **VERIFIED STATISTIC** *(UFCStats · last 5 of 19 fights on record (1 of them with no winner recorded), most recent first)*

| Date | Opponent | Result | Method | Round |
|---|---|---|---|---|
| 2026-11-14 | Melquizael Costa | Loss | Decision - Unanimous | 3 |
| 2026-05-09 | Jim Miller | Loss | Submission | 1 |
| 2025-09-13 | Rafa Garcia | Loss | KO/TKO | 3 |
| 2025-05-17 | Thiago Moises | Win | KO/TKO | 1 |
| 2024-06-22 | Nasrat Haqparast | Loss | Decision - Split | 3 |

**Run and activity: Jared Gordon** **CALCULATED METRIC** *(UFCStats · 19 fights on record · method M10)*

- Jared Gordon has lost 3 fights in a row.
- Jared Gordon has fought 4 times in the 24 months before this card.
- Jared Gordon comes in 28 days after the last fight on record. The gaps before the last 5 fights on record, most recent first: 189, 238, 119, 329, 224 days.

**Strength of opposition: Jared Gordon** **CALCULATED METRIC** *(UFCStats · the opponents in the last 5 fights on record · method M11)*

| Opponent | Fought on | Opponent's record going in |
|---|---|---|
| Melquizael Costa | 2026-11-14 | 7-3 |
| Jim Miller | 2026-05-09 | 27-18 (1 with no winner) |
| Rafa Garcia | 2025-09-13 | 5-4 |
| Thiago Moises | 2025-05-17 | 8-6 |
| Nasrat Haqparast | 2024-06-22 | 8-4 |

- Jared Gordon's last 5 opponents had a combined 55-35 record at UFC events going into those fights.

**Striking and grappling: last five fights** **CALCULATED METRIC** *(UFCStats · King Green: 5 fights, 38.4 minutes; Jared Gordon: 5 fights, 49.6 minutes · method M12)*

| Fighter | Fights | Minutes | Sig. strikes landed / min | Sig. strikes absorbed / min | Takedowns / 15 min | Time in control | Time being controlled |
|---|---|---|---|---|---|---|---|
| King Green | 5 | 38.4 | 7.25 | 3.44 | 2.0 | 12% | 10% |
| Jared Gordon | 5 | 49.6 | 4.84 | 6.16 | 2.4 | 28% | 5% |

**Round by round: significant strikes** **CALCULATED METRIC** *(UFCStats · King Green: 32 fights; Jared Gordon: 19 fights · method M13)*

| Fighter | Round | Rounds fought | Landed per round | Absorbed per round |
|---|---|---|---|---|
| King Green | Round 1 | 32 | 25.2 | 17.0 |
| King Green | Round 2 | 20 | 32.5 | 17.0 |
| King Green | Round 3 and later | 18 | 38.7 | 19.1 |
| Jared Gordon | Round 1 | 19 | 18.9 | 19.1 |
| Jared Gordon | Round 2 | 13 | 27.3 | 13.8 |
| Jared Gordon | Round 3 and later | 12 | 29.6 | 23.9 |

**Late rounds and how losses came** **CALCULATED METRIC** *(UFCStats · King Green: 32 fights; Jared Gordon: 19 fights · method M14)*

- 18 of King Green's 32 fights on record reached round 3.
- In the 18 fights where round 3 lasted at least a minute, King Green landed 5.12 significant strikes a minute in round 1 and 7.80 in round 3. Round 3 was 152% of the round 1 pace.
- King Green's 13 losses on record: 6 by knockout or technical knockout (doctor stoppages included), 1 by submission, 6 by decision. Stopped 7 times.
- King Green has scored 7 knockdowns and been knocked down 9 times in those 32 fights.
- 12 of Jared Gordon's 19 fights on record reached round 3.
- In the 12 fights where round 3 lasted at least a minute, Jared Gordon landed 4.25 significant strikes a minute in round 1 and 6.54 in round 3. Round 3 was 154% of the round 1 pace.
- Jared Gordon's 9 losses on record: 4 by knockout or technical knockout (doctor stoppages included), 2 by submission, 3 by decision. Stopped 6 times.
- Jared Gordon has scored 2 knockdowns and been knocked down 3 times in those 19 fights.

> This describes what happened in past fights. It is not a prediction. In CFL's own testing, cardio does not predict winners: late-round pace has gone with how long fights last, not with who wins them.

**CFL's reading** (interpretation, not a forecast)

- **EDITORIAL READING** Takedown defence: Green 71%, Gordon 60% *(CFL's reading of the UFCStats figures above. A measured difference, not a forecast.)*
- **EDITORIAL READING** Strike volume: Green lands 6.5 a minute, Gordon 5.3 *(CFL's reading of the UFCStats figures above. A measured difference, not a forecast.)*
- **EDITORIAL READING** Green is 3" longer — a raw reach edge does not survive controlling for the betting line, so read it as physical context *(CFL's reading of the UFCStats figures above. A measured difference, not a forecast.)*

**Reported developments**

- **REPORTED BY OTHERS** Reported as a short-notice addition to the card, at a 165-pound catchweight. *([SB Nation, via Yahoo Sports](https://sports.yahoo.com/general/articles/updated-ufc-335-fight-card-144300645.html), 2026-12-07. Not confirmed by CFL.)*

**Storyline**

- No storyline has been written for this fight.

---

## 5. Damian Pinas vs Chris Ewert

*Light Heavyweight · Main card*

**Talking points** (each restates a figure in this section; none is a forecast)

- **CALCULATED METRIC** CFL has no completed fight on record for Chris Ewert at a UFC event before this card. *(from: Recent form: Chris Ewert)*
- **CALCULATED METRIC** Damian Pinas has not fought in 70 days. *(from: Run and activity: Damian Pinas)*
- **CALCULATED METRIC** Damian Pinas has won 3 fights in a row at UFC events. *(from: Run and activity: Damian Pinas)*
- **CALCULATED METRIC** 0 of Damian Pinas's 3 fights on record reached round 3. *(from: Late rounds and how losses came)*
- **CALCULATED METRIC** Sportsbooks disagree by 1.0 points on this fight. *(from: Measured)*

**Measured**

| Label | Line | Source and basis |
|---|---|---|
| **VERIFIED STATISTIC** | Damian Pinas vs Chris Ewert is on the official bout list as a light heavyweight bout (checked 2026-12-07). | UFC.com event page |
| **CALCULATED METRIC** | Damian Pinas is 3-0 in the fights CFL has on record from UFC events. | UFCStats · 3 fights on record · method M4 |
| **CALCULATED METRIC** | Damian Pinas last fought on 2026-10-03: a win over Andrey Pulyaev (KO/TKO, round 1). That is 70 days before this card. | UFCStats · method M5 |
| **CALCULATED METRIC** | Damian Pinas is 24. | UFCStats · method M6 |
| **VERIFIED STATISTIC** | Damian Pinas's reach is 79 inches. | UFCStats |
| **VERIFIED STATISTIC** | Damian Pinas fights orthodox. | UFCStats |
| **VERIFIED STATISTIC** | Damian Pinas lands 6.0 significant strikes a minute. | UFCStats · career rate, last refreshed 2026-05-01 (before the last fight above) |
| **VERIFIED STATISTIC** | Damian Pinas absorbs 5.6 significant strikes a minute. | UFCStats · career rate, last refreshed 2026-05-01 (before the last fight above) |
| **VERIFIED STATISTIC** | Damian Pinas averages 0.0 takedowns per 15 minutes. | UFCStats · career rate, last refreshed 2026-05-01 (before the last fight above) |
| **VERIFIED STATISTIC** | Damian Pinas stops 85% of takedowns attempted on them. | UFCStats · career rate, last refreshed 2026-05-01 (before the last fight above) |
| **CALCULATED METRIC** | CFL has no completed fight on record for Chris Ewert at a UFC event, so there are no UFC statistics to show. | UFCStats · method M3 |
| **CALCULATED METRIC** | Across 4 sportsbooks, with the bookmaker's margin removed, the market puts Damian Pinas at 85% (captured 2026-12-07 14:52 UTC). | Sportsbook prices (The Odds API) · method M7 |
| **VERIFIED STATISTIC** | Best captured price on Damian Pinas: -800 at BetOnline.ag. | Sportsbook prices (The Odds API) |
| **VERIFIED STATISTIC** | Best captured price on Chris Ewert: +575 at Bovada. | Sportsbook prices (The Odds API) |
| **CALCULATED METRIC** | No movement figure yet: CFL first captured this fight across three sportsbooks on 2026-12-07, and there is no later capture to compare it with. | Sportsbook prices (The Odds API) · method M16 |
| **CALCULATED METRIC** | Sportsbooks disagree by 1.0 points on this fight. | Sportsbook prices (The Odds API) · method M9 |

**Recent form: Damian Pinas** **VERIFIED STATISTIC** *(UFCStats · all 3 fights on record, most recent first)*

| Date | Opponent | Result | Method | Round |
|---|---|---|---|---|
| 2026-10-03 | Andrey Pulyaev | Win | KO/TKO | 1 |
| 2026-07-11 | Cesar Almeida | Win | KO/TKO | 1 |
| 2026-02-28 | Wes Schultz | Win | KO/TKO | 1 |

**Run and activity: Damian Pinas** **CALCULATED METRIC** *(UFCStats · 3 fights on record · method M10)*

- Damian Pinas has won 3 fights in a row.
- Damian Pinas has fought 3 times in the 24 months before this card.
- Damian Pinas comes in 70 days after the last fight on record. The gaps before the last 2 fights on record, most recent first: 84, 133 days.

**Strength of opposition: Damian Pinas** **CALCULATED METRIC** *(UFCStats · the opponents in the last 3 fights on record · method M11)*

| Opponent | Fought on | Opponent's record going in |
|---|---|---|
| Andrey Pulyaev | 2026-10-03 | 1-3 |
| Cesar Almeida | 2026-07-11 | 3-2 |
| Wes Schultz | 2026-02-28 | 0-0 |

- Damian Pinas's last 3 opponents had a combined 4-5 record at UFC events going into those fights, and 1 of them had no earlier fight on record.

**Recent form: Chris Ewert** **CALCULATED METRIC** *(UFCStats · 0 fights on record · method M3)*

- Chris Ewert: not enough fights on record. CFL holds no completed fight for Chris Ewert at a UFC event before this card, so there is no recent form, no opposition record and no round data to show.

**Striking and grappling: last five fights** **CALCULATED METRIC** *(UFCStats · Damian Pinas: 3 fights, 8.5 minutes · method M12)*

| Fighter | Fights | Minutes | Sig. strikes landed / min | Sig. strikes absorbed / min | Takedowns / 15 min | Time in control | Time being controlled |
|---|---|---|---|---|---|---|---|
| Damian Pinas | 3 | 8.5 | 5.30 | 5.19 | 0.0 | 11% | 12% |

- Striking and grappling rates are left out for Chris Ewert: not enough fights on record (0; this needs 3).

**Round by round: significant strikes** **CALCULATED METRIC** *(UFCStats · Damian Pinas: 3 fights · method M13)*

| Fighter | Round | Rounds fought | Landed per round | Absorbed per round |
|---|---|---|---|---|
| Damian Pinas | Round 1 | 3 | 15.0 | 14.7 |
| Damian Pinas | Round 2 | 0 | No round fought | No round fought |
| Damian Pinas | Round 3 and later | 0 | No round fought | No round fought |

- Round-by-round averages are left out for Chris Ewert: not enough fights on record (0; this needs 3).

**Late rounds and how losses came** **CALCULATED METRIC** *(UFCStats · Damian Pinas: 3 fights · method M14)*

- 0 of Damian Pinas's 3 fights on record reached round 3.
- Round 3 pace against round 1 pace is left out for Damian Pinas: fewer than 3 fights on record reached round 3 with round data.
- Damian Pinas has no loss in the 3 fights on record.
- Damian Pinas has scored 4 knockdowns and been knocked down 0 times in those 3 fights.

> This describes what happened in past fights. It is not a prediction. In CFL's own testing, cardio does not predict winners: late-round pace has gone with how long fights last, not with who wins them.

**CFL's reading** (interpretation, not a forecast)

- **EDITORIAL READING** Pinas is 9 years younger than Ewert *(CFL's reading of the UFCStats figures above. A measured difference, not a forecast.)*
- **EDITORIAL READING** Pinas is 4" longer — a raw reach edge does not survive controlling for the betting line, so read it as physical context *(CFL's reading of the UFCStats figures above. A measured difference, not a forecast.)*
- **EDITORIAL READING** Ewert has no UFC fights on record — every stat comparison above is thinner than it looks. *(A limit on how much this fight's data can tell you.)*

**Reported developments**

- **REPORTED BY OTHERS** Both fighters are reported as replacements: Pinas for Ryan Gandra (Wikipedia cites MMA Fighting, 30 November 2026) and Ewert for Baisangur Susurkaev, who withdrew with a foot injury (Wikipedia cites Sports Illustrated, 29 November 2026). *([Wikipedia, UFC 335](https://en.wikipedia.org/wiki/UFC_335). Not confirmed by CFL.)*
- **REPORTED BY OTHERS** Sources disagree on the weight. The official page, Wikipedia and Forbes say light heavyweight; SB Nation lists 185 pounds. *([SB Nation, via Yahoo Sports](https://sports.yahoo.com/general/articles/updated-ufc-335-fight-card-144300645.html), 2026-12-07. Not confirmed by CFL.)*

**Storyline**

- No storyline has been written for this fight.

---

## 6. Kyler Phillips vs Ethyn Ewing

*Bantamweight · Prelims*

**Talking points** (each restates a figure in this section; none is a forecast)

- **CALCULATED METRIC** Ethyn Ewing has not fought in 252 days. *(from: Run and activity: Ethyn Ewing)*
- **CALCULATED METRIC** Kyler Phillips has lost 3 fights in a row at UFC events. *(from: Run and activity: Kyler Phillips)*
- **CALCULATED METRIC** Ethyn Ewing has won 2 fights in a row at UFC events. *(from: Run and activity: Ethyn Ewing)*
- **CALCULATED METRIC** Kyler Phillips's last 5 opponents were a combined 37-25 at UFC events going in. Ethyn Ewing's last 2 opponents were 5-0. *(from: Strength of opposition: Kyler Phillips; Strength of opposition: Ethyn Ewing)*
- **CALCULATED METRIC** Kyler Phillips has been stopped 0 times in 4 losses on record. *(from: Late rounds and how losses came)*

**Measured**

| Label | Line | Source and basis |
|---|---|---|
| **VERIFIED STATISTIC** | Kyler Phillips vs Ethyn Ewing is on the official bout list as a bantamweight bout (checked 2026-12-07). | UFC.com event page |
| **CALCULATED METRIC** | Kyler Phillips is 6-4 in the fights CFL has on record from UFC events. | UFCStats · 10 fights on record · method M4 |
| **CALCULATED METRIC** | Kyler Phillips last fought on 2026-04-18: a loss to Charles Jourdain (Decision - Unanimous, round 3). That is 238 days before this card. | UFCStats · method M5 |
| **CALCULATED METRIC** | Kyler Phillips is 31. | UFCStats · method M6 |
| **VERIFIED STATISTIC** | Kyler Phillips's reach is 72 inches. | UFCStats |
| **VERIFIED STATISTIC** | Kyler Phillips fights orthodox. | UFCStats |
| **VERIFIED STATISTIC** | Kyler Phillips lands 4.8 significant strikes a minute. | UFCStats · career rate, last refreshed 2026-05-01 |
| **VERIFIED STATISTIC** | Kyler Phillips absorbs 3.8 significant strikes a minute. | UFCStats · career rate, last refreshed 2026-05-01 |
| **VERIFIED STATISTIC** | Kyler Phillips averages 2.8 takedowns per 15 minutes. | UFCStats · career rate, last refreshed 2026-05-01 |
| **VERIFIED STATISTIC** | Kyler Phillips stops 75% of takedowns attempted on them. | UFCStats · career rate, last refreshed 2026-05-01 |
| **CALCULATED METRIC** | Ethyn Ewing is 2-0 in the fights CFL has on record from UFC events. | UFCStats · 2 fights on record · method M4 |
| **CALCULATED METRIC** | Ethyn Ewing last fought on 2026-04-04: a win over Rafael Estevam (KO/TKO, round 3). That is 252 days before this card. | UFCStats · method M5 |
| **CALCULATED METRIC** | Ethyn Ewing is 30. | UFCStats · method M6 |
| **VERIFIED STATISTIC** | Ethyn Ewing's reach is 69 inches. | UFCStats |
| **VERIFIED STATISTIC** | Ethyn Ewing fights orthodox. | UFCStats |
| **CALCULATED METRIC** | Career rates are left out for Ethyn Ewing: fewer than 3 fights on record is too little to rest a rate on. | UFCStats · 2 fights on record · method M17 |
| **CALCULATED METRIC** | Across 6 sportsbooks, with the bookmaker's margin removed, the market puts Ethyn Ewing at 70% (captured 2026-12-07 14:52 UTC). | Sportsbook prices (The Odds API) · method M7 |
| **VERIFIED STATISTIC** | Best captured price on Kyler Phillips: +240 at BetMGM. | Sportsbook prices (The Odds API) |
| **VERIFIED STATISTIC** | Best captured price on Ethyn Ewing: -265 at BetOnline.ag. | Sportsbook prices (The Odds API) |
| **CALCULATED METRIC** | The market has moved 0.6 points toward Kyler Phillips since CFL's first broad capture on 2026-12-04 (3 sportsbooks compared). | Sportsbook prices (The Odds API) · method M8 |
| **CALCULATED METRIC** | Sportsbooks disagree by 2.0 points on this fight. | Sportsbook prices (The Odds API) · method M9 |

**Recent form: Kyler Phillips** **VERIFIED STATISTIC** *(UFCStats · last 5 of 10 fights on record, most recent first)*

| Date | Opponent | Result | Method | Round |
|---|---|---|---|---|
| 2026-04-18 | Charles Jourdain | Loss | Decision - Unanimous | 3 |
| 2025-07-19 | Vinicius Oliveira | Loss | Decision - Unanimous | 3 |
| 2024-10-19 | Rob Font | Loss | Decision - Unanimous | 3 |
| 2024-03-09 | Pedro Munhoz | Win | Decision - Unanimous | 3 |
| 2023-08-05 | Raoni Barcelos | Win | Decision - Unanimous | 3 |

**Run and activity: Kyler Phillips** **CALCULATED METRIC** *(UFCStats · 10 fights on record · method M10)*

- Kyler Phillips has lost 3 fights in a row.
- Kyler Phillips has fought 2 times in the 24 months before this card.
- Kyler Phillips comes in 238 days after the last fight on record. The gaps before the last 5 fights on record, most recent first: 273, 273, 224, 217, 539 days.

**Strength of opposition: Kyler Phillips** **CALCULATED METRIC** *(UFCStats · the opponents in the last 5 fights on record · method M11)*

| Opponent | Fought on | Opponent's record going in |
|---|---|---|
| Charles Jourdain | 2026-04-18 | 8-7 (1 with no winner) |
| Vinicius Oliveira | 2025-07-19 | 3-0 |
| Rob Font | 2024-10-19 | 10-7 |
| Pedro Munhoz | 2024-03-09 | 10-8 (2 with no winner) |
| Raoni Barcelos | 2023-08-05 | 6-3 |

- Kyler Phillips's last 5 opponents had a combined 37-25 record at UFC events going into those fights.

**Recent form: Ethyn Ewing** **VERIFIED STATISTIC** *(UFCStats · all 2 fights on record, most recent first)*

| Date | Opponent | Result | Method | Round |
|---|---|---|---|---|
| 2026-04-04 | Rafael Estevam | Win | KO/TKO | 3 |
| 2025-11-15 | Malcolm Wellmaker | Win | Decision - Unanimous | 3 |

**Run and activity: Ethyn Ewing** **CALCULATED METRIC** *(UFCStats · 2 fights on record · method M10)*

- Ethyn Ewing has won 2 fights in a row.
- Ethyn Ewing has fought 2 times in the 24 months before this card.
- Ethyn Ewing comes in 252 days after the last fight on record. The gaps before the last 1 fight on record, most recent first: 140 days.

**Strength of opposition: Ethyn Ewing** **CALCULATED METRIC** *(UFCStats · the opponents in the last 2 fights on record · method M11)*

| Opponent | Fought on | Opponent's record going in |
|---|---|---|
| Rafael Estevam | 2026-04-04 | 3-0 |
| Malcolm Wellmaker | 2025-11-15 | 2-0 |

- Ethyn Ewing's last 2 opponents had a combined 5-0 record at UFC events going into those fights.

**Striking and grappling: last five fights** **CALCULATED METRIC** *(UFCStats · Kyler Phillips: 5 fights, 75.0 minutes · method M12)*

| Fighter | Fights | Minutes | Sig. strikes landed / min | Sig. strikes absorbed / min | Takedowns / 15 min | Time in control | Time being controlled |
|---|---|---|---|---|---|---|---|
| Kyler Phillips | 5 | 75.0 | 4.12 | 4.17 | 2.4 | 17% | 8% |

- Striking and grappling rates are left out for Ethyn Ewing: not enough fights on record (2; this needs 3).

**Round by round: significant strikes** **CALCULATED METRIC** *(UFCStats · Kyler Phillips: 10 fights · method M13)*

| Fighter | Round | Rounds fought | Landed per round | Absorbed per round |
|---|---|---|---|---|
| Kyler Phillips | Round 1 | 10 | 31.3 | 15.3 |
| Kyler Phillips | Round 2 | 10 | 16.6 | 20.5 |
| Kyler Phillips | Round 3 and later | 9 | 18.2 | 18.9 |

- Round-by-round averages are left out for Ethyn Ewing: not enough fights on record (2; this needs 3).

**Late rounds and how losses came** **CALCULATED METRIC** *(UFCStats · Kyler Phillips: 10 fights; Ethyn Ewing: 2 fights · method M14)*

- 9 of Kyler Phillips's 10 fights on record reached round 3.
- In the 9 fights where round 3 lasted at least a minute, Kyler Phillips landed 6.38 significant strikes a minute in round 1 and 3.92 in round 3. Round 3 was 62% of the round 1 pace.
- Kyler Phillips's 4 losses on record: 0 by knockout or technical knockout (doctor stoppages included), 0 by submission, 4 by decision. Stopped 0 times.
- Kyler Phillips has scored 2 knockdowns and been knocked down 1 time in those 10 fights.
- 2 of Ethyn Ewing's 2 fights on record reached round 3.
- Round 3 pace against round 1 pace is left out for Ethyn Ewing: fewer than 3 fights on record reached round 3 with round data.
- Ethyn Ewing has no loss in the 2 fights on record.
- Ethyn Ewing has scored 1 knockdown and been knocked down 0 times in those 2 fights.

> This describes what happened in past fights. It is not a prediction. In CFL's own testing, cardio does not predict winners: late-round pace has gone with how long fights last, not with who wins them.

**CFL's reading** (interpretation, not a forecast)

- **EDITORIAL READING** Phillips is 3" longer — a raw reach edge does not survive controlling for the betting line, so read it as physical context *(CFL's reading of the UFCStats figures above. A measured difference, not a forecast.)*

**Reported developments**

- Nothing reported for this fight that CFL could source.

**Storyline**

- No storyline has been written for this fight.

---

## 7. Chase Hooper vs Chris Padilla

*Lightweight · Prelims*

**Talking points** (each restates a figure in this section; none is a forecast)

- **CALCULATED METRIC** Chase Hooper has not fought in 147 days. *(from: Run and activity: Chase Hooper)*
- **CALCULATED METRIC** Chase Hooper's last 5 opponents were a combined 53-45 at UFC events going in. Chris Padilla's last 5 opponents were 19-13. *(from: Strength of opposition: Chase Hooper; Strength of opposition: Chris Padilla)*
- **CALCULATED METRIC** Over the last five fights, Chase Hooper landed 2.15 significant strikes a minute and Chris Padilla landed 6.95. *(from: Striking and grappling: last five fights)*
- **CALCULATED METRIC** Chase Hooper has been stopped 3 times in 5 losses on record. *(from: Late rounds and how losses came)*
- **CALCULATED METRIC** 6 of Chase Hooper's 14 fights on record reached round 3. *(from: Late rounds and how losses came)*

**Measured**

| Label | Line | Source and basis |
|---|---|---|
| **VERIFIED STATISTIC** | Chase Hooper vs Chris Padilla is on the official bout list as a lightweight bout (checked 2026-12-07). | UFC.com event page |
| **CALCULATED METRIC** | Chase Hooper is 9-5 in the fights CFL has on record from UFC events. | UFCStats · 14 fights on record · method M4 |
| **CALCULATED METRIC** | Chase Hooper last fought on 2026-07-18: a win over Mitch Ramirez (Submission, round 1). That is 147 days before this card. | UFCStats · method M5 |
| **CALCULATED METRIC** | Chase Hooper is 27. | UFCStats · method M6 |
| **VERIFIED STATISTIC** | Chase Hooper's reach is 74 inches. | UFCStats |
| **VERIFIED STATISTIC** | Chase Hooper fights southpaw. | UFCStats |
| **VERIFIED STATISTIC** | Chase Hooper lands 4.4 significant strikes a minute. | UFCStats · career rate, last refreshed 2026-05-01 (before the last fight above) |
| **VERIFIED STATISTIC** | Chase Hooper absorbs 3.0 significant strikes a minute. | UFCStats · career rate, last refreshed 2026-05-01 (before the last fight above) |
| **VERIFIED STATISTIC** | Chase Hooper averages 2.5 takedowns per 15 minutes. | UFCStats · career rate, last refreshed 2026-05-01 (before the last fight above) |
| **VERIFIED STATISTIC** | Chase Hooper stops 55% of takedowns attempted on them. | UFCStats · career rate, last refreshed 2026-05-01 (before the last fight above) |
| **CALCULATED METRIC** | Chris Padilla is 5-0 in the fights CFL has on record from UFC events, plus 1 with no winner recorded. | UFCStats · 5 fights on record · method M4 |
| **CALCULATED METRIC** | Chris Padilla last fought on 2026-08-22: a win over Nasrat Haqparast (Submission, round 3). That is 112 days before this card. | UFCStats · method M5 |
| **CALCULATED METRIC** | Chris Padilla is 31. | UFCStats · method M6 |
| **VERIFIED STATISTIC** | Chris Padilla's reach is 74 inches. | UFCStats |
| **VERIFIED STATISTIC** | Chris Padilla fights orthodox. | UFCStats |
| **VERIFIED STATISTIC** | Chris Padilla lands 6.7 significant strikes a minute. | UFCStats · career rate, last refreshed 2026-05-01 (before the last fight above) |
| **VERIFIED STATISTIC** | Chris Padilla absorbs 4.8 significant strikes a minute. | UFCStats · career rate, last refreshed 2026-05-01 (before the last fight above) |
| **VERIFIED STATISTIC** | Chris Padilla averages 1.1 takedowns per 15 minutes. | UFCStats · career rate, last refreshed 2026-05-01 (before the last fight above) |
| **VERIFIED STATISTIC** | Chris Padilla stops 83% of takedowns attempted on them. | UFCStats · career rate, last refreshed 2026-05-01 (before the last fight above) |
| **CALCULATED METRIC** | Across 6 sportsbooks, with the bookmaker's margin removed, the market puts Chris Padilla at 67% (captured 2026-12-07 14:52 UTC). | Sportsbook prices (The Odds API) · method M7 |
| **VERIFIED STATISTIC** | Best captured price on Chase Hooper: +200 at BetMGM. | Sportsbook prices (The Odds API) |
| **VERIFIED STATISTIC** | Best captured price on Chris Padilla: -225 at BetOnline.ag. | Sportsbook prices (The Odds API) |
| **CALCULATED METRIC** | The market has moved 0.7 points toward Chase Hooper since CFL's first broad capture on 2026-12-05 (6 sportsbooks compared). | Sportsbook prices (The Odds API) · method M8 |
| **CALCULATED METRIC** | Sportsbooks disagree by 1.9 points on this fight. | Sportsbook prices (The Odds API) · method M9 |

**Recent form: Chase Hooper** **VERIFIED STATISTIC** *(UFCStats · last 5 of 14 fights on record, most recent first)*

| Date | Opponent | Result | Method | Round |
|---|---|---|---|---|
| 2026-07-18 | Mitch Ramirez | Win | Submission | 1 |
| 2026-03-28 | Lance Gibson Jr. | Loss | KO/TKO | 1 |
| 2025-08-16 | Alexander Hernandez | Loss | KO/TKO | 1 |
| 2025-04-12 | Jim Miller | Win | Decision - Unanimous | 3 |
| 2024-12-07 | Clay Guida | Win | Submission | 1 |

**Run and activity: Chase Hooper** **CALCULATED METRIC** *(UFCStats · 14 fights on record · method M10)*

- Chase Hooper has won the most recent fight on record.
- Chase Hooper has fought 4 times in the 24 months before this card.
- Chase Hooper comes in 147 days after the last fight on record. The gaps before the last 5 fights on record, most recent first: 112, 224, 126, 126, 210 days.

**Strength of opposition: Chase Hooper** **CALCULATED METRIC** *(UFCStats · the opponents in the last 5 fights on record · method M11)*

| Opponent | Fought on | Opponent's record going in |
|---|---|---|
| Mitch Ramirez | 2026-07-18 | 0-2 |
| Lance Gibson Jr. | 2026-03-28 | 0-1 |
| Alexander Hernandez | 2025-08-16 | 8-7 |
| Jim Miller | 2025-04-12 | 27-17 (1 with no winner) |
| Clay Guida | 2024-12-07 | 18-18 |

- Chase Hooper's last 5 opponents had a combined 53-45 record at UFC events going into those fights.

**Recent form: Chris Padilla** **VERIFIED STATISTIC** *(UFCStats · last 5 of 6 fights on record (1 of them with no winner recorded), most recent first)*

| Date | Opponent | Result | Method | Round |
|---|---|---|---|---|
| 2026-08-22 | Nasrat Haqparast | Win | Submission | 3 |
| 2026-04-11 | MarQuel Mederos | No winner recorded | Decision - Majority | 3 |
| 2025-11-08 | Ismael Bonfim | Win | KO/TKO | 2 |
| 2025-03-22 | Jai Herbert | Win | Decision - Split | 3 |
| 2024-09-07 | Rongzhu | Win | TKO - Doctor's Stoppage | 2 |

**Run and activity: Chris Padilla** **CALCULATED METRIC** *(UFCStats · 6 fights on record · method M10)*

- Chris Padilla has won the most recent fight on record.
- Chris Padilla has fought 4 times in the 24 months before this card.
- Chris Padilla comes in 112 days after the last fight on record. The gaps before the last 5 fights on record, most recent first: 133, 154, 231, 196, 133 days.

**Strength of opposition: Chris Padilla** **CALCULATED METRIC** *(UFCStats · the opponents in the last 5 fights on record · method M11)*

| Opponent | Fought on | Opponent's record going in |
|---|---|---|
| Nasrat Haqparast | 2026-08-22 | 10-5 |
| MarQuel Mederos | 2026-04-11 | 3-0 |
| Ismael Bonfim | 2025-11-08 | 2-2 |
| Jai Herbert | 2025-03-22 | 3-4 (1 with no winner) |
| Rongzhu | 2024-09-07 | 1-2 |

- Chris Padilla's last 5 opponents had a combined 19-13 record at UFC events going into those fights.

**Striking and grappling: last five fights** **CALCULATED METRIC** *(UFCStats · Chase Hooper: 5 fights, 28.8 minutes; Chris Padilla: 5 fights, 63.7 minutes · method M12)*

| Fighter | Fights | Minutes | Sig. strikes landed / min | Sig. strikes absorbed / min | Takedowns / 15 min | Time in control | Time being controlled |
|---|---|---|---|---|---|---|---|
| Chase Hooper | 5 | 28.8 | 2.15 | 1.70 | 6.2 | 48% | 6% |
| Chris Padilla | 5 | 63.7 | 6.95 | 4.90 | 0.5 | 16% | 1% |

**Round by round: significant strikes** **CALCULATED METRIC** *(UFCStats · Chase Hooper: 14 fights; Chris Padilla: 6 fights · method M13)*

| Fighter | Round | Rounds fought | Landed per round | Absorbed per round |
|---|---|---|---|---|
| Chase Hooper | Round 1 | 14 | 18.1 | 13.6 |
| Chase Hooper | Round 2 | 7 | 20.7 | 12.1 |
| Chase Hooper | Round 3 and later | 6 | 17.7 | 13.7 |
| Chris Padilla | Round 1 | 6 | 23.3 | 17.2 |
| Chris Padilla | Round 2 | 5 | 40.4 | 26.0 |
| Chris Padilla | Round 3 and later | 3 | 37.7 | 32.7 |

**Late rounds and how losses came** **CALCULATED METRIC** *(UFCStats · Chase Hooper: 14 fights; Chris Padilla: 6 fights · method M14)*

- 6 of Chase Hooper's 14 fights on record reached round 3.
- In the 6 fights where round 3 lasted at least a minute, Chase Hooper landed 5.00 significant strikes a minute in round 1 and 4.07 in round 3. Round 3 was 81% of the round 1 pace.
- Chase Hooper's 5 losses on record: 3 by knockout or technical knockout (doctor stoppages included), 0 by submission, 2 by decision. Stopped 3 times.
- Chase Hooper has scored 1 knockdown and been knocked down 6 times in those 14 fights.
- 3 of Chris Padilla's 6 fights on record reached round 3.
- In the 3 fights where round 3 lasted at least a minute, Chris Padilla landed 5.07 significant strikes a minute in round 1 and 7.54 in round 3. Round 3 was 149% of the round 1 pace.
- Chris Padilla has no loss in the 6 fights on record.
- Chris Padilla has scored 1 knockdown and been knocked down 0 times in those 6 fights.

> This describes what happened in past fights. It is not a prediction. In CFL's own testing, cardio does not predict winners: late-round pace has gone with how long fights last, not with who wins them.

**CFL's reading** (interpretation, not a forecast)

- **EDITORIAL READING** Hooper is 4 years younger than Padilla *(CFL's reading of the UFCStats figures above. A measured difference, not a forecast.)*
- **EDITORIAL READING** Takedown defence: Padilla 83%, Hooper 55% *(CFL's reading of the UFCStats figures above. A measured difference, not a forecast.)*
- **EDITORIAL READING** Strike volume: Padilla lands 6.7 a minute, Hooper 4.4 *(CFL's reading of the UFCStats figures above. A measured difference, not a forecast.)*

**Reported developments**

- Nothing reported for this fight that CFL could source.

**Storyline**

- No storyline has been written for this fight.

---

## 8. Chris Gutierrez vs Cody Haddon

*Bantamweight · Prelims*

**Talking points** (each restates a figure in this section; none is a forecast)

- **CALCULATED METRIC** Chris Gutierrez has not fought in 434 days, longer than the gap before any of the last 5 fights on record. *(from: Run and activity: Chris Gutierrez)*
- **CALCULATED METRIC** Cody Haddon has won 2 fights in a row at UFC events. *(from: Run and activity: Cody Haddon)*
- **CALCULATED METRIC** Chris Gutierrez's last 5 opponents were a combined 21-6 at UFC events going in. Cody Haddon's last 2 opponents were 5-6. *(from: Strength of opposition: Chris Gutierrez; Strength of opposition: Cody Haddon)*
- **CALCULATED METRIC** Chris Gutierrez has been stopped 1 time in 4 losses on record. *(from: Late rounds and how losses came)*
- **CALCULATED METRIC** 11 of Chris Gutierrez's 15 fights on record reached round 3. *(from: Late rounds and how losses came)*

**Measured**

| Label | Line | Source and basis |
|---|---|---|
| **VERIFIED STATISTIC** | Chris Gutierrez vs Cody Haddon is on the official bout list as a bantamweight bout (checked 2026-12-07). | UFC.com event page |
| **CALCULATED METRIC** | Chris Gutierrez is 10-4 in the fights CFL has on record from UFC events, plus 1 with no winner recorded. | UFCStats · 14 fights on record · method M4 |
| **CALCULATED METRIC** | Chris Gutierrez last fought on 2025-10-04: a loss to Farid Basharat (Decision - Unanimous, round 3). That is 434 days before this card. | UFCStats · method M5 |
| **CALCULATED METRIC** | Chris Gutierrez is 35. | UFCStats · method M6 |
| **VERIFIED STATISTIC** | Chris Gutierrez's reach is 67 inches. | UFCStats |
| **VERIFIED STATISTIC** | Chris Gutierrez fights orthodox. | UFCStats |
| **VERIFIED STATISTIC** | Chris Gutierrez lands 4.4 significant strikes a minute. | UFCStats · career rate, last refreshed 2026-05-01 |
| **VERIFIED STATISTIC** | Chris Gutierrez absorbs 2.6 significant strikes a minute. | UFCStats · career rate, last refreshed 2026-05-01 |
| **VERIFIED STATISTIC** | Chris Gutierrez averages 0.3 takedowns per 15 minutes. | UFCStats · career rate, last refreshed 2026-05-01 |
| **VERIFIED STATISTIC** | Chris Gutierrez stops 67% of takedowns attempted on them. | UFCStats · career rate, last refreshed 2026-05-01 |
| **CALCULATED METRIC** | Cody Haddon is 2-0 in the fights CFL has on record from UFC events. | UFCStats · 2 fights on record · method M4 |
| **CALCULATED METRIC** | Cody Haddon last fought on 2026-05-30: a win over Aoriqileng (KO/TKO, round 2). That is 196 days before this card. | UFCStats · method M5 |
| **CALCULATED METRIC** | Cody Haddon is 28. | UFCStats · method M6 |
| **VERIFIED STATISTIC** | Cody Haddon's reach is 69 inches. | UFCStats |
| **VERIFIED STATISTIC** | Cody Haddon fights orthodox. | UFCStats |
| **CALCULATED METRIC** | Career rates are left out for Cody Haddon: fewer than 3 fights on record is too little to rest a rate on. | UFCStats · 2 fights on record · method M17 |
| **CALCULATED METRIC** | Across 6 sportsbooks, with the bookmaker's margin removed, the market puts Cody Haddon at 74% (captured 2026-12-07 14:52 UTC). | Sportsbook prices (The Odds API) · method M7 |
| **VERIFIED STATISTIC** | Best captured price on Chris Gutierrez: +275 at BetMGM. | Sportsbook prices (The Odds API) |
| **VERIFIED STATISTIC** | Best captured price on Cody Haddon: -330 at BetOnline.ag. | Sportsbook prices (The Odds API) |
| **CALCULATED METRIC** | The market has moved 1.4 points toward Cody Haddon since CFL's first broad capture on 2026-12-05 (6 sportsbooks compared). | Sportsbook prices (The Odds API) · method M8 |
| **CALCULATED METRIC** | Sportsbooks disagree by 2.2 points on this fight. | Sportsbook prices (The Odds API) · method M9 |

**Recent form: Chris Gutierrez** **VERIFIED STATISTIC** *(UFCStats · last 5 of 15 fights on record (1 of them with no winner recorded), most recent first)*

| Date | Opponent | Result | Method | Round |
|---|---|---|---|---|
| 2025-10-04 | Farid Basharat | Loss | Decision - Unanimous | 3 |
| 2025-04-26 | John Castaneda | Win | Decision - Split | 3 |
| 2024-08-10 | Quang Le | Win | Decision - Unanimous | 3 |
| 2023-12-09 | Song Yadong | Loss | Decision - Unanimous | 5 |
| 2023-10-14 | Alatengheili | Win | Decision - Unanimous | 3 |

**Run and activity: Chris Gutierrez** **CALCULATED METRIC** *(UFCStats · 15 fights on record · method M10)*

- Chris Gutierrez has lost the most recent fight on record.
- Chris Gutierrez has fought 2 times in the 24 months before this card.
- Chris Gutierrez comes in 434 days after the last fight on record. The gaps before the last 5 fights on record, most recent first: 161, 259, 245, 56, 182 days.

**Strength of opposition: Chris Gutierrez** **CALCULATED METRIC** *(UFCStats · the opponents in the last 5 fights on record · method M11)*

| Opponent | Fought on | Opponent's record going in |
|---|---|---|
| Farid Basharat | 2025-10-04 | 4-0 |
| John Castaneda | 2025-04-26 | 4-3 |
| Quang Le | 2024-08-10 | 0-0 |
| Song Yadong | 2023-12-09 | 9-2 (1 with no winner) |
| Alatengheili | 2023-10-14 | 4-1 (1 with no winner) |

- Chris Gutierrez's last 5 opponents had a combined 21-6 record at UFC events going into those fights, and 1 of them had no earlier fight on record.

**Recent form: Cody Haddon** **VERIFIED STATISTIC** *(UFCStats · all 2 fights on record, most recent first)*

| Date | Opponent | Result | Method | Round |
|---|---|---|---|---|
| 2026-05-30 | Aoriqileng | Win | KO/TKO | 2 |
| 2024-10-12 | Dan Argueta | Win | Decision - Unanimous | 3 |

**Run and activity: Cody Haddon** **CALCULATED METRIC** *(UFCStats · 2 fights on record · method M10)*

- Cody Haddon has won 2 fights in a row.
- Cody Haddon has fought 1 time in the 24 months before this card.
- Cody Haddon comes in 196 days after the last fight on record. The gaps before the last 1 fight on record, most recent first: 595 days.

**Strength of opposition: Cody Haddon** **CALCULATED METRIC** *(UFCStats · the opponents in the last 2 fights on record · method M11)*

| Opponent | Fought on | Opponent's record going in |
|---|---|---|
| Aoriqileng | 2026-05-30 | 4-4 (1 with no winner) |
| Dan Argueta | 2024-10-12 | 1-2 (2 with no winner) |

- Cody Haddon's last 2 opponents had a combined 5-6 record at UFC events going into those fights.

**Striking and grappling: last five fights** **CALCULATED METRIC** *(UFCStats · Chris Gutierrez: 5 fights, 85.0 minutes · method M12)*

| Fighter | Fights | Minutes | Sig. strikes landed / min | Sig. strikes absorbed / min | Takedowns / 15 min | Time in control | Time being controlled |
|---|---|---|---|---|---|---|---|
| Chris Gutierrez | 5 | 85.0 | 3.92 | 2.51 | 0.2 | 2% | 29% |

- Striking and grappling rates are left out for Cody Haddon: not enough fights on record (2; this needs 3).

**Round by round: significant strikes** **CALCULATED METRIC** *(UFCStats · Chris Gutierrez: 15 fights · method M13)*

| Fighter | Round | Rounds fought | Landed per round | Absorbed per round |
|---|---|---|---|---|
| Chris Gutierrez | Round 1 | 15 | 17.5 | 8.9 |
| Chris Gutierrez | Round 2 | 14 | 22.1 | 14.6 |
| Chris Gutierrez | Round 3 and later | 13 | 24.8 | 15.5 |

- Round-by-round averages are left out for Cody Haddon: not enough fights on record (2; this needs 3).

**Late rounds and how losses came** **CALCULATED METRIC** *(UFCStats · Chris Gutierrez: 15 fights; Cody Haddon: 2 fights · method M14)*

- 11 of Chris Gutierrez's 15 fights on record reached round 3.
- In the 11 fights where round 3 lasted at least a minute, Chris Gutierrez landed 3.27 significant strikes a minute in round 1 and 5.69 in round 3. Round 3 was 174% of the round 1 pace.
- Chris Gutierrez's 4 losses on record: 0 by knockout or technical knockout (doctor stoppages included), 1 by submission, 3 by decision. Stopped 1 time.
- Chris Gutierrez has scored 6 knockdowns and been knocked down 1 time in those 15 fights.
- 1 of Cody Haddon's 2 fights on record reached round 3.
- Round 3 pace against round 1 pace is left out for Cody Haddon: fewer than 3 fights on record reached round 3 with round data.
- Cody Haddon has no loss in the 2 fights on record.
- Cody Haddon has scored 1 knockdown and been knocked down 0 times in those 2 fights.

> This describes what happened in past fights. It is not a prediction. In CFL's own testing, cardio does not predict winners: late-round pace has gone with how long fights last, not with who wins them.

**CFL's reading** (interpretation, not a forecast)

- **EDITORIAL READING** Haddon is 7 years younger than Gutierrez *(CFL's reading of the UFCStats figures above. A measured difference, not a forecast.)*
- **EDITORIAL READING** Haddon is 2" longer — a raw reach edge does not survive controlling for the betting line, so read it as physical context *(CFL's reading of the UFCStats figures above. A measured difference, not a forecast.)*

**Reported developments**

- Nothing reported for this fight that CFL could source.

**Storyline**

- No storyline has been written for this fight.

---

## 9. Quentin Pasley vs Junior Tafa

*Light Heavyweight · Prelims*

**Talking points** (each restates a figure in this section; none is a forecast)

- **CALCULATED METRIC** CFL has no completed fight on record for Quentin Pasley at a UFC event before this card. *(from: Recent form: Quentin Pasley)*
- **CALCULATED METRIC** Junior Tafa has not fought in 189 days. *(from: Run and activity: Junior Tafa)*
- **CALCULATED METRIC** Junior Tafa has been stopped 5 times in 6 losses on record. *(from: Late rounds and how losses came)*
- **CALCULATED METRIC** 1 of Junior Tafa's 9 fights on record reached round 3. *(from: Late rounds and how losses came)*
- **CALCULATED METRIC** Sportsbooks disagree by 2.6 points on this fight. *(from: Measured)*

**Measured**

| Label | Line | Source and basis |
|---|---|---|
| **VERIFIED STATISTIC** | Quentin Pasley vs Junior Tafa is on the official bout list as a light heavyweight bout (checked 2026-12-07). | UFC.com event page |
| **CALCULATED METRIC** | CFL has no completed fight on record for Quentin Pasley at a UFC event, so there are no UFC statistics to show. | UFCStats · method M3 |
| **CALCULATED METRIC** | Junior Tafa is 3-6 in the fights CFL has on record from UFC events. | UFCStats · 9 fights on record · method M4 |
| **CALCULATED METRIC** | Junior Tafa last fought on 2026-06-06: a loss to Iwo Baraniewski (KO/TKO, round 1). That is 189 days before this card. | UFCStats · method M5 |
| **CALCULATED METRIC** | Junior Tafa is 30. | UFCStats · method M6 |
| **VERIFIED STATISTIC** | Junior Tafa's reach is 75 inches. | UFCStats |
| **VERIFIED STATISTIC** | Junior Tafa fights orthodox. | UFCStats |
| **VERIFIED STATISTIC** | Junior Tafa lands 3.5 significant strikes a minute. | UFCStats · career rate, last refreshed 2026-05-01 (before the last fight above) |
| **VERIFIED STATISTIC** | Junior Tafa absorbs 2.7 significant strikes a minute. | UFCStats · career rate, last refreshed 2026-05-01 (before the last fight above) |
| **VERIFIED STATISTIC** | Junior Tafa averages 0.0 takedowns per 15 minutes. | UFCStats · career rate, last refreshed 2026-05-01 (before the last fight above) |
| **VERIFIED STATISTIC** | Junior Tafa stops 72% of takedowns attempted on them. | UFCStats · career rate, last refreshed 2026-05-01 (before the last fight above) |
| **CALCULATED METRIC** | Across 6 sportsbooks, with the bookmaker's margin removed, the market puts Quentin Pasley at 75% (captured 2026-12-07 14:52 UTC). | Sportsbook prices (The Odds API) · method M7 |
| **VERIFIED STATISTIC** | Best captured price on Quentin Pasley: -345 at BetRivers. | Sportsbook prices (The Odds API) |
| **VERIFIED STATISTIC** | Best captured price on Junior Tafa: +300 at BetMGM. | Sportsbook prices (The Odds API) |
| **CALCULATED METRIC** | The market has barely moved since CFL's first broad capture on 2026-12-05 (5 sportsbooks compared). | Sportsbook prices (The Odds API) · method M8 |
| **CALCULATED METRIC** | Sportsbooks disagree by 2.6 points on this fight. | Sportsbook prices (The Odds API) · method M9 |

**Recent form: Quentin Pasley** **CALCULATED METRIC** *(UFCStats · 0 fights on record · method M3)*

- Quentin Pasley: not enough fights on record. CFL holds no completed fight for Quentin Pasley at a UFC event before this card, so there is no recent form, no opposition record and no round data to show.

**Recent form: Junior Tafa** **VERIFIED STATISTIC** *(UFCStats · last 5 of 9 fights on record, most recent first)*

| Date | Opponent | Result | Method | Round |
|---|---|---|---|---|
| 2026-06-06 | Iwo Baraniewski | Loss | KO/TKO | 1 |
| 2026-05-02 | Kevin Christian | Win | KO/TKO | 1 |
| 2026-01-31 | Billy Elekana | Loss | Submission | 2 |
| 2025-07-12 | Tuco Tokkos | Loss | Submission | 2 |
| 2024-10-12 | Sean Sharaf | Win | KO/TKO | 2 |

**Run and activity: Junior Tafa** **CALCULATED METRIC** *(UFCStats · 9 fights on record · method M10)*

- Junior Tafa has lost the most recent fight on record.
- Junior Tafa has fought 4 times in the 24 months before this card.
- Junior Tafa comes in 189 days after the last fight on record. The gaps before the last 5 fights on record, most recent first: 35, 91, 203, 273, 56 days.

**Strength of opposition: Junior Tafa** **CALCULATED METRIC** *(UFCStats · the opponents in the last 5 fights on record · method M11)*

| Opponent | Fought on | Opponent's record going in |
|---|---|---|
| Iwo Baraniewski | 2026-06-06 | 2-0 |
| Kevin Christian | 2026-05-02 | 0-1 |
| Billy Elekana | 2026-01-31 | 2-1 |
| Tuco Tokkos | 2025-07-12 | 0-2 |
| Sean Sharaf | 2024-10-12 | 0-0 |

- Junior Tafa's last 5 opponents had a combined 4-4 record at UFC events going into those fights, and 1 of them had no earlier fight on record.

**Striking and grappling: last five fights** **CALCULATED METRIC** *(UFCStats · Junior Tafa: 5 fights, 29.1 minutes · method M12)*

| Fighter | Fights | Minutes | Sig. strikes landed / min | Sig. strikes absorbed / min | Takedowns / 15 min | Time in control | Time being controlled |
|---|---|---|---|---|---|---|---|
| Junior Tafa | 5 | 29.1 | 5.30 | 3.68 | 0.0 | 3% | 36% |

- Striking and grappling rates are left out for Quentin Pasley: not enough fights on record (0; this needs 3).

**Round by round: significant strikes** **CALCULATED METRIC** *(UFCStats · Junior Tafa: 9 fights · method M13)*

| Fighter | Round | Rounds fought | Landed per round | Absorbed per round |
|---|---|---|---|---|
| Junior Tafa | Round 1 | 9 | 14.0 | 12.7 |
| Junior Tafa | Round 2 | 5 | 13.2 | 7.4 |
| Junior Tafa | Round 3 and later | 1 | 8.0 | 2.0 |

- Round-by-round averages are left out for Quentin Pasley: not enough fights on record (0; this needs 3).

**Late rounds and how losses came** **CALCULATED METRIC** *(UFCStats · Junior Tafa: 9 fights · method M14)*

- 1 of Junior Tafa's 9 fights on record reached round 3.
- Round 3 pace against round 1 pace is left out for Junior Tafa: fewer than 3 fights on record reached round 3 with round data.
- Junior Tafa's 6 losses on record: 2 by knockout or technical knockout (doctor stoppages included), 3 by submission, 1 by decision. Stopped 5 times.
- Junior Tafa has scored 2 knockdowns and been knocked down 2 times in those 9 fights.

> This describes what happened in past fights. It is not a prediction. In CFL's own testing, cardio does not predict winners: late-round pace has gone with how long fights last, not with who wins them.

**CFL's reading** (interpretation, not a forecast)

- **EDITORIAL READING** Pasley has no UFC fights on record — every stat comparison above is thinner than it looks. *(A limit on how much this fight's data can tell you.)*

**Reported developments**

- Nothing reported for this fight that CFL could source.

**Storyline**

- No storyline has been written for this fight.

---

## 10. Jacqueline Cavalcanti vs Michelle Montague

*Women's Bantamweight · Early prelims*

**Talking points** (each restates a figure in this section; none is a forecast)

- **CALCULATED METRIC** Michelle Montague has not fought in 231 days. *(from: Run and activity: Michelle Montague)*
- **CALCULATED METRIC** Michelle Montague has won 2 fights in a row at UFC events. *(from: Run and activity: Michelle Montague)*
- **CALCULATED METRIC** Jacqueline Cavalcanti's last 5 opponents were a combined 22-13 at UFC events going in. Michelle Montague's last 2 opponents were 11-9. *(from: Strength of opposition: Jacqueline Cavalcanti; Strength of opposition: Michelle Montague)*
- **CALCULATED METRIC** Jacqueline Cavalcanti has been stopped 0 times in 1 loss on record. *(from: Late rounds and how losses came)*
- **CALCULATED METRIC** 6 of Jacqueline Cavalcanti's 6 fights on record reached round 3. *(from: Late rounds and how losses came)*

**Measured**

| Label | Line | Source and basis |
|---|---|---|
| **VERIFIED STATISTIC** | Jacqueline Cavalcanti vs Michelle Montague is on the official bout list as a women's bantamweight bout (checked 2026-12-07). | UFC.com event page |
| **CALCULATED METRIC** | Jacqueline Cavalcanti is 5-1 in the fights CFL has on record from UFC events. | UFCStats · 6 fights on record · method M4 |
| **CALCULATED METRIC** | Jacqueline Cavalcanti last fought on 2026-05-16: a loss to Ketlen Vieira (Decision - Unanimous, round 3). That is 210 days before this card. | UFCStats · method M5 |
| **CALCULATED METRIC** | Jacqueline Cavalcanti is 29. | UFCStats · method M6 |
| **VERIFIED STATISTIC** | Jacqueline Cavalcanti's reach is 70 inches. | UFCStats |
| **VERIFIED STATISTIC** | Jacqueline Cavalcanti fights orthodox. | UFCStats |
| **VERIFIED STATISTIC** | Jacqueline Cavalcanti lands 5.3 significant strikes a minute. | UFCStats · career rate, last refreshed 2026-05-01 (before the last fight above) |
| **VERIFIED STATISTIC** | Jacqueline Cavalcanti absorbs 3.0 significant strikes a minute. | UFCStats · career rate, last refreshed 2026-05-01 (before the last fight above) |
| **VERIFIED STATISTIC** | Jacqueline Cavalcanti averages 0.0 takedowns per 15 minutes. | UFCStats · career rate, last refreshed 2026-05-01 (before the last fight above) |
| **VERIFIED STATISTIC** | Jacqueline Cavalcanti stops 85% of takedowns attempted on them. | UFCStats · career rate, last refreshed 2026-05-01 (before the last fight above) |
| **CALCULATED METRIC** | Michelle Montague is 2-0 in the fights CFL has on record from UFC events. | UFCStats · 2 fights on record · method M4 |
| **CALCULATED METRIC** | Michelle Montague last fought on 2026-04-25: a win over Mayra Bueno Silva (Decision - Unanimous, round 3). That is 231 days before this card. | UFCStats · method M5 |
| **CALCULATED METRIC** | Michelle Montague is 33. | UFCStats · method M6 |
| **VERIFIED STATISTIC** | Michelle Montague's reach is 68 inches. | UFCStats |
| **VERIFIED STATISTIC** | Michelle Montague fights southpaw. | UFCStats |
| **CALCULATED METRIC** | Career rates are left out for Michelle Montague: fewer than 3 fights on record is too little to rest a rate on. | UFCStats · 2 fights on record · method M17 |
| **CALCULATED METRIC** | Across 6 sportsbooks, with the bookmaker's margin removed, the market puts Michelle Montague at 58% (captured 2026-12-07 14:52 UTC). | Sportsbook prices (The Odds API) · method M7 |
| **VERIFIED STATISTIC** | Best captured price on Jacqueline Cavalcanti: +139 at BetOnline.ag. | Sportsbook prices (The Odds API) |
| **VERIFIED STATISTIC** | Best captured price on Michelle Montague: -155 at Bovada. | Sportsbook prices (The Odds API) |
| **CALCULATED METRIC** | The market has moved 2.3 points toward Michelle Montague since CFL's first broad capture on 2026-12-05 (5 sportsbooks compared). | Sportsbook prices (The Odds API) · method M8 |
| **CALCULATED METRIC** | Sportsbooks disagree by 1.9 points on this fight. | Sportsbook prices (The Odds API) · method M9 |

**Recent form: Jacqueline Cavalcanti** **VERIFIED STATISTIC** *(UFCStats · last 5 of 6 fights on record, most recent first)*

| Date | Opponent | Result | Method | Round |
|---|---|---|---|---|
| 2026-05-16 | Ketlen Vieira | Loss | Decision - Unanimous | 3 |
| 2025-11-08 | Mayra Bueno Silva | Win | Decision - Unanimous | 3 |
| 2025-02-15 | Julia Avila | Win | Decision - Unanimous | 3 |
| 2024-09-28 | Nora Cornolle | Win | Decision - Split | 3 |
| 2024-08-24 | Josiane Nunes | Win | Decision - Split | 3 |

**Run and activity: Jacqueline Cavalcanti** **CALCULATED METRIC** *(UFCStats · 6 fights on record · method M10)*

- Jacqueline Cavalcanti has lost the most recent fight on record.
- Jacqueline Cavalcanti has fought 3 times in the 24 months before this card.
- Jacqueline Cavalcanti comes in 210 days after the last fight on record. The gaps before the last 5 fights on record, most recent first: 189, 266, 140, 35, 357 days.

**Strength of opposition: Jacqueline Cavalcanti** **CALCULATED METRIC** *(UFCStats · the opponents in the last 5 fights on record · method M11)*

| Opponent | Fought on | Opponent's record going in |
|---|---|---|
| Ketlen Vieira | 2026-05-16 | 9-5 |
| Mayra Bueno Silva | 2025-11-08 | 5-5 (2 with no winner) |
| Julia Avila | 2025-02-15 | 3-2 |
| Nora Cornolle | 2024-09-28 | 2-0 |
| Josiane Nunes | 2024-08-24 | 3-1 |

- Jacqueline Cavalcanti's last 5 opponents had a combined 22-13 record at UFC events going into those fights.

**Recent form: Michelle Montague** **VERIFIED STATISTIC** *(UFCStats · all 2 fights on record, most recent first)*

| Date | Opponent | Result | Method | Round |
|---|---|---|---|---|
| 2026-04-25 | Mayra Bueno Silva | Win | Decision - Unanimous | 3 |
| 2025-09-27 | Luana Carolina | Win | Decision - Unanimous | 3 |

**Run and activity: Michelle Montague** **CALCULATED METRIC** *(UFCStats · 2 fights on record · method M10)*

- Michelle Montague has won 2 fights in a row.
- Michelle Montague has fought 2 times in the 24 months before this card.
- Michelle Montague comes in 231 days after the last fight on record. The gaps before the last 1 fight on record, most recent first: 210 days.

**Strength of opposition: Michelle Montague** **CALCULATED METRIC** *(UFCStats · the opponents in the last 2 fights on record · method M11)*

| Opponent | Fought on | Opponent's record going in |
|---|---|---|
| Mayra Bueno Silva | 2026-04-25 | 5-6 (2 with no winner) |
| Luana Carolina | 2025-09-27 | 6-3 |

- Michelle Montague's last 2 opponents had a combined 11-9 record at UFC events going into those fights.

**Striking and grappling: last five fights** **CALCULATED METRIC** *(UFCStats · Jacqueline Cavalcanti: 5 fights, 75.0 minutes · method M12)*

| Fighter | Fights | Minutes | Sig. strikes landed / min | Sig. strikes absorbed / min | Takedowns / 15 min | Time in control | Time being controlled |
|---|---|---|---|---|---|---|---|
| Jacqueline Cavalcanti | 5 | 75.0 | 4.68 | 3.05 | 0.0 | 3% | 15% |

- Striking and grappling rates are left out for Michelle Montague: not enough fights on record (2; this needs 3).

**Round by round: significant strikes** **CALCULATED METRIC** *(UFCStats · Jacqueline Cavalcanti: 6 fights · method M13)*

| Fighter | Round | Rounds fought | Landed per round | Absorbed per round |
|---|---|---|---|---|
| Jacqueline Cavalcanti | Round 1 | 6 | 26.3 | 14.2 |
| Jacqueline Cavalcanti | Round 2 | 6 | 21.8 | 12.5 |
| Jacqueline Cavalcanti | Round 3 and later | 6 | 31.3 | 18.0 |

- Round-by-round averages are left out for Michelle Montague: not enough fights on record (2; this needs 3).

**Late rounds and how losses came** **CALCULATED METRIC** *(UFCStats · Jacqueline Cavalcanti: 6 fights; Michelle Montague: 2 fights · method M14)*

- 6 of Jacqueline Cavalcanti's 6 fights on record reached round 3.
- In the 6 fights where round 3 lasted at least a minute, Jacqueline Cavalcanti landed 5.27 significant strikes a minute in round 1 and 6.27 in round 3. Round 3 was 119% of the round 1 pace.
- Jacqueline Cavalcanti's 1 loss on record: 0 by knockout or technical knockout (doctor stoppages included), 0 by submission, 1 by decision. Stopped 0 times.
- Jacqueline Cavalcanti has scored 0 knockdowns and been knocked down 0 times in those 6 fights.
- 2 of Michelle Montague's 2 fights on record reached round 3.
- Round 3 pace against round 1 pace is left out for Michelle Montague: fewer than 3 fights on record reached round 3 with round data.
- Michelle Montague has no loss in the 2 fights on record.
- Michelle Montague has scored 0 knockdowns and been knocked down 0 times in those 2 fights.

> This describes what happened in past fights. It is not a prediction. In CFL's own testing, cardio does not predict winners: late-round pace has gone with how long fights last, not with who wins them.

**CFL's reading** (interpretation, not a forecast)

- **EDITORIAL READING** Cavalcanti is 4 years younger than Montague *(CFL's reading of the UFCStats figures above. A measured difference, not a forecast.)*
- **EDITORIAL READING** Cavalcanti is 2" longer — a raw reach edge does not survive controlling for the betting line, so read it as physical context *(CFL's reading of the UFCStats figures above. A measured difference, not a forecast.)*

**Reported developments**

- **REPORTED BY OTHERS** Reported as moved to this card from an earlier event, for undisclosed reasons (Wikipedia cites Yahoo, 1 November 2026). *([Wikipedia, UFC 335](https://en.wikipedia.org/wiki/UFC_335). Not confirmed by CFL.)*

**Storyline**

- No storyline has been written for this fight.

---

## 11. Malcolm Wellmaker vs John Yannis

*Featherweight · Early prelims*

**Talking points** (each restates a figure in this section; none is a forecast)

- **CALCULATED METRIC** John Yannis has not fought in 189 days. *(from: Run and activity: John Yannis)*
- **CALCULATED METRIC** Malcolm Wellmaker has lost 3 fights in a row at UFC events. *(from: Run and activity: Malcolm Wellmaker)*
- **CALCULATED METRIC** Malcolm Wellmaker's last 5 opponents were a combined 3-5 at UFC events going in. John Yannis's last 3 opponents were 4-2. *(from: Strength of opposition: Malcolm Wellmaker; Strength of opposition: John Yannis)*
- **CALCULATED METRIC** Over the last five fights, Malcolm Wellmaker landed 3.85 significant strikes a minute and John Yannis landed 3.56. *(from: Striking and grappling: last five fights)*
- **CALCULATED METRIC** Malcolm Wellmaker has been stopped 2 times in 3 losses on record. *(from: Late rounds and how losses came)*

**Measured**

| Label | Line | Source and basis |
|---|---|---|
| **VERIFIED STATISTIC** | Malcolm Wellmaker vs John Yannis is on the official bout list as a featherweight bout (checked 2026-12-07). | UFC.com event page |
| **CALCULATED METRIC** | Malcolm Wellmaker is 2-3 in the fights CFL has on record from UFC events. | UFCStats · 5 fights on record · method M4 |
| **CALCULATED METRIC** | Malcolm Wellmaker last fought on 2026-10-10: a loss to Otari Tanzilovi (KO/TKO, round 2). That is 63 days before this card. | UFCStats · method M5 |
| **CALCULATED METRIC** | Malcolm Wellmaker is 32. | UFCStats · method M6 |
| **VERIFIED STATISTIC** | Malcolm Wellmaker's reach is 71 inches. | UFCStats |
| **VERIFIED STATISTIC** | Malcolm Wellmaker fights switch. | UFCStats |
| **VERIFIED STATISTIC** | Malcolm Wellmaker lands 4.1 significant strikes a minute. | UFCStats · career rate, last refreshed 2026-05-01 (before the last fight above) |
| **VERIFIED STATISTIC** | Malcolm Wellmaker absorbs 4.4 significant strikes a minute. | UFCStats · career rate, last refreshed 2026-05-01 (before the last fight above) |
| **VERIFIED STATISTIC** | Malcolm Wellmaker averages 0.0 takedowns per 15 minutes. | UFCStats · career rate, last refreshed 2026-05-01 (before the last fight above) |
| **VERIFIED STATISTIC** | Malcolm Wellmaker stops 47% of takedowns attempted on them. | UFCStats · career rate, last refreshed 2026-05-01 (before the last fight above) |
| **CALCULATED METRIC** | John Yannis is 1-2 in the fights CFL has on record from UFC events. | UFCStats · 3 fights on record · method M4 |
| **CALCULATED METRIC** | John Yannis last fought on 2026-06-06: a loss to Marcus McGhee (Decision - Unanimous, round 3). That is 189 days before this card. | UFCStats · method M5 |
| **CALCULATED METRIC** | John Yannis is 32. | UFCStats · method M6 |
| **VERIFIED STATISTIC** | John Yannis's reach is 70 inches. | UFCStats |
| **VERIFIED STATISTIC** | John Yannis fights southpaw. | UFCStats |
| **VERIFIED STATISTIC** | John Yannis lands 3.3 significant strikes a minute. | UFCStats · career rate, last refreshed 2026-05-01 (before the last fight above) |
| **VERIFIED STATISTIC** | John Yannis absorbs 1.3 significant strikes a minute. | UFCStats · career rate, last refreshed 2026-05-01 (before the last fight above) |
| **VERIFIED STATISTIC** | John Yannis averages 0.0 takedowns per 15 minutes. | UFCStats · career rate, last refreshed 2026-05-01 (before the last fight above) |
| **VERIFIED STATISTIC** | John Yannis stops 66% of takedowns attempted on them. | UFCStats · career rate, last refreshed 2026-05-01 (before the last fight above) |
| **CALCULATED METRIC** | Across 4 sportsbooks, with the bookmaker's margin removed, the market puts Malcolm Wellmaker at 61% (captured 2026-12-07 14:52 UTC). | Sportsbook prices (The Odds API) · method M7 |
| **VERIFIED STATISTIC** | Best captured price on Malcolm Wellmaker: -168 at Bovada. | Sportsbook prices (The Odds API) |
| **VERIFIED STATISTIC** | Best captured price on John Yannis: +150 at BetRivers. | Sportsbook prices (The Odds API) |
| **CALCULATED METRIC** | No movement figure yet: CFL first captured this fight across three sportsbooks on 2026-12-07, and there is no later capture to compare it with. | Sportsbook prices (The Odds API) · method M16 |
| **CALCULATED METRIC** | Sportsbooks disagree by 1.6 points on this fight. | Sportsbook prices (The Odds API) · method M9 |

**Recent form: Malcolm Wellmaker** **VERIFIED STATISTIC** *(UFCStats · last 5 of 5 fights on record, most recent first)*

| Date | Opponent | Result | Method | Round |
|---|---|---|---|---|
| 2026-10-10 | Otari Tanzilovi | Loss | KO/TKO | 2 |
| 2026-05-16 | Juan Diaz | Loss | Submission | 2 |
| 2025-11-15 | Ethyn Ewing | Loss | Decision - Unanimous | 3 |
| 2025-06-14 | Kris Moutinho | Win | KO/TKO | 1 |
| 2025-04-26 | Cameron Saaiman | Win | KO/TKO | 1 |

**Run and activity: Malcolm Wellmaker** **CALCULATED METRIC** *(UFCStats · 5 fights on record · method M10)*

- Malcolm Wellmaker has lost 3 fights in a row.
- Malcolm Wellmaker has fought 5 times in the 24 months before this card.
- Malcolm Wellmaker comes in 63 days after the last fight on record. The gaps before the last 4 fights on record, most recent first: 147, 182, 154, 49 days.

**Strength of opposition: Malcolm Wellmaker** **CALCULATED METRIC** *(UFCStats · the opponents in the last 5 fights on record · method M11)*

| Opponent | Fought on | Opponent's record going in |
|---|---|---|
| Otari Tanzilovi | 2026-10-10 | 0-1 |
| Juan Diaz | 2026-05-16 | 0-0 |
| Ethyn Ewing | 2025-11-15 | 0-0 |
| Kris Moutinho | 2025-06-14 | 0-2 |
| Cameron Saaiman | 2025-04-26 | 3-2 |

- Malcolm Wellmaker's last 5 opponents had a combined 3-5 record at UFC events going into those fights, and 2 of them had no earlier fight on record.

**Recent form: John Yannis** **VERIFIED STATISTIC** *(UFCStats · all 3 fights on record, most recent first)*

| Date | Opponent | Result | Method | Round |
|---|---|---|---|---|
| 2026-06-06 | Marcus McGhee | Loss | Decision - Unanimous | 3 |
| 2026-04-18 | Jamie Siraj | Win | KO/TKO | 1 |
| 2025-08-02 | Austin Bashi | Loss | Submission | 1 |

**Run and activity: John Yannis** **CALCULATED METRIC** *(UFCStats · 3 fights on record · method M10)*

- John Yannis has lost the most recent fight on record.
- John Yannis has fought 3 times in the 24 months before this card.
- John Yannis comes in 189 days after the last fight on record. The gaps before the last 2 fights on record, most recent first: 49, 259 days.

**Strength of opposition: John Yannis** **CALCULATED METRIC** *(UFCStats · the opponents in the last 3 fights on record · method M11)*

| Opponent | Fought on | Opponent's record going in |
|---|---|---|
| Marcus McGhee | 2026-06-06 | 4-1 |
| Jamie Siraj | 2026-04-18 | 0-0 |
| Austin Bashi | 2025-08-02 | 0-1 |

- John Yannis's last 3 opponents had a combined 4-2 record at UFC events going into those fights, and 1 of them had no earlier fight on record.

**Striking and grappling: last five fights** **CALCULATED METRIC** *(UFCStats · Malcolm Wellmaker: 5 fights, 36.4 minutes; John Yannis: 3 fights, 21.4 minutes · method M12)*

| Fighter | Fights | Minutes | Sig. strikes landed / min | Sig. strikes absorbed / min | Takedowns / 15 min | Time in control | Time being controlled |
|---|---|---|---|---|---|---|---|
| Malcolm Wellmaker | 5 | 36.4 | 3.85 | 4.15 | 0.0 | 5% | 16% |
| John Yannis | 3 | 21.4 | 3.56 | 4.07 | 0.0 | 1% | 13% |

**Round by round: significant strikes** **CALCULATED METRIC** *(UFCStats · Malcolm Wellmaker: 5 fights; John Yannis: 3 fights · method M13)*

| Fighter | Round | Rounds fought | Landed per round | Absorbed per round |
|---|---|---|---|---|
| Malcolm Wellmaker | Round 1 | 5 | 14.2 | 11.4 |
| Malcolm Wellmaker | Round 2 | 3 | 15.7 | 20.7 |
| Malcolm Wellmaker | Round 3 and later | 1 | 22.0 | 32.0 |
| John Yannis | Round 1 | 3 | 11.3 | 7.3 |
| John Yannis | Round 2 | 1 | 30.0 | 35.0 |
| John Yannis | Round 3 and later | 1 | 12.0 | 30.0 |

**Late rounds and how losses came** **CALCULATED METRIC** *(UFCStats · Malcolm Wellmaker: 5 fights; John Yannis: 3 fights · method M14)*

- 1 of Malcolm Wellmaker's 5 fights on record reached round 3.
- Round 3 pace against round 1 pace is left out for Malcolm Wellmaker: fewer than 3 fights on record reached round 3 with round data.
- Malcolm Wellmaker's 3 losses on record: 1 by knockout or technical knockout (doctor stoppages included), 1 by submission, 1 by decision. Stopped 2 times.
- Malcolm Wellmaker has scored 3 knockdowns and been knocked down 1 time in those 5 fights.
- 1 of John Yannis's 3 fights on record reached round 3.
- Round 3 pace against round 1 pace is left out for John Yannis: fewer than 3 fights on record reached round 3 with round data.
- John Yannis's 2 losses on record: 0 by knockout or technical knockout (doctor stoppages included), 1 by submission, 1 by decision. Stopped 1 time.
- John Yannis has scored 1 knockdown and been knocked down 0 times in those 3 fights.

> This describes what happened in past fights. It is not a prediction. In CFL's own testing, cardio does not predict winners: late-round pace has gone with how long fights last, not with who wins them.

**CFL's reading** (interpretation, not a forecast)

- **EDITORIAL READING** Takedown defence: Yannis 66%, Wellmaker 47% *(CFL's reading of the UFCStats figures above. A measured difference, not a forecast.)*

**Reported developments**

- Nothing reported for this fight that CFL could source.

**Storyline**

- No storyline has been written for this fight.

---

## 12. Angela Hill vs Shanelle Dyer

*Women's Strawweight · Early prelims*

**Talking points** (each restates a figure in this section; none is a forecast)

- **CALCULATED METRIC** Angela Hill has not fought in 196 days. *(from: Run and activity: Angela Hill)*
- **CALCULATED METRIC** Shanelle Dyer has won 2 fights in a row at UFC events. *(from: Run and activity: Shanelle Dyer)*
- **CALCULATED METRIC** Angela Hill's last 5 opponents were a combined 13-6 at UFC events going in. Shanelle Dyer's last 2 opponents were 4-7. *(from: Strength of opposition: Angela Hill; Strength of opposition: Shanelle Dyer)*
- **CALCULATED METRIC** Angela Hill has been stopped 2 times in 16 losses on record. *(from: Late rounds and how losses came)*
- **CALCULATED METRIC** 26 of Angela Hill's 30 fights on record reached round 3. *(from: Late rounds and how losses came)*

**Measured**

| Label | Line | Source and basis |
|---|---|---|
| **VERIFIED STATISTIC** | Angela Hill vs Shanelle Dyer is on the official bout list as a women's strawweight bout (checked 2026-12-07). | UFC.com event page |
| **CALCULATED METRIC** | Angela Hill is 14-16 in the fights CFL has on record from UFC events. | UFCStats · 30 fights on record · method M4 |
| **CALCULATED METRIC** | Angela Hill last fought on 2026-05-30: a win over Xiong Jingnan (Decision - Unanimous, round 3). That is 196 days before this card. | UFCStats · method M5 |
| **CALCULATED METRIC** | Angela Hill is 41. | UFCStats · method M6 |
| **VERIFIED STATISTIC** | Angela Hill's reach is 64 inches. | UFCStats |
| **VERIFIED STATISTIC** | Angela Hill fights orthodox. | UFCStats |
| **VERIFIED STATISTIC** | Angela Hill lands 5.4 significant strikes a minute. | UFCStats · career rate, last refreshed 2026-05-01 (before the last fight above) |
| **VERIFIED STATISTIC** | Angela Hill absorbs 5.0 significant strikes a minute. | UFCStats · career rate, last refreshed 2026-05-01 (before the last fight above) |
| **VERIFIED STATISTIC** | Angela Hill averages 0.8 takedowns per 15 minutes. | UFCStats · career rate, last refreshed 2026-05-01 (before the last fight above) |
| **VERIFIED STATISTIC** | Angela Hill stops 72% of takedowns attempted on them. | UFCStats · career rate, last refreshed 2026-05-01 (before the last fight above) |
| **CALCULATED METRIC** | Shanelle Dyer is 2-0 in the fights CFL has on record from UFC events. | UFCStats · 2 fights on record · method M4 |
| **CALCULATED METRIC** | Shanelle Dyer last fought on 2026-08-22: a win over Elise Reed (KO/TKO, round 3). That is 112 days before this card. | UFCStats · method M5 |
| **CALCULATED METRIC** | Shanelle Dyer is 25. | UFCStats · method M6 |
| **VERIFIED STATISTIC** | Shanelle Dyer's reach is 65 inches. | UFCStats |
| **VERIFIED STATISTIC** | Shanelle Dyer fights orthodox. | UFCStats |
| **CALCULATED METRIC** | Career rates are left out for Shanelle Dyer: fewer than 3 fights on record is too little to rest a rate on. | UFCStats · 2 fights on record · method M17 |
| **CALCULATED METRIC** | Across 5 sportsbooks, with the bookmaker's margin removed, the market puts Shanelle Dyer at 70% (captured 2026-12-07 14:52 UTC). | Sportsbook prices (The Odds API) · method M7 |
| **VERIFIED STATISTIC** | Best captured price on Angela Hill: +240 at BetMGM. | Sportsbook prices (The Odds API) |
| **VERIFIED STATISTIC** | Best captured price on Shanelle Dyer: -240 at BetOnline.ag. | Sportsbook prices (The Odds API) |
| **CALCULATED METRIC** | No movement figure yet: CFL first captured this fight across three sportsbooks on 2026-12-07, and there is no later capture to compare it with. | Sportsbook prices (The Odds API) · method M16 |
| **CALCULATED METRIC** | Sportsbooks disagree by 3.8 points on this fight. | Sportsbook prices (The Odds API) · method M9 |

**Recent form: Angela Hill** **VERIFIED STATISTIC** *(UFCStats · last 5 of 30 fights on record, most recent first)*

| Date | Opponent | Result | Method | Round |
|---|---|---|---|---|
| 2026-05-30 | Xiong Jingnan | Win | Decision - Unanimous | 3 |
| 2025-11-15 | Fatima Kline | Loss | Decision - Unanimous | 3 |
| 2025-08-09 | Iasmin Lucindo | Loss | Decision - Unanimous | 3 |
| 2025-02-15 | Ketlen Souza | Win | Decision - Split | 3 |
| 2024-08-24 | Tabatha Ricci | Loss | Decision - Unanimous | 3 |

**Run and activity: Angela Hill** **CALCULATED METRIC** *(UFCStats · 30 fights on record · method M10)*

- Angela Hill has won the most recent fight on record.
- Angela Hill has fought 4 times in the 24 months before this card.
- Angela Hill comes in 196 days after the last fight on record. The gaps before the last 5 fights on record, most recent first: 196, 98, 175, 175, 98 days.

**Strength of opposition: Angela Hill** **CALCULATED METRIC** *(UFCStats · the opponents in the last 5 fights on record · method M11)*

| Opponent | Fought on | Opponent's record going in |
|---|---|---|
| Xiong Jingnan | 2026-05-30 | 0-0 |
| Fatima Kline | 2025-11-15 | 2-1 |
| Iasmin Lucindo | 2025-08-09 | 4-2 |
| Ketlen Souza | 2025-02-15 | 2-1 |
| Tabatha Ricci | 2024-08-24 | 5-2 |

- Angela Hill's last 5 opponents had a combined 13-6 record at UFC events going into those fights, and 1 of them had no earlier fight on record.

**Recent form: Shanelle Dyer** **VERIFIED STATISTIC** *(UFCStats · all 2 fights on record, most recent first)*

| Date | Opponent | Result | Method | Round |
|---|---|---|---|---|
| 2026-08-22 | Elise Reed | Win | KO/TKO | 3 |
| 2026-03-21 | Ravena Oliveira | Win | KO/TKO | 2 |

**Run and activity: Shanelle Dyer** **CALCULATED METRIC** *(UFCStats · 2 fights on record · method M10)*

- Shanelle Dyer has won 2 fights in a row.
- Shanelle Dyer has fought 2 times in the 24 months before this card.
- Shanelle Dyer comes in 112 days after the last fight on record. The gaps before the last 1 fight on record, most recent first: 154 days.

**Strength of opposition: Shanelle Dyer** **CALCULATED METRIC** *(UFCStats · the opponents in the last 2 fights on record · method M11)*

| Opponent | Fought on | Opponent's record going in |
|---|---|---|
| Elise Reed | 2026-08-22 | 4-5 |
| Ravena Oliveira | 2026-03-21 | 0-2 |

- Shanelle Dyer's last 2 opponents had a combined 4-7 record at UFC events going into those fights.

**Striking and grappling: last five fights** **CALCULATED METRIC** *(UFCStats · Angela Hill: 5 fights, 75.0 minutes · method M12)*

| Fighter | Fights | Minutes | Sig. strikes landed / min | Sig. strikes absorbed / min | Takedowns / 15 min | Time in control | Time being controlled |
|---|---|---|---|---|---|---|---|
| Angela Hill | 5 | 75.0 | 5.87 | 5.68 | 0.6 | 11% | 21% |

- Striking and grappling rates are left out for Shanelle Dyer: not enough fights on record (2; this needs 3).

**Round by round: significant strikes** **CALCULATED METRIC** *(UFCStats · Angela Hill: 30 fights · method M13)*

| Fighter | Round | Rounds fought | Landed per round | Absorbed per round |
|---|---|---|---|---|
| Angela Hill | Round 1 | 30 | 21.9 | 22.0 |
| Angela Hill | Round 2 | 28 | 31.4 | 24.6 |
| Angela Hill | Round 3 and later | 30 | 27.6 | 27.2 |

- Round-by-round averages are left out for Shanelle Dyer: not enough fights on record (2; this needs 3).

**Late rounds and how losses came** **CALCULATED METRIC** *(UFCStats · Angela Hill: 30 fights; Shanelle Dyer: 2 fights · method M14)*

- 26 of Angela Hill's 30 fights on record reached round 3.
- In the 26 fights where round 3 lasted at least a minute, Angela Hill landed 4.63 significant strikes a minute in round 1 and 5.84 in round 3. Round 3 was 126% of the round 1 pace.
- Angela Hill's 16 losses on record: 0 by knockout or technical knockout (doctor stoppages included), 2 by submission, 14 by decision. Stopped 2 times.
- Angela Hill has scored 3 knockdowns and been knocked down 2 times in those 30 fights.
- 1 of Shanelle Dyer's 2 fights on record reached round 3.
- Round 3 pace against round 1 pace is left out for Shanelle Dyer: fewer than 3 fights on record reached round 3 with round data.
- Shanelle Dyer has no loss in the 2 fights on record.
- Shanelle Dyer has scored 0 knockdowns and been knocked down 0 times in those 2 fights.

> This describes what happened in past fights. It is not a prediction. In CFL's own testing, cardio does not predict winners: late-round pace has gone with how long fights last, not with who wins them.

**CFL's reading** (interpretation, not a forecast)

- **EDITORIAL READING** Dyer is 16 years younger than Hill *(CFL's reading of the UFCStats figures above. A measured difference, not a forecast.)*

**Reported developments**

- Nothing reported for this fight that CFL could source.

**Storyline**

- No storyline has been written for this fight.

---

## 13. Roque Conceicao vs Nilson Rojas

*Flyweight · Early prelims*

**Talking points** (each restates a figure in this section; none is a forecast)

- **CALCULATED METRIC** CFL has no completed fight on record for Roque Conceicao at a UFC event before this card. *(from: Recent form: Roque Conceicao)*
- **CALCULATED METRIC** Nilson Rojas has not fought in 105 days. *(from: Run and activity: Nilson Rojas)*
- **CALCULATED METRIC** Nilson Rojas has been stopped 1 time in 1 loss on record. *(from: Late rounds and how losses came)*
- **CALCULATED METRIC** Sportsbooks disagree by 2.1 points on this fight. *(from: Measured)*

**Measured**

| Label | Line | Source and basis |
|---|---|---|
| **VERIFIED STATISTIC** | Roque Conceicao vs Nilson Rojas is on the official bout list as a flyweight bout (checked 2026-12-07). | UFC.com event page |
| **CALCULATED METRIC** | CFL has no completed fight on record for Roque Conceicao at a UFC event, so there are no UFC statistics to show. | UFCStats · method M3 |
| **CALCULATED METRIC** | Nilson Rojas is 0-1 in the fights CFL has on record from UFC events. | UFCStats · 1 fight on record · method M4 |
| **CALCULATED METRIC** | Nilson Rojas last fought on 2026-08-29: a loss to Bilal Hasan (KO/TKO, round 2). That is 105 days before this card. | UFCStats · method M5 |
| **CALCULATED METRIC** | Nilson Rojas is 27. | UFCStats · method M6 |
| **VERIFIED STATISTIC** | Nilson Rojas's reach is 63 inches. | UFCStats |
| **VERIFIED STATISTIC** | Nilson Rojas fights orthodox. | UFCStats |
| **CALCULATED METRIC** | Career rates are left out for Nilson Rojas: fewer than 3 fights on record is too little to rest a rate on. | UFCStats · 1 fight on record · method M17 |
| **CALCULATED METRIC** | Across 6 sportsbooks, with the bookmaker's margin removed, the market puts Roque Conceicao at 67% (captured 2026-12-07 14:52 UTC). | Sportsbook prices (The Odds API) · method M7 |
| **VERIFIED STATISTIC** | Best captured price on Roque Conceicao: -225 at BetOnline.ag. | Sportsbook prices (The Odds API) |
| **VERIFIED STATISTIC** | Best captured price on Nilson Rojas: +200 at BetMGM. | Sportsbook prices (The Odds API) |
| **CALCULATED METRIC** | The market has moved 1.1 points toward Nilson Rojas since CFL's first broad capture on 2026-12-05 (5 sportsbooks compared). | Sportsbook prices (The Odds API) · method M8 |
| **CALCULATED METRIC** | Sportsbooks disagree by 2.1 points on this fight. | Sportsbook prices (The Odds API) · method M9 |

**Recent form: Roque Conceicao** **CALCULATED METRIC** *(UFCStats · 0 fights on record · method M3)*

- Roque Conceicao: not enough fights on record. CFL holds no completed fight for Roque Conceicao at a UFC event before this card, so there is no recent form, no opposition record and no round data to show.

**Recent form: Nilson Rojas** **VERIFIED STATISTIC** *(UFCStats · all 1 fight on record, most recent first)*

| Date | Opponent | Result | Method | Round |
|---|---|---|---|---|
| 2026-08-29 | Bilal Hasan | Loss | KO/TKO | 2 |

**Run and activity: Nilson Rojas** **CALCULATED METRIC** *(UFCStats · 1 fight on record · method M10)*

- Nilson Rojas has lost the most recent fight on record.
- Nilson Rojas has fought 1 time in the 24 months before this card.
- Nilson Rojas comes in 105 days after the last fight on record.

**Strength of opposition: Nilson Rojas** **CALCULATED METRIC** *(UFCStats · the opponents in the last 1 fight on record · method M11)*

| Opponent | Fought on | Opponent's record going in |
|---|---|---|
| Bilal Hasan | 2026-08-29 | 0-0 |

- Nilson Rojas's last 1 opponent had a combined 0-0 record at UFC events going into those fights, and 1 of them had no earlier fight on record.

**Striking and grappling: last five fights** **CALCULATED METRIC** *(UFCStats · no fighter with enough fights · method M12)*

- Striking and grappling rates are left out for Roque Conceicao: not enough fights on record (0; this needs 3).
- Striking and grappling rates are left out for Nilson Rojas: not enough fights on record (1; this needs 3).

**Round by round: significant strikes** **CALCULATED METRIC** *(UFCStats · no fighter with enough fights · method M13)*

- Round-by-round averages are left out for Roque Conceicao: not enough fights on record (0; this needs 3).
- Round-by-round averages are left out for Nilson Rojas: not enough fights on record (1; this needs 3).

**Late rounds and how losses came** **CALCULATED METRIC** *(UFCStats · Nilson Rojas: 1 fight · method M14)*

- 0 of Nilson Rojas's 1 fight on record reached round 3.
- Round 3 pace against round 1 pace is left out for Nilson Rojas: fewer than 3 fights on record reached round 3 with round data.
- Nilson Rojas's 1 loss on record: 1 by knockout or technical knockout (doctor stoppages included), 0 by submission, 0 by decision. Stopped 1 time.
- Nilson Rojas has scored 0 knockdowns and been knocked down 1 time in those 1 fight.

> This describes what happened in past fights. It is not a prediction. In CFL's own testing, cardio does not predict winners: late-round pace has gone with how long fights last, not with who wins them.

**CFL's reading** (interpretation, not a forecast)

- **EDITORIAL READING** Conceicao is 4" longer — a raw reach edge does not survive controlling for the betting line, so read it as physical context *(CFL's reading of the UFCStats figures above. A measured difference, not a forecast.)*
- **EDITORIAL READING** Conceicao has no UFC fights on record — every stat comparison above is thinner than it looks. *(A limit on how much this fight's data can tell you.)*

**Reported developments**

- Nothing reported for this fight that CFL could source.

**Storyline**

- No storyline has been written for this fight.

---

# Sources

- **UFCStats.** Fighter records and career statistics, as published by UFCStats and collected by CFL's scraper.
- **Sportsbook prices (The Odds API).** Prices CFL captured from sportsbooks on its own schedule. Captures, not live quotes.
- **UFC.com event page.** The official bout list: who is fighting whom, at what weight, on which part of the card.
- **Published reports.** News outlets and Wikipedia, named and linked on each line. CFL did not witness these and repeats them as reported.
- **CFL Factor Lab.** CFL's own tests of which statistics have gone with winning, scored fight by fight.

# Methods

Each calculated line above names its method by code.

- **M1.** A count of the fight sections below.
- **M2.** A count of the fights with a price on both fighters.
- **M3.** A count of zero: CFL holds no completed fight for this fighter at a UFC event dated before this card.
- **M4.** Counted by CFL from the completed fights it holds from UFC events dated before this card. Not a whole professional record.
- **M5.** Days between the date of the last fight on record and the date of this card.
- **M6.** Worked out from the date of birth UFCStats publishes.
- **M7.** For each sportsbook CFL removes the bookmaker's margin from its two prices, then takes the middle value across the sportsbooks.
- **M8.** The change in that middle value between CFL's first broad capture and its latest one, using only the sportsbooks that quoted at both.
- **M9.** The gap between the highest and the lowest sportsbook, after the margin is removed from each.
- **M10.** Counted by CFL from the fights it holds from UFC events dated before this card. A run counts back from the most recent fight until the result changes. "The last 24 months" runs back from the date of this card.
- **M11.** For each of the last five opponents, CFL counts that opponent's wins and losses in the fights it holds from UFC events dated before the day the two fought. An opponent with no earlier fight on record counts as 0-0. The combined figure adds those records together. It counts fights at UFC events only, not a whole professional record, and it says nothing about how good any opponent was on the night.
- **M12.** Added up by CFL from UFCStats round totals over the last five fights on record (fewer if fewer are on record). Minutes are real fight time: a round that ended early counts for the time it lasted, taken from the recorded round and time of the finish. Control share is control time divided by fight time.
- **M13.** Averages by CFL from UFCStats round totals over every fight on record. Only rounds that were fought are counted, and the number of rounds behind each average is shown. A round that ended early still counts as one round, so a short round pulls an average down.
- **M14.** Counted by CFL from results and UFCStats round totals. "Reached round 3" means the fight was still going when round 3 began. Round 3 pace against round 1 pace uses only fights that reached round 3, compares significant strikes landed a minute in each, and leaves out any round under a minute. It needs three such fights.
- **M15.** Worked out by CFL by comparing the figures printed in this brief across the whole card.
- **M16.** A rule, not a figure: CFL does not print a movement number it cannot stand behind.
- **M17.** A rule, not a figure: under 3 fights on record, rates are not printed.

# Limitations

- Prices are the last ones CFL captured, not live quotes. Check the sportsbook before acting on anything here.
- Movement is measured from CFL's first broad capture of a fight, across the sportsbooks quoting at both ends. CFL has never seen a sportsbook's opening line and does not claim to.
- Statistics describe fights that already happened. A measurable advantage is not a forecast, and nothing here is added up into one.
- This brief does not name a winner and is not betting advice.
- A fighter with no UFC fights on record has no UFC statistics. Where that is the case the brief says so instead of filling the gap.
- Fighter records are counted from the fight results CFL holds from UFC events, which can include Dana White's Contender Series. They are not a fighter's whole professional record.
- Career rates (strikes a minute, takedowns, takedown defence) are refreshed on CFL's schedule, not after every fight. Each one carries the date it was last refreshed, and they are left out for a fighter with fewer than three fights on record.
- Developments are things other people reported. Each names who reported it and links to it. CFL has not confirmed them independently, and a card can change after this brief was written.
- Storylines are written by a person and are opinion. Where none has been written, none is shown.
- Recent form, opposition records, round data and late-round figures count only the fights CFL holds from UFC events. A fighter's bouts elsewhere are not in them.
- Round-by-round figures come from small numbers of rounds. Each one shows how many rounds or fights are behind it, and is left out when there are too few.
- An opponent's record going into a fight is a count of wins and losses. It does not measure how good that opponent was.
- Talking points restate figures printed in the same section. They are not reasons to expect a result.

# What this sample does not yet have

- **No storyline.** No person has written one for any fight, and the brief does not write its own.
- **It has not been reviewed for publication.** It is a draft. Publishing a brief is a decision for the owner of the site, and the tables a published brief lives in do not exist on production yet.
- **Career rates are old.** The four career-rate lines per fighter (strikes landed and absorbed a minute, takedowns per 15 minutes, takedown defence) were last refreshed on 2026-05-01 for every fighter who has them, and each line says so. The rates in the fight-history blocks are newer: they are counted from round data up to each fighter's last fight before the card.
- **Three fighters have no UFC data at all** (Chris Ewert, Quentin Pasley, Roque Conceicao), and five more have fewer than three fights on record (Ethyn Ewing, Cody Haddon, Michelle Montague, Shanelle Dyer, Nilson Rojas), so their rate, round-by-round and late-round blocks are left out in words. No Contender Series bout is in the rows CFL holds for any fighter on this card, so a fighter whose only earlier bouts were there shows as having none.
- **Round 3 pace against round 1 pace is left out for twelve of the 26 fighters:** the three with no fights, and nine with fewer than three fights that reached a round 3 of at least a minute (Damian Pinas, Ethyn Ewing, Cody Haddon, Junior Tafa, Michelle Montague, Malcolm Wellmaker, John Yannis, Shanelle Dyer, Nilson Rojas).
- **One movement figure is withheld and four more do not exist.** The stored movement figure for Pereira vs Pavlovich contradicted the captured prices and is not printed; the cause has not been found. Four other fights have no movement figure because CFL held too few captures to compare. Eight of 13 have one.
- **Market figures are at printed precision.** The raw sportsbook rows cannot be read from outside, so the market lines are the frozen brief's own: whole percentages and one decimal place. There is no per-sportsbook table and no price history chart in this sample.
- **Fights outside UFC events are not counted.** Records, form, opposition records and stoppage counts cover only the fights CFL holds from UFC events. A whole professional record is not in this brief.
- **Opposition strength is a win-loss count only.** It does not weigh who those wins were against, the weight class, or how long ago they were.
- **Not built into this sample, although the round data has them:** strike accuracy and defence, takedown accuracy and attempts, submission attempts, where strikes landed (head, body, leg) and from where (distance, clinch, ground).
- **Scheduled rounds are not stated for any bout.** No official page stated them when the card was checked, and the stored column is not reliable.
- **The venue is a reported line, not a measured one.** CFL's own event row holds the city only.
- **Weight-class history is not shown.** The stored weight class was wrong for three bouts on this card, so the brief takes each bout's weight from the official list and does not say how many times a fighter has fought there.
