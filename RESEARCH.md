# Research playbook

How to fill an engine for a company you have only been given the name of. Work top to bottom: each step feeds the next. Save every page you rely on as a source (`sources: { id: ["Publisher: title", url] }`) the moment you use it, and never write a fact you cannot point to. When a number is only the company's own claim, say so in the text.

Depth to aim for (Origin is the reference): 40 to 60 accounts, 10 to 14 signals, 5 to 7 plays, 8 to 12 objections, 12 to 25 events, 60 to 120 sources. A smaller market can go lower, but every page must still say something specific.

## 1. The company (an hour of reading before anything else)

Read the company's own site end to end: home, product, pricing, customers or case studies, careers, blog, press, legal footer. Then search: `"<company>" funding`, `"<company>" customer`, `"<company>" launch`, `"<company>" founder interview`, `site:linkedin.com/company <company>`, job posts (Greenhouse, Lever, Ashby, Wellfound).

Write down: what the product does in one plain sentence; who it is for; how it is sold and priced (or that pricing is not public); named customers and pilots; funding, investors and stage; where the team is and where it sells; every number the company claims (speed, savings, users). Those claims go in `claims` with what is public and a fix if they disagree with each other.

Outputs: `company`, `claims`, `boilerplate` (draft, founders to confirm), the first row of `competitors` (the company itself), `meta`.

## 2. Who buys: learn the ICP from evidence, not from a guess

The ICP is the overlap of four kinds of evidence:

1. **Who already pays**: named customers, logos, case studies, pilots, testimonials. What do they have in common: industry, size, region, the job title quoted?
2. **Who the company is hiring to sell to**: sales and solutions job posts name segments, regions and titles ("sell to heads of collections at NBFCs").
3. **Who competitors sell to**: their case studies and customer pages.
4. **Where the pain is measurable**: the role that owns the cost the product removes. That role signs; its boss approves; someone can veto.

From that, write `icp.statement`, `firmo` (filters a researcher can apply), the buying `chain` (who touches the decision, and which one carries the cost: `buyer: true`), the `committee` (5 to 9 roles with what each cares about, fears, and how to win them; tag the Champion and the Veto), and `disq` (who to say no to early).

Then **tiers**: 3 or 4 outbound tiers, each a different reason to call and a different first move (site visit, ROI model, tender response, peer story), plus side lanes (adjacent segment, nurture, excluded). Write `questions`: the routing questions in order, so a reader can place any account in a tier. Every tier needs `plain.why` and `plain.action`.

## 3. Where the product pays for itself: the market map

Find the one number per region that decides whether the product wins on cost or must win on something else. Usually it is what the product replaces (an hour of skilled labour, an agent's monthly cost, a unit price, a fee) or how much of the problem exists there (volume, density, count of buyers).

- US labour: BLS OEWS by occupation (SOC code) and state. Use `packs.bls` so the daily run keeps it current.
- India: PLFS and state labour statistics, RBI state-wise data, state GSDP, industry body reports by state.
- Elsewhere or global: use `type: "list"` with regions or countries.

Then the **value model** (`roi.compute`): the smallest honest model of the buyer's monthly economics with and without the product. Unknowns (the company's price, its speed multiple) are inputs labelled as placeholders, with a note saying where the default came from. The model returns a `threshold`: the regional value above which the product is cheaper. If there is no credible regional number, skip `geo`, keep `roi`, and say why on the page.

Scoring then follows: size (how much of the problem they have), the regional value, reach or fit, and signals (half the points). Maxes add to 100.

## 4. The accounts

Build the list from public rankings first, then trade press: industry top-N lists, association member directories, government registries, funding databases' public pages, "largest X in Y" articles, conference exhibitor lists, the competitors' named customers. For each account: name, city, region code, segment, size (`rev`: revenue in millions, or crore for INR), the list and rank it came from, the tier, and at least one sourced evidence line (`ev`) that a reader can click.

Then tick signals only from evidence: a case study, a job post, a press release, a filing. If you cannot point to it, leave it unticked; the daily run and the team can tick it later. Do not include named individuals' emails or phone numbers; titles to search are enough.

## 5. Who has already bought the category: the warm trail

Start from the vendors, not the buyers. List the competitors and adjacent tools, then read their customer pages, case studies, partner announcements, conference talks and investor posts for named customers. Each link is `{ v: vendorId, n: "Customer", acct?: accountId, role: "Pilot partner", src }`. Mark vendors whose customers may be free to switch (`free`). Add the timeline of moves that reset the field and the lessons the last wave taught buyers (`failures`). If the category is brand new and nobody has bought it, drop the warm page from `nav`.

## 6. Why call today: signals and the daily run

List 10 to 14 signals that mean "now": funding, a new leader in the buying role, hiring for the roles the product replaces or helps, expansion, a tender, a regulation deadline, a failing project, a competitor's customer coming up for renewal. Each gets points (`w`), where to look, how often, and the play it triggers. One or two negatives (runs a rival in house, locked into a competitor).

Then write `pipeline/config.mjs` so the daily run finds them: market searches (the category, the problem, competitors, regulation) and per-account searches, rules that turn headlines into the same signal keys, the company's claims to re-check, job boards for accounts with public ones (look for `boards.greenhouse.io/<token>`, `jobs.lever.co/<token>`, `jobs.ashbyhq.com/<token>` on their careers pages), and packs where they fit.

## 7. Plays, objections and the offer

5 to 7 plays: who, trigger, owner, and 3 to 6 touches over two to four weeks (email, LinkedIn note, call), each with a subject and short paragraphs. Open with the signal that put the account on the list (`openers`). Merge fields: `{first_name} {company} {company_s} {city} {state} {sender}`. Anything the company must supply goes in `[brackets]` and in the play's `confirm` list. No dashes or hyphens anywhere in outbound copy.

8 to 12 objections the buyer will raise, each with an answer and the proof to show; mark `conf: true` where the answer needs the company's own data. The `pilot` charter is the offer behind every play: scope, length, measures, price, exit. `proofAssets` lists what to build first.

## 8. Where to meet them: events

Search the next 12 months: the buyer's own associations first, then the shows of the people who influence them, then category and regional shows. For each: dates, city, venue, audience, the cheapest way to be there (walk, speak, paper, light booth, full booth) with the published price, deadlines (speaker calls, early bird, booth booking), and a fit score from 1 to 5 by how many buyers attend. Mark the one event worth the most (`top`). Use `lens` to say why each one is on the list. Add awards with deadlines and `later` for the year after. Costs in the engine's currency.

## 9. Measurement, brand and the 30 days

Lead `routing` (who answers what, how fast), what a qualified conversation is (`qc`), CRM fields, UTM convention, the monthly report, event score thresholds (`eventScore`, in the engine's currency). The `media` map (outlets the buyers read), answer pages (`aeo`), founder post outlines by lane, a company post template. `notes`: the 4 to 6 findings the engine is built on. `plan30`: four weeks of concrete actions. `marketFacts`: 4 to 7 numbers that explain why now.

## 10. Brand

Read the company's site CSS (the computed `--color` variables, buttons, headings) and logo. Take the accent colour from the brand, and pick Google Fonts close to its type (one sans, one mono for labels). Write `theme.json` with a `why` that says where the choices came from.

## Before publishing

- `node tools/validate.mjs` is clean, and the warnings have been read.
- `node tools/qa.mjs` shows 0 problems, and you have looked at the home, market, segments and prospects screenshots at both widths.
- Every number on the market page and every account has a source a reader can open.
- Nothing says Origin, drywall or anything else from an example.
