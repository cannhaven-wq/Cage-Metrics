# Data Rights Register — Cannon Fight Lab

Compiled 2026-12-14. All terms below were fetched on 2026-12-14 unless a line says otherwise.

> **This is an engineering inventory, not legal advice.** Nobody who wrote it is a lawyer.
> It records what the code does, what each provider's published terms say, and where the two
> may not fit. It does not conclude that any use is lawful or unlawful. Every item marked for
> counsel needs a qualified lawyer before money is taken.

**How to read the labels**

- **VERIFIED** — the term was read from the provider's own page on the date shown, and the quoted words are the provider's.
- **ASSUMED** — taken from the repo's own notes, from general knowledge, or from a page that could not be opened. Not checked against a primary source.
- Quotes are short extracts. Read the full page before relying on one.

---

## Plain-English summary

Sportsbook prices from The Odds API look usable in a paid product: its terms allow commercial display, indefinite storage and derived figures, as long as the raw prices are not "the primary product being sold". The planned Pro feature "historical per-book odds" sits closest to that line and should be put to The Odds API in writing before launch.

The real risk is the fight and fighter statistics. They are scraped from UFCStats with no licence, the scrapers solve an access gate the site put up, and no terms page for that site could be found. The small amount of data taken from UFC.com (fighting style, birthplace) is collected by an automated script, which UFC.com's terms prohibit in plain words.

Polymarket prices and the BestFightOdds historical odds are also held without a licence. Wikidata, Wikipedia and the flag images are clean.

One non-data finding matters as much as any of these: GitHub's published limits say GitHub Pages may not be used to run an online business or a paid service, and the site is hosted there.

Before charging, the owner needs to decide: (1) whether statistics stay in the product unlicensed, move behind a licence, or stay strictly outside what is sold; (2) whether to stop the UFC.com script; (3) whether to get The Odds API's written view on the Pro boundary; (4) where the paid site is hosted.

---

## Part 1 — Data sources

### 1. The Odds API

| Field | Entry |
|---|---|
| **Provider** | The Odds API Pty Ltd (Australia), the-odds-api.com |
| **Data obtained** | UFC/MMA moneyline prices (and totals where requested) from named US sportsbooks, with provider timestamps. Region `us`, American odds. |
| **Where CFL uses it** | Card Lab (`index.html`), Market Lab (`market.html`), Fight Lab (`fight.html`), `parlay.html`, the market chart (`market-chart.js`), alerts (`alerts.js`, `build/send-alerts.js`), the email brief, My Book comparison. Stored in `fight_odds` (append-only) and read through the `v_fight_market_*` / `v_fight_odds_latest_by_book` views. Also the source of the synthetic "CFL Consensus (Odds API)" row. |
| **Acquisition method** | Official API with an account key. `build/fetch-odds.js` calls `api.the-odds-api.com/v4/sports/mma_mixed_martial_arts/odds`, scheduled by `.github/workflows/odds.yml`. Free "Starter" plan, 500 credits a month. |
| **Applicable terms** | https://the-odds-api.com/terms-and-conditions.html — "Last updated: 31 August 2026". VERIFIED. Decisive clauses, under "Restrictions": "Do not resell, repackage, or redistribute our data as a standalone data product. This includes, but is not limited to, offering our data through your own API, data feed, downloadable files, or any other format intended to serve as a source of raw data for others." And: "We support and encourage the use of our data in websites, mobile apps, dashboards, analytical tools, and other user-facing applications, including commercial use, provided our data is not the primary product being sold or redistributed." |
| **Commercial usage permission** | Yes, by the terms, with the "not the primary product" condition. Listed permitted uses include "Displaying our data in a UI, website, or mobile app, including for commercial use" and "Calculating and displaying values you derive from our data". The terms page contains no separate rule for the free plan. VERIFIED that the page is silent on the free plan; ASSUMED that silence means the same terms apply to it. |
| **Redistribution restrictions** | No resale as a raw feed, API, data file or download. "We mainly prohibit reselling the data as a raw data feed, i.e. a competing product." A CSV export or public API of stored prices would fall on the wrong side of this as written. |
| **Attribution requirements** | None. "Attribution to The Odds API is not required, but is always appreciated." `about.html` already names the provider. |
| **Storage/caching restrictions** | None stated. Permitted uses include "Storing our data and retaining it indefinitely". The page has no clause about stored data after an account closes. |
| **Verified licensing status** | **PERMITTED BY TERMS** (conditional on the "primary product" test). |
| **Risk to a paid launch** | **Medium.** The current free site fits the terms as read; the approved Pro line (D-033 A5: "historical per-book odds Pro", "movement history older than 14 days Pro") charges specifically for access to stored per-book prices, which is the closest thing in the plan to the data being "the primary product being sold". |
| **Potential alternatives** | The Odds API paid plans, as listed on its home page 2026-12-14 (VERIFIED): 20K credits $30/month, 100K $59, 5M $119, 15M $249. Paid plans list "All bookmakers" where Starter lists "Most bookmakers"; historical odds are described as "Available on paid usage plans". OpticOdds — aggregates many books; pricing not published, UNVERIFIED. SportsDataIO — quoted per client, no public price, UNVERIFIED for MMA odds. Sportradar — sales-quoted, UNVERIFIED. |
| **Required owner decision** | Send The Odds API a short written description of the Pro boundary (their terms invite this: "If you are unsure whether your use case is permitted, please contact us") and keep the reply. Decide that CFL never ships a download, export or API of raw prices. Decide whether to move to a paid plan (spending money is an L3 gate). |

Also note: the same terms say sportsbook names in the feed are used "solely for identification, descriptive reference, and factual comparison of markets". That describes the provider's own use; it does not grant CFL anything. See section 11.

---

### 2. UFCStats

| Field | Entry |
|---|---|
| **Provider** | ufcstats.com. The operator was not confirmed from the site itself. ASSUMED to be run for the UFC by its statistics vendor. |
| **Data obtained** | Event list, fight cards, results (winner, method, round, time), per-round strike / takedown / control statistics, fighter bios and career rates (height, reach, stance, date of birth, record). This is the base of `events`, `fights`, `fight_rounds`, `fighters`. |
| **Where CFL uses it** | Nearly everything that is not a price: Fight Lab comparisons, `fighter.html`, `event.html`, `cardio.html`, `props.html`, Factor Lab (`stats.html`, `factor-rates.json`), matchup notes (`fight-insights.js`), ~5,000 prerendered stubs under `/f/` and `/e/`, the archive pages, and all model training in `cfl_engine/`. |
| **Acquisition method** | HTML scraping, no API and no agreement. `cage-metrics-scrapper/scraper.py` (fighters, nightly on Railway) and `cage-metrics-event-scrapper/events_scraper.py` plus `weekly_refresh.py`. Requests are rate-limited (1.5 s) and send an identifying User-Agent ("CannonFightLab/1.0 (Personal UFC stats project)"). **The site serves a JavaScript proof-of-work page ("Checking your browser…") before content, and `challenge.py` in both scraper repos computes the answer in Python to get past it.** The repo's own notes also record the site blocking datacenter addresses. |
| **Applicable terms** | **No terms page was found.** http://ufcstats.com/robots.txt returned `User-agent: *` / `Allow: /` (VERIFIED). The home page returned only the proof-of-work interstitial, so the footer and any Terms link could not be read (UNVERIFIED). UFC.com's Terms of Use (https://www.ufc.com/terms) say they apply to "all Ultimate Fighting Championship® web sites, including without limitation, those located at www.ufc.com and www.ufcfightpass.com, and all associated sites linked to www.ufc.com by Zuffa, LLC" — ufcstats.com is not named, and whether it counts as an "associated site" is not something this register can settle. |
| **Commercial usage permission** | None found. No licence is held. |
| **Redistribution restrictions** | Unknown for ufcstats.com itself. If the UFC.com terms were held to cover it, they restrict heavily (see section 3). |
| **Attribution requirements** | Unknown. `about.html` credits UFCStats in prose. |
| **Storage/caching restrictions** | Unknown. |
| **Verified licensing status** | **UNVERIFIED** — no licence, and the governing terms could not be located. If the UFC.com terms apply, the status would be NO LICENCE – TERMS RESTRICT. |
| **Risk to a paid launch** | **High.** The whole statistics layer depends on unlicensed scraping of a site that has added a technical gate against automated access, and the script name on the User-Agent says "Personal" while the product is about to become commercial. |
| **Potential alternatives** | Sportradar — publishes a UFC/MMA API and sells an official UFC feed through sales; no public price, UNVERIFIED. SportsDataIO — MMA/UFC API; "Licenses are quoted per client based on leagues and competitions required, feeds require, and the use case for those feeds" (its help centre, fetched 2026-12-14); its commercial licences permit display and storage and forbid reselling the feed; price UNVERIFIED. Stats Perform — nothing verified, pricing UNVERIFIED. Smaller vendors exist (one search result advertised $19/month); none was checked for where its own data comes from, and a vendor that scrapes the same site does not remove the question. |
| **Required owner decision** | Choose one: (a) obtain a licence or written permission; (b) buy statistics from a licensed vendor; (c) keep statistics free and outside the paid product and accept the remaining risk knowingly; (d) take legal advice first. Separately decide whether solving the proof-of-work gate continues — that specific practice should be shown to counsel. |

---

### 3. UFC.com

| Field | Entry |
|---|---|
| **Provider** | Zuffa, LLC (UFC), www.ufc.com |
| **Data obtained** | (a) The "Fighting style" label from athlete pages (e.g. the discipline a fighter is listed under). (b) "Place of Birth", used to backfill `fighters.birth_place` / `country` / `country_code`. No images, video or prose are taken. |
| **Where CFL uses it** | Fight Lab and `fighter.html` show the style with the line "As listed on their UFC.com athlete page" (`fight.html`, `fight-lab.js`). Country drives every flag on the site. Stored in `fighters.fighting_style` (`fighting_style_src = 'ufc.com'`) and `fighters.country_src`. |
| **Acquisition method** | Automated page fetches. `build/check-fighting-style.js`, daily at 13:35 UTC via `.github/workflows/fighting-style.yml`, requests `https://www.ufc.com/athlete/<slug>` for fighters on upcoming cards with a User-Agent that begins `Mozilla/5.0 (compatible; CannonFightLab-style-check/1.1; …)`. The birthplace backfill ran once (`fighter_country_migration.sql`); its script was not found in this repo. The code comments record UFC.com refusing or altering responses to these runs. |
| **Applicable terms** | https://www.ufc.com/terms — no last-updated date on the page; copyright line reads 2017. VERIFIED via fetch 2026-12-14 (quotes are extracts). "You may not use any “deep-link”, “page-scrape”, “robot”, “spider” or other automatic device, program, algorithm … to access, acquire, copy or monitor any portion of the Site or any Content". Use is allowed "for non-commercial, personal, entertainment use on a single computer only." "Commercial reproduction, distribution or transmission of any part or parts of this website without the prior written permission of the Zuffa, LLC is not permitted." Content may not be "enter[ed] into a database". `https://www.ufc.com/robots.txt` returned HTTP 403 to this session, so robots rules are UNVERIFIED. |
| **Commercial usage permission** | No. The terms limit use to personal, non-commercial. |
| **Redistribution restrictions** | Distribution "in any medium" needs "prior written authorization". |
| **Attribution requirements** | None that would cure the above. CFL already attributes the style label on the page. |
| **Storage/caching restrictions** | The terms list "enter into a database" among things a user may not do with site content. |
| **Verified licensing status** | **NO LICENCE – TERMS RESTRICT.** |
| **Risk to a paid launch** | **High** for the practice, small for the product: the terms prohibit the automated access in plain words, but the data is two short facts per fighter and can be removed or sourced elsewhere without changing what CFL sells. |
| **Potential alternatives** | Wikidata for country (already wired in as `flag-check.yml`). CFL's own style classifier (`v_fighter_style`: grappler / striker / hybrid), which is computed from fight statistics rather than copied. Manual entry (`fighting_style_src = 'manual'` already exists). A licensed vendor's fighter profile feed, pricing UNVERIFIED. |
| **Required owner decision** | Whether to switch off `fighting-style.yml` and stop any further automated UFC.com access before charging, and whether to keep, replace or drop the values already stored. Whether stored facts must be removed is a question for counsel. |

---

### 4. Polymarket

| Field | Entry |
|---|---|
| **Provider** | Polymarket (terms name Adventure One QSS, Inc. as "the Company") |
| **Data obtained** | Prediction-market prices on UFC fights, current and historical. |
| **Where CFL uses it** | An opt-in "Show Polymarket" switch, off by default, drawing a separate chart (`market-chart.js`, view `v_fight_polymarket_series`, `polymarket_chart_view.sql`). It is excluded by name from the consensus, best price, movement and alerts (`v_odds_books_sportsbooks`). Rows sit in `fight_odds`. `parlay.html` copy still says "we shop … Polymarket", which does not match the views. |
| **Acquisition method** | `polymarket/scrape.py` and `polymarket/backfill_history.py` in the `cage-metrics-odds-scrapper` repo, per `research/clv/FIGHT_ODDS_WRITER_INVENTORY.md`. **That repo was not available to this review, so which endpoints it calls is ASSUMED, not verified.** |
| **Applicable terms** | https://polymarket.com/tos — "Effective as of August 11, 2026". VERIFIED. Users may not "Use any data mining tools, robots, crawlers, or similar data gathering and extraction tools to scrape or otherwise remove data from the Site, any other Interface, or Features". They may not "Sell, resell, sublicense, redistribute, or otherwise commercially exploit the Data to any Capital Market Client or market data distributor, unless otherwise agreed to in writing by us". The licence granted is "personal, limited, revocable, non-exclusive, non-sublicensable, non-transferable". The terms add that "the Company reserves the right to grant access to public on-chain infrastructure and the Company’s builder program." The developer documentation home page (https://docs.polymarket.com/) showed no terms, licence or rate-limit statement for the data APIs. |
| **Commercial usage permission** | Not granted by anything read. The resale clause is aimed at professional market firms and data distributors; whether a paid research site is a "market data distributor" is not defined in what was read. |
| **Redistribution restrictions** | As quoted. No clause speaks directly to showing prices on another website. |
| **Attribution requirements** | None stated. CFL labels the line as Polymarket. |
| **Storage/caching restrictions** | None stated beyond the scraping clause. |
| **Verified licensing status** | **NO LICENCE – TERMS RESTRICT** (the scraping clause is broad; whether public API use counts as scraping an "Interface" is open). |
| **Risk to a paid launch** | **Medium.** No licence and restrictive wording, but the feature is optional, off by default, outside every paid figure, and can be removed without touching the rest of the market pages. |
| **Potential alternatives** | Written permission from Polymarket or its builder program (terms and cost UNVERIFIED). Drop the line. Keep it on the free side only. |
| **Required owner decision** | Keep the Polymarket line only on free pages, ask Polymarket in writing, or remove it. Confirm the acquisition method from the odds-scraper repo before deciding. |

Kalshi rows also exist in `fight_odds` (they arrived inside the BestFightOdds page scrape, section 5). They are excluded from every view the public pages read. Kalshi's terms were not fetched: UNVERIFIED.

---

### 5. BestFightOdds (historical odds already held)

| Field | Entry |
|---|---|
| **Provider** | bestfightodds.com (footer: Pacific Tide Media Inc.) |
| **Data obtained** | (W0) a consensus opening and closing price per fighter, 2007 to mid-2026 — about 6,950 fights before 2025. (W1) a per-book page scrape for two cards in May–June 2026, including FanDuel, Caesars, BetRivers, BetWay, Unibet and Kalshi. Described in `research/backtest/RESULTS_2026-10-21.md`. |
| **Where CFL uses it** | The only pre-2025 prices CFL holds. Training and backtests in `cfl_engine/` and `research/backtest/`; the archive pages' return figures; ASSUMED also the historical "market-even" cohort behind Factor Lab (`build/factor-rates.js` reads closing prices from `fight_odds`). The W1 rows carry `source_url` = a bestfightodds.com page. |
| **Acquisition method** | Scraped. The writer was `backfill_odds.py` in `cage-metrics-odds-scrapper`, now retired. Not reviewed directly (repo not available): ASSUMED from this repo's notes. |
| **Applicable terms** | https://www.bestfightodds.com/terms — no date. VERIFIED. The entire page reads: "Although the service is designed to give accurate information it is provided on an "as is" and "as available" basis. We expressely disclaim any and all warranties, express or implied, including any warranties as to the availability, accuracy or content of the information." `robots.txt` allows all paths except `/cnadm/`. Footer: "Copyright © 2026 Pacific Tide Media Inc." |
| **Commercial usage permission** | Not addressed. |
| **Redistribution restrictions** | Not addressed. |
| **Attribution requirements** | Not addressed. |
| **Storage/caching restrictions** | Not addressed. |
| **Verified licensing status** | **NO LICENCE – TERMS SILENT.** |
| **Risk to a paid launch** | **Medium.** Silent terms are not permission, and a compiled odds archive is the kind of thing database-right and compilation arguments are made about; exposure rises if any paid surface shows or depends on these historical prices. |
| **Potential alternatives** | The Odds API historical odds ("Available on paid usage plans"; from $30/month as listed). The up-to-$30 historical purchase already approved for later (D-031 / D-033 E3, T-107; nothing bought). Ask BestFightOdds for written permission. |
| **Required owner decision** | Whether any Pro surface may read pre-2025 prices at all until this is settled; whether to ask BestFightOdds in writing; whether T-107's purchase should require a seller whose terms allow commercial use. |

---

### 6. Wikidata

| Field | Entry |
|---|---|
| **Provider** | Wikimedia Foundation, wikidata.org |
| **Data obtained** | For each fighter on upcoming cards: country for sport (P1532) and country of citizenship (P27). |
| **Where CFL uses it** | Fills or confirms fighter flags. `build/check-fighter-flags.js`, `.github/workflows/flag-check.yml` (daily). |
| **Acquisition method** | Public API / SPARQL endpoint with an identifying User-Agent. |
| **Applicable terms** | https://www.wikidata.org/wiki/Wikidata:Copyright — VERIFIED: "All structured data from the main, Property, Lexeme, and EntitySchema namespaces is available under the Creative Commons CC0 License". Wikimedia Terms of Use (https://foundation.wikimedia.org/wiki/Policy:Terms_of_Use) prohibit "Engaging in automated uses of the Project Websites that are abusive or disruptive of the services". |
| **Commercial usage permission** | Yes (CC0 places no condition on use). |
| **Redistribution restrictions** | None. |
| **Attribution requirements** | None required. |
| **Storage/caching restrictions** | None. Keep request volume polite and the User-Agent honest. |
| **Verified licensing status** | **PERMITTED BY TERMS.** |
| **Risk to a paid launch** | **Low.** The licence is as open as licences get and the use is a few lookups a day. |
| **Potential alternatives** | None needed. |
| **Required owner decision** | None. |

---

### 7. Wikipedia

| Field | Entry |
|---|---|
| **Provider** | Wikimedia Foundation, en.wikipedia.org |
| **Data obtained** | Results tables from UFC event articles (winner, method, round), read to cross-check CFL's own records. |
| **Where CFL uses it** | Internal checks only: `research/data-integrity/t093_wikipedia_check.py`, `.github/workflows/t093-source-check.yml`, `cage-metrics-event-scrapper/source_check.py`. Nothing from Wikipedia is published on the site, as far as the code shows. |
| **Acquisition method** | MediaWiki API, read-only. |
| **Applicable terms** | https://foundation.wikimedia.org/wiki/Policy:Terms_of_Use — VERIFIED. Text is under the "Creative Commons Attribution-ShareAlike 4.0 International License"; re-users "agree to attribute the authors", for example "Through hyperlink (where possible) or URL to the page or pages that you are reusing." API users "agree to abide by all applicable policies governing the use of the APIs." |
| **Commercial usage permission** | Yes, with attribution and share-alike if text is republished. |
| **Redistribution restrictions** | Republished text must carry the same licence. |
| **Attribution requirements** | Required when content is reused. Not triggered by a private cross-check. |
| **Storage/caching restrictions** | None found. |
| **Verified licensing status** | **PERMITTED BY TERMS.** |
| **Risk to a paid launch** | **Low.** It is a private check, not content. |
| **Potential alternatives** | None needed. |
| **Required owner decision** | None now. If a Wikipedia-sourced value is ever shown to users, add a link to the article. |

---

### 8. Flag images (flagcdn.com / Flagpedia)

| Field | Entry |
|---|---|
| **Provider** | Flagpedia.net (operator named on its terms page), served from flagcdn.com |
| **Data obtained** | Country flag PNGs, hot-linked. |
| **Where CFL uses it** | `_shared.js` (`cfl.flag`, the flag wash) and `index.html`. Visitors' browsers request the image from flagcdn.com directly; `privacy.html` mentions it. |
| **Acquisition method** | `<img>` and CSS background links to `https://flagcdn.com/w40/<code>.png` and `/w320/`. No copy is stored. |
| **Applicable terms** | https://flagpedia.net/terms — "The last update was made on 4 December 2023." VERIFIED: "The flag images provided on our website are in the public domain and can be used freely without restriction." https://flagcdn.com/ describes "a free service" and says "we appreciate backlink to https://flagpedia.net". |
| **Commercial usage permission** | Yes for the images, by the statement above. The page gives no service guarantee for the CDN. |
| **Redistribution restrictions** | None on the flag images. Other site content is reserved. |
| **Attribution requirements** | A backlink is appreciated, not required. |
| **Storage/caching restrictions** | None stated. |
| **Verified licensing status** | **PERMITTED BY TERMS.** |
| **Risk to a paid launch** | **Low.** The only practical exposure is a free third-party CDN going away; hosting the files locally removes it. |
| **Potential alternatives** | Self-host the same public-domain flag files. |
| **Required owner decision** | Optional: self-host, and add a Flagpedia credit. |

---

### 9. ESPN scoreboard feed — NOT USED

| Field | Entry |
|---|---|
| **Provider** | ESPN |
| **Data obtained** | None. |
| **Where CFL uses it** | Nowhere. The only "ESPN" string in site code is "ESPN BET" as a sportsbook name in My Book's dropdown. |
| **Acquisition method** | None. Evaluated and **declined by the owner** (D-033, item F1). |
| **Applicable terms** | Not fetched; not needed. |
| **Commercial usage permission / Redistribution / Attribution / Storage** | Not applicable. |
| **Verified licensing status** | Not applicable — not a source. |
| **Risk to a paid launch** | **Low.** Nothing is taken from it. |
| **Potential alternatives** | — |
| **Required owner decision** | None. Keep it declined unless terms are read first. |

---

### 10. Historical odds purchase, Kaggle and other bulk datasets — NOTHING HELD

- **Historical odds purchase (T-107):** approved for later with a budget up to $30 (D-031, D-033 E3). **Nothing has been bought.** Requirements are in `research/backtest/HISTORICAL_ODDS_PURCHASE_REQUIREMENTS_2026-10-21.md`. Owner decision when it comes up: buy only from a seller whose terms state commercial use and storage are allowed, and file the terms with the receipt.
- **Kaggle or other bulk datasets:** a search of `cfl_engine/`, `research/` and `build/` for "kaggle" found nothing. Model training reads CFL's own tables (UFCStats-derived statistics and the BestFightOdds prices in section 5). VERIFIED by search of this repo only; the odds-scraper repo was not available.
- **Sherdog / Tapology:** mentioned in one research note as places a person could look by hand. No code reads them.

---

### 11. Sportsbook names (no logos)

| Field | Entry |
|---|---|
| **Provider** | The sportsbooks themselves (DraftKings, FanDuel, BetMGM, Bovada, BetOnline, BetUS, Caesars and others) |
| **Data obtained** | Brand names only, as text. They arrive as labels in The Odds API feed. |
| **Where CFL uses it** | Per-book price tables on Card Lab, Fight Lab, Market Lab, `parlay.html`; the My Book dropdown; alert emails. **No sportsbook logo was found**: the only `<img>` tags in site pages are country flags. |
| **Acquisition method** | Text from the odds feed and a hard-coded list in `mybook.html`. |
| **Applicable terms** | None fetched from any sportsbook: UNVERIFIED. `disclaimer.html` section 8 already states CFL is not affiliated with any sportsbook. |
| **Commercial usage permission** | Not granted by anyone. Using a brand name in plain text to identify whose price is shown is commonly treated differently from using a logo or implying endorsement — that is ASSUMED general understanding, not a conclusion, and is a question for counsel. |
| **Redistribution restrictions** | Unknown per book. Each book's own site terms may restrict use of its prices; CFL does not collect from the books directly. |
| **Attribution requirements** | None known. |
| **Storage/caching restrictions** | None known. |
| **Verified licensing status** | **UNVERIFIED.** |
| **Risk to a paid launch** | **Low to Medium.** Text names with a clear no-affiliation statement are a modest exposure; logos, "official" wording or affiliate links would change that. |
| **Potential alternatives** | Affiliate or partner agreements with individual books, which normally come with written brand-use permission (and conflict with the current no-affiliate position). |
| **Required owner decision** | Confirm the rule "names as text, never logos, never implied partnership" and ask counsel to look at it alongside the Terms of Service. |

The same applies to **"UFC" and fighter names**: used as text for identification, with the disclaimer in `disclaimer.html` section 8. Fighter name-and-likeness questions for a paid product were not examined here and belong with counsel.

---

### 12. Fighter photos — NONE

No fighter photograph is shown on any site page (search for `<img>` across root HTML and JS found flags only; the prerender templates carry no headshots). Social images are built by `build/social-engine.js` as generated cards; that file was skimmed, not read line by line, so "no third-party photo in social posts" is ASSUMED. If photos are ever added they need a licence of their own.

---

## Part 2 — Third-party services (not data sources)

These supply infrastructure, not content. Their terms were **not fetched** except where a quote is given, so each is UNVERIFIED as to detail. None of them gives or takes away rights in the data above; the concerns are privacy (who processes member data) and whether the plan in use allows a commercial site.

| Service | What CFL uses it for | Note for a paid launch | Status |
|---|---|---|---|
| **GitHub Pages** | Hosts the whole site | **VERIFIED** (https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits, fetched 2026-12-14): "GitHub Pages is not intended for or allowed to be used as a free web-hosting service to run your online business", including sites "primarily directed at either facilitating commercial transactions or providing commercial software as a service (SaaS)". A subscription site appears to be what this describes. **Risk: High. Owner decision needed on hosting.** | Read; appears to restrict |
| **GitHub Actions** | Runs every scheduled job (odds, snapshots, checks) | Terms not fetched. | UNVERIFIED |
| **Supabase** | Database, auth, edge functions; holds member accounts | Processor of personal data; needs naming in the privacy policy and a data processing agreement. Plan limits not checked. | UNVERIFIED |
| **Railway** | Runs the Python scrapers and the snapshotter | Terms not fetched. Note it is the machine doing the UFCStats scraping. | UNVERIFIED |
| **Plausible** | Page analytics (event name only) | Processor terms not fetched. `privacy.html` naming Plausible is tracked as T-054. | UNVERIFIED |
| **Resend** | Sends email (brief, alerts, confirmations) | Processor of email addresses. Terms not fetched. | UNVERIFIED |
| **Formspree** | Contact form on `contact.html` | Receives whatever a visitor types. Terms not fetched. | UNVERIFIED |
| **Stripe** | Planned payments; nothing live, keys unset | Stripe's own restricted-business rules for gambling-adjacent products were not read. Worth checking before T-066. | UNVERIFIED |
| **jsDelivr + supabase-js** | Loads the Supabase client, version-pinned with an integrity hash | Open-source library; licence ASSUMED permissive, not fetched. | UNVERIFIED |
| **Google Fonts** | Saira Semi Condensed, IBM Plex Sans, IBM Plex Mono | Font licences ASSUMED open; not fetched. Visitors' browsers contact Google; a privacy-policy point, not a data-rights one. | UNVERIFIED |
| **X and Reddit APIs** | Posting only; paused (D-032) | No data is read from either. Terms not fetched. | UNVERIFIED |
| **Metricool** | Social scheduling export (`social/metricool.csv`) | Outbound only. Terms not fetched. | UNVERIFIED |

---

## Summary table

| # | Source | What it supplies | Status | Risk to paid launch |
|---|---|---|---|---|
| 1 | The Odds API | Sportsbook prices | PERMITTED BY TERMS (conditional) | Medium |
| 2 | UFCStats | All fight and fighter statistics | UNVERIFIED (no licence; terms not found) | **High** |
| 3 | UFC.com | Fighting style, birthplace | NO LICENCE – TERMS RESTRICT | **High** (small footprint) |
| 4 | Polymarket | Prediction-market prices (opt-in chart) | NO LICENCE – TERMS RESTRICT | Medium |
| 5 | BestFightOdds | Pre-2025 historical odds | NO LICENCE – TERMS SILENT | Medium |
| 6 | Wikidata | Fighter country | PERMITTED BY TERMS (CC0) | Low |
| 7 | Wikipedia | Internal result cross-check | PERMITTED BY TERMS (CC BY-SA 4.0) | Low |
| 8 | Flagcdn / Flagpedia | Flag images | PERMITTED BY TERMS | Low |
| 9 | ESPN | Nothing — declined | Not a source | Low |
| 10 | Historical purchase / Kaggle | Nothing held | Not a source | Low |
| 11 | Sportsbook names | Brand names as text, no logos | UNVERIFIED | Low to Medium |
| 12 | Fighter photos | None used | Not a source | Low |
| — | GitHub Pages (hosting) | Hosting | Read; appears to restrict commercial sites | **High** |

---

## Uncertainties requiring written permission or legal review

1. **Facts versus the way they were obtained.** A fight result or a strike count is a fact. How copyright treats facts, how it treats a compiled collection of them, how a website's terms of use bind a visitor who never clicked "agree", and how the separate database rights in the EU and UK apply are four different questions with different answers in different places. This register does not answer any of them. **For counsel.**
2. **Solving the UFCStats proof-of-work gate.** Whether computing the answer to an anti-bot challenge is ordinary use of the site or getting round an access control is a legal question, and the answer may differ by country. **For counsel, before charging.**
3. **Whether UFC.com's terms reach ufcstats.com** as an "associated site". **For counsel; or settle it by asking the UFC in writing.**
4. **Automated access to UFC.com** against a term that prohibits it in plain words. Stopping the script removes the ongoing question; what to do with values already stored is **for counsel.**
5. **The Odds API "primary product" test** against the approved Pro line (historical per-book odds, older movement history, price alerts). **Written confirmation from The Odds API.**
6. **Free plan and commercial use.** The Odds API terms do not separate plans. **Ask in the same email.**
7. **Polymarket:** whether reading its public data endpoints is "scraping" an Interface, and whether CFL is a "market data distributor". **Written permission, or remove.**
8. **BestFightOdds historical prices:** silent terms. **Written permission, or keep off paid surfaces.**
9. **Sportsbook names, the "UFC" name, fighter names and likeness** in a paid product and in marketing. **For counsel, alongside the Terms of Service (T-048).**
10. **GitHub Pages** as host for a subscription site. **Read GitHub's terms in full or move hosting.**
11. **Where members are.** A paid launch that accepts EU or UK members brings database rights and stricter privacy rules into play. **For counsel.**
12. **Not reviewed here:** the `cage-metrics-odds-scrapper` repository (not available to this review), so the Polymarket and BestFightOdds collection methods are taken from this repo's notes.

Pages that could not be fetched or located: the ufcstats.com footer or any terms page (home page served only the browser check); `https://www.ufc.com/robots.txt` (HTTP 403); any Polymarket API-specific terms (none found on the documentation home page); Kalshi, Sportradar, Stats Perform and OpticOdds terms and prices (not fetched); all service terms in Part 2 except the GitHub Pages limits page.

---

## What CFL can do today to lower the risk without spending money

1. **Email The Odds API.** Describe the site, the planned price, and exactly what Pro members would see (per-book history, older movement, alerts). Ask whether that is within the terms on the free plan and on a paid plan. File the reply in the repo.
2. **Write down a no-raw-data rule and test it.** No export, download, CSV, API or bulk table of third-party prices or statistics on any surface, free or paid. A test in the style of `tests/publish-gate.test.js` can keep it shut.
3. **Sell CFL's own work, not the inputs.** The capture schedule, provenance, vig-free consensus, movement over a matched set of books, refusals and alerts are CFL's. Keep the Pro boundary on those derived figures; reconsider making "historical per-book odds" itself the paid item until item 1 is answered.
4. **Keep statistics on the free side.** `about.html` already says the third-party data is an input, not the product. Do not place raw UFCStats-derived tables behind the paywall while that source is unlicensed. This lowers exposure; it does not remove it.
5. **Pause the UFC.com script.** Disable the `fighting-style.yml` schedule. New fighters can fall back to CFL's own grappler / striker / hybrid classifier or a manual entry. Country already has Wikidata.
6. **Add a "Data sources" block** to the footer or `about.html`: UFCStats, The Odds API (not required, "always appreciated"), Wikidata, Flagpedia, and Polymarket where shown. Attribution is not permission, but it is honest and it is what two of these providers ask for.
7. **Correct the scraper's User-Agent.** It says "Personal UFC stats project". Once money is taken that description is no longer accurate. Use a plain name and a contact address.
8. **Ask for permission in writing** where terms are silent or restrictive: UFC (statistics), BestFightOdds (historical prices), Polymarket (price display). A "no" is also useful: it settles the question.
9. **Keep Polymarket and pre-2025 BestFightOdds prices off paid surfaces** until answered. Fix the `parlay.html` sentence that says Polymarket is shopped.
10. **Self-host the flag files** (public domain per Flagpedia) so no third-party CDN sits in the paid product.
11. **Decide hosting before checkout.** Add the GitHub Pages restriction to the checkout blockers so it is settled on purpose rather than discovered later.
12. **Get price quotes, which cost nothing:** Sportradar and SportsDataIO for licensed UFC statistics, so the owner knows what "clean" would cost before choosing to carry the risk.
13. **Take this register to the lawyer** who reviews the Terms of Service (T-048), and re-fetch every quoted term on the day before launch. Terms change; two of the pages above were updated in August 2026.

---

*Engineering inventory only. Not legal advice. Compiled from the repository as it stood on 2026-12-14 and from provider pages fetched that day.*
