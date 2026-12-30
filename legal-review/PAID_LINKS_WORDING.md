# Wording for the day a paid link goes live (T-118)

**Draft. Not live.** Goes in the same pull request that turns a link on in
`paid-links.js`. The CFL Owner approves it first, and a lawyer should read it.
Swap `[sportsbook]` for the ones that are on, and update each page's date.

| Where | Replace | With |
|---|---|---|
| `disclaimer.html`, section 5 | both paragraphs | "Some sportsbook links pay us. If you sign up through a link marked **Paid link**, [sportsbook] pays us a fee. It costs you nothing and does not change your odds. Links without that label pay us nothing. Being paid never changes which price we show first. The best price is always the highest one we found. A paid link is not advice to bet." |
| `disclaimer.html`, section 6 | "follow an affiliate link" | "follow a paid link" |
| `privacy.html`, short summary | "carries no affiliate links" | "marks every link that pays us" |
| `privacy.html`, section 4 | "The site carries no affiliate links, so no sportsbook sets a cookie through us." | "If you tap a link marked Paid link, the sportsbook can set its own cookie to see that you came from us. Its privacy policy covers that." |
| `about.html`, Who runs this | "We take no money from sportsbooks, so no sportsbook gets a better spot here." | "Some sportsbooks pay us when you sign up through a link marked Paid link. None of them can pay for a better spot." |
| `market-movement.js`, `describeBestPrice` note | "CFL takes no payment from any sportsbook, and no sportsbook can buy this position." | "no sportsbook can buy this position." |

Still true, leave alone: "No sportsbook pays to rank higher" (`market.html`,
`fight.html`) and "No sportsbook can pay to move up" (`how-it-works.html`).

Rule for the label: the [FTC](https://www.ftc.gov/business-guidance/resources/ftcs-endorsement-guides-what-people-are-asking)
accepts "paid link" right beside the link and says "affiliate link" alone is not clear.
