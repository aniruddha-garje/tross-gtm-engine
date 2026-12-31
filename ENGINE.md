# The engine's data contract

Everything company-specific lives in data. The code in `site/assets` and `pipeline/collectors` never names a company. A new engine is four things:

| File | What it holds |
| --- | --- |
| `site/data/research.js` (plus any other `site/data/*.js`) | **Facts**, as `window.GTM`. Every fact carries a source id. |
| `site/data/reasoning.js` | **Framing**, as `window.REASON`: page copy, why a name is on the list, email openers, the warm-account trail. |
| `site/data/theme.json` | Brand colour and type. `node tools/build.mjs` turns it into `theme.css` and `index.html`. |
| `pipeline/config.mjs` | What the daily run reads and how it turns headlines into signals. |

Data files load in this order: `research.js`, then every other `site/data/*.js` alphabetically, then `reasoning*.js`. Each file adds keys:

```js
window.GTM = Object.assign(window.GTM || {}, { accounts: [ ... ] });
```

so research can be written in pieces (`accounts.js`, `events.js`, `playbook.js`). One key per file; a key defined twice keeps the last one.

Worked examples: `examples/origin` (the full depth to aim for: 60 accounts, 116 sources) and `examples/demo` (small, every feature, India map, INR). Read the demo for shape, Origin for the quality bar.

Conventions used below: `str` text, `num` number, `[a, b]` a fixed tuple, `id` a short lowercase key, `src` a list of source ids. Text fields accept `**bold**` where noted. Copy fields in `REASON.pages` accept `{tokens}` and may also be functions `ctx => string`.

---

## research.js: `window.GTM`

### meta (required)

```js
meta: {
  org: "Acme Robotics", orgShort: "Acme", slug: "acme",      // slug: lowercase, digits, dashes
  orgUrl: "https://acme.com/", product: "A1",                  // optional
  title: "GTM Engine, prepared for Acme", description: "One sentence for link previews.",
  preparedBy: "Your name", preparedFor: "Acme's founders",
  unit: ["contractor", "contractors"],                         // what an account is called
  currency: "USD",                                             // USD, INR, EUR, GBP... drives every money format
  footer: "Prepared by {preparedBy} for {preparedFor}. ...",   // optional
  feed: "https://<owner>.github.io/<repo>/data/live.json",     // set by tools/publish.mjs
  siteUrl: "https://<owner>.github.io/<repo>/",                 // set by tools/publish.mjs
  indexable: false                                             // search engines stay out unless true
}
```

With `currency: "INR"`, compact money reads ₹4.6L and ₹12 Cr, numbers group the Indian way, and account `rev` is in crore. Every other currency reads `rev` in millions.

### sources (required)

`sources: { s1: ["Publisher: title of the page", "https://..."], ... }`. Ids are short (`s1`, `e4`). The publisher before the colon is what shows on the small source chips, so start every title with it. `sourceGroups: [{ n: "Company", ids: ["s1", "s2"] }, ...]` orders the Library's source list.

### geo: the market map (optional, recommended)

The one number per region that decides where the product wins: a wage, a price, a volume, a density.

```js
geo: {
  type: "us" | "india" | "list",       // us and india draw a tile map; list draws ranked bars only
  metric: "Drywall taper median hourly wage", short: "Median hourly wage",
  regionLabel: "State", sampleLabel: "BLS sample", sourceShort: "BLS",
  unit: " an hour", fmt: "usd2",        // fmt: usd2, usd, money, pct, inr, or plain (prefix/suffix)
  year: 2025, national: 32.82, natShort: "US", xMax: 60,
  items: [["IL", "Illinois", 54.41], ["HI", "Hawaii", 45.91, true], ...],   // [code, name, value, smallSample?]
  extra: [{ l: "NYC federal job", v: 84.38 }],          // special cases shown above the city bars
  loaded: { label: "Loaded at 35%", factor: 1.35 },     // an extra column in the table view
  src: ["s22"]
}
```

US codes are postal (`NY`), India codes are `MH, KA, DL, TN, TG, GJ, HR, UP, WB, KL, ...`. For `list`, name the regions in `GTM.regions: { NA: "North America", ... }`.

### roi: the company's own value model (optional)

```js
roi: {
  defaults: { ...inputs, preset: "il" },
  presets: [{ id: "il", label: "Illinois median taper", tag: "$54.41", values: { wage: 54.41, burden: 35 }, src: "s22" }],
  presetKeys: ["wage", "burden"],          // editing these switches the preset to Custom
  inputs: [{ legend: "Labor market", preset: true, fields: [{ k: "wage", l: "Hourly wage ($)", step: "0.01", hint: "..." }] }],
  sliders: [["price", "Robot rental, a month", 4000, 24000, 500, v => "$" + v]],   // shown under the map
  notes: [["Assumption, said plainly.", "s5"]],
  compute(v, F, roi) { ... return result; },          // F: usd, usd2, num, money, revFmt, pct, geo
  region(v, value) { return Object.assign({}, v, { wage: value }); }   // inputs for one region
}
```

`compute` must return:

| key | used for |
| --- | --- |
| `headline` | the big number, e.g. "Saves $40,819" |
| `sub` | the line under it |
| `good` | true when the product wins on cost |
| `verdict: { title, text }` | the ROI verdict box |
| `short: { title, text }` | the map side panel verdict |
| `rows: [[label, value, sub?]]` | the ROI breakdown |
| `regionRows: [[label, value]]` | the map side panel for the clicked region |
| `threshold`, `thresholdLabel` | the region value where the product breaks even (Infinity if never); colours the map |
| `summary` | text for Copy summary |

No ROI is fine: the map then colours regions against the national figure.

### icp: who buys (required)

```js
icp: {
  statement: "One paragraph ICP.",
  firmo: [["Filter", "What qualifies"]],
  chain: [{ n: "General contractor", p: "Influences.", src: [] }, { n: "Wall and ceiling sub", p: "Signs.", buyer: true, tag: "Our buyer" }],
  tiers: [{
    id: "t1", name: "Tier 1, Northeast beachhead", short: "Tier 1", def: "Definition.", play: "p1",
    outbound: true,                       // worked on the Prospects page; 3 or 4 outbound tiers read best
    sendable: true,                       // a side lane that can still be selected for outreach
    excluded: true,                       // out of scope; removed in the funnel
    lead: ["fed", "lag", "near", "wage"], // reason keys that lead this tier's chips
    plain: { label: "Tier 1", tag: "Northeast beachhead", why: "One line.", action: "Invite to a site walk", tab: "Short tab hint." }
  }],
  questions: [["Outside the launch market?", "Excluded", "excl", "out"], ["In the NYC metro?", "Tier 1", "t1", "tier"]],
  disq: ["Who we say no to"],
  committee: [{ r: "VP operations", titles: "VP Operations, ...", care: "", fear: "", win: "", tag: "Champion" }]
}
```

The composer writes to the committee member tagged `Champion`.

### scoring: how an account earns 100 points (required)

```js
scoring: {
  factors: [
    { k: "size", n: "Size", short: "Size", max: 15, q: "How much work do they have?", rows: [["$1B+ revenue", 15]],   // rows optional
      rule: { type: "bands", field: "rev", bands: [[1000, 15], [300, 13]], below: 5, else: 5, note: "{rev} revenue", elseNote: "Revenue not published" } },
    { k: "labor", n: "Labor cost", max: 15,
      rule: { type: "geo", bands: [[45, 14], [37, 12]], below: 4, else: 6, bandFmt: "usd", bandLabel: "{v}+ an hour", belowLabel: "Under $24 an hour", elseLabel: "No state estimate",
              note: "{region} median wage {value}", override: [{ when: { zone: "nyc" }, pts: 15, label: "NYC metro", note: "..." }] } },
    { k: "prox", n: "Distance", max: 10, rule: { type: "map", field: "zone", map: { nyc: 10, corridor: 7 }, signals: { national: 5 }, else: 3, notes: { nyc: "..." } } },
    { k: "fit", n: "Fit", max: 10, rule: { type: "flag", field: "inHouse", yes: 10, no: 4 } },
    { k: "sig", n: "Signals", max: 50, rule: { type: "signals" } }      // sum of signal weights, capped at max; negatives subtract
  ],
  presets: [{ k: "balanced", n: "Balanced", d: "Every factor counts as listed.", w: { size: 1, labor: 1, prox: 1, fit: 1, sig: 1 } }]
}
```

Maxes should add to 100. Rule types: `bands` (numeric field, highest band first), `geo` (the account's region value from `geo`), `map` (field value to points, then signals, then else), `flag` (truthy field), `signals`. `override: [{ when, pts, note, label }]` wins first. `when` matches account fields (`{ zone: "nyc" }`, `{ tier: ["t1", "t2"] }`), `{ signal: "dc" }`, `{ geo: true }` (has a region value) or `{ geoAbove: true }` (above national). Note tokens: `{value} {region} {seg} {rev} {metric} {org}` and any account field.

### signals (required)

`signals: [{ k: "robot", n: "Ran a finishing robot", w: 15, why: "Why it matters.", where: "Where we look", freq: "Weekly", play: "p3", src: [] }]`. A negative `w` pushes an account down (a rival vendor's customer). Keys are what accounts tick and what the daily run detects: keep them identical to the kinds in `pipeline/config.mjs` `accountKinds`.

### accounts (required, aim for 40 or more)

```js
{ id: "pcg", n: "Performance Contracting Group", c: "Lenexa", st: "KS", seg: "wc", rev: 2882.1,
  list: "wc50", rk: 1, tier: "nurture", zone: "corridor",      // zone, or any field your rules read
  sig: ["robot", "dc"], ev: [["robot", "What happened, in one line", "s29"], [null, "A note", "s28"]],
  ang: "Optional one-line angle that overrides the tier sentence", vars: { custom_merge: "..." } }
```

Every account needs at least one sourced `ev` line. `lists: { wc50: { n: "W&C 2026 Top 50", short: "Top 50", src: "s27", reason: "W&C Top 50 #{rk}, {rev} working revenue", evidence: "...", showRank: true } }` names the rankings accounts come from. `segs: { wc: "Wall and ceiling" }` names segments. `tierAngles: { t1: "One line per tier" }`. `statuses` lists the CRM stages.

### The rest of the facts

| key | shape | page |
| --- | --- | --- |
| `notes` | `[{ h, t, src }]` the findings the engine is built on | Library |
| `plan30` | `[{ w: "Week 1", d: "9 to 13 Nov", items: [] }]` | What next |
| `marketFacts` | `[{ v: "42%", t: "of ...", src }]` first four big, rest small | Market |
| `competitors` | `[{ n, hq, how, tasks, reach, gtm, status, src }]` | Warm |
| `failures` | `[{ h, t, src }]` lessons the last wave taught buyers | Warm |
| `influencers` | `{ label, short, items: [{ n, c, hist, why, ang, src }] }` | Warm |
| `plays` | `[{ id: "p1", n: "P1 Site walk", who, trig, owner, relative?, steps: [{ d: 1, ch: "Email", s: "Subject", b: ["Hi {first_name},", "..."] }], confirm: [] }]` | Library, composer |
| `sequenceRules` | `[str]` | Library |
| `objections` | `[{ q, a, proof, conf: true, src }]` (conf: needs the company's own data) | Library |
| `pilot` | `[[term, proposal]]` the offer | Library |
| `proofAssets` | `[[asset, what it is]]` | Library |
| `costs` | `{ home: "us", travel: { us: 2200, intl: 3500 }, build, services, freightUS, freightIntl, drayage, collateral, lightBuild, lightServices }` | Events |
| `costLabels`, `costInputs`, `costNote` | rename cost lines, choose editable inputs `[["travel.us", "Travel per person, US ($)"]]` | Events |
| `modes` | `{ exhibit_full: "Robot booth", exhibit_light, walk, speak, paper, apply, monitor, skip }` | Events |
| `events` | `[{ id, n, short?, label?, start: "2027-04-12", end, city, reg: "us", fit: 1..5, mode, people, travel, pass, booth, top?, cond?, lens, aud, why, cost, dl: [["2026-12-01", "Book the booth"]], src }]` | Events |
| `awards` | `[{ id, n, deadline, deadlineNote?, mode, fit, why, src }]` | Events |
| `later` | `[[event, when and why, src]]` | Events |
| `eventScore` | `{ cpq: [750, 2000], ratio: [10, 3], pilots: 1, qcs: 24, pipeline: 250000 }` in the engine's currency | Library |
| `routing`, `qc`, `crm`, `report` | lead routing rows, what a qualified conversation is, CRM fields, monthly report | Library |
| `utm` | `{ base, sources, mediums, contents, terms, campaignHint, defaults: { source, medium, campaign, content, term } }` | Library |
| `claims` | `[{ c, found, fix, src }]` public claims that need fixing | Library |
| `boilerplate`, `media`, `aeo`, `founders`, `postTemplate` | brand and PR | Library |
| `company` | `[[topic, what is public, ...src]]` | Library |
| `sweeps`, `sweepNote` | `[{ n, what, freq, auto, links: [[label, url]], example: [text, src], recipe }]` | Signals |

---

## reasoning.js: `window.REASON`

```js
brand: { word: "ACME", tag: "GTM Engine · Proposal" },
nav: [{ id: "market", slug: "markets", label: "Markets" }, { id: "warm", slug: "veterans", label: "Veterans", title: "Robot veterans" },
      { id: "next", slug: "next", label: "Any trade", cta: true }],
```

Page ids: `market, segments, warm, signals, events, prospects, library, next`. Leave a page out of `nav` to drop it. Pages with a `pages.<id>.q` question form the reading path: they are numbered and each links to the next.

**reasons**: why a name is on the list. Order matters: it is the order chips are added before the tier's `lead` sorts them.

```js
reasons: {
  lag:   { label: "Project lagging", icon: "!", about: "...", when: { live: "delay" } },                 // a live hit from the daily run
  robot: { label: "Tried robots", icon: "◆", when: { signal: ["robot", "layout"] }, detail: "Has run a jobsite robot" },
  wage:  { label: "High wage", icon: "$", when: { geoAbove: true }, detail: "{region} earns {value}, {pct}% above the median",
           override: [{ when: { zone: "nyc" }, detail: "NYC federal rate is $84.38" }] },
  near:  { label: "Near NYC team", icon: "◎", soft: true, when: { zone: ["nyc", "corridor"] }, zoneDetail: { nyc: "..." }, zoneLabel: { corridor: "NE corridor" } },
  scale: { label: "Top 50 volume", icon: "≡", when: { fallback: true } }      // only when nothing else (except soft reasons) fired; uses the list's reason
}
```

Detail tokens: `{region} {value} {pct} {national} {list} {rk} {rev} {n} {city}`. **why**: `{ t1: [{ when: { zone: "nyc" }, text: "..." }, { text: "fallback" }] }`, first match wins, else `GTM.tierAngles`. **openers**: `[{ when: { tier: "vet" }, skip: true }, { when: { live: "fed" }, text: "..." }, { when: { signal: "dc" }, text: "{company_s} data center work..." }, { when: { jobs: 5 }, text: "There are {jobs} large jobs in {where}, worth {value}." }]`, first match wins and is added as the email's second paragraph. Merge fields in plays and openers: `{first_name} {sender} {company} {company_s} {city} {state} {region} {wage} {value}` and any `account.vars`.

| key | what |
| --- | --- |
| `feedKinds` | label per signal kind in feeds: `{ delay: "Project lagging", mention: "Mention" }` |
| `liveTags` | tag on live evidence by kind: `{ fed: "Federal" }` (default "Live") |
| `marketNames`, `delayKinds` | how a region is named in market chips; which kinds count as delays |
| `researchLinks` | `[["Operations leaders", "https://www.linkedin.com/search/results/people/?keywords={q}%20operations"]]` with `{q}` the quoted name and `{city}` |
| `lenses`, `eventPaths`, `fitLadder` | event lanes `[{ id, n, about }]`, how events were found `[[step, text]]`, fit rules `[{ fit: 5, rule: "Bring the robot" }]` |
| `warm` | `{ paths: [[step, text]], vendors: [{ id, n, kind, state, read, src }], links: [{ v, n, acct?, infl?, role, src }], timeline: [{ y, t, src, self?, key? }], free: [vendorIds] }` |
| `sourceNames` | expand publisher abbreviations on chips: `{ "W&C": "Walls & Ceilings" }` |
| `addSignals` | signals the daily run detects, added to the library before negatives |
| `next` | the proposal page (see below) |

### pages: every line of copy

Every key is optional; the fallback is generic copy. Values are strings with tokens, or functions `ctx => value`.

- **home**: `title, sub, cta: [pageId, label], heroNote, status: [{ k: "counts:delays", fmt?: "money", l }], inputs: [{ href, n, s, v }], stages: [{ href, h, p, li: [] } | { ..., bars: true }], inLabel, coreLabel, outLabel, loopLabel, outCard: [title, sub], loop: [[title, text]], modelEye, modelTitle, modelLede, whysEye, whysTitle, whysLede, whys: [{ count: "reason:robot" | "counts:delays" | "tier:t1" | "signal:x", u, t, b, href, q?, s }], feedKinds: [], feedTitle, feedLede, pathTitle, pathLede`. Tokens: `{org} {accounts} {all} {plan} {events} {above} {geoCount} {national} {run} {counts.x}`; functions also get `live` and `roi`.
- **market**: `q, label, title, answer, kpis: [{ l, v, s, hot, geoUnit }], selected, legend: [5 labels], mapTitle, mapLede, mapHowto, sliderNote, sideLabel, noData, jobsLabel, liveJobs, rankTitle, rankLede, rankHowto, metroTitle, metroLede, metroNote, metroSrc, methodTitle, method: [[step, text]], bandTitle, factsTitle, roiTitle, roiLede, noThreshold, nextLabel, take`. Tokens: `{n} {rest} {total} {top.name} {top.value} {national} {threshold} {year} {org}`.
- **segments**: `q, label, title, answer, kpis, chainTitle, chainLede, funnelTitle, funnelLede, funnel: c => [[value, unit, text, widthPct]], funnelSrc, tiersTitle, tiersLede, treeTitle, treeHowto, disqLabel, scoreTitle, scoreLede, topTitle, topHowto, prioTitle, prioHowto, fineLabel, committeeTitle, committeeLede, nextLabel, take`. Tokens: `{accounts} {inScope} {outbound} {committee} {tiers}`; functions get `count(tierId)`.
- **warm**: `q, label, title, answer, kpis, howTitle, subsLabel, inflLabel, trailTitle, trailLede, timelineTitle, timelineLede, lessonsTitle, lessonsLede, compareLabel, tasksLabel, reachLabel, inflTableLabel, histLabel, liveKinds, liveTitle, liveLede, nextLabel, take`. Tokens: `{vendors} {subs} {influencers} {free}`.
- **signals**: `q, label, title, answer, kpis: [{ l, k: "counts:x", fmt?, s, hot }], tabs: [{ k, label, view?: "cards" | "projects", kinds, tag?, note?, projectKind?, limit? }], projectKinds, hotProjectKinds, noRegion, nearLabel, helpLabel, noTracked, feedTitle, feedLede, libTitle, libLede, countLabel, sourcesTitle, sourcesLede, sweepsTitle, sweepsLede, nextLabel, take`.
- **events**: `q, label, title, answer, kReviewed, kCommitted, kCond, condNote, kTop, kTopSub, howTitle, timelineTitle, timelineLede, ladderTitle, ladderLede, clocksTitle, cardsTitle, cardsLede, restTitle, awardsLabel, laterLabel, nextLabel, take`. Tokens: `{n} {period} {committed} {cond} {plannedN} {top} {topShort} {topCity} {topDays} {topShare}`.
- **prospects**: `q, label, title, answer, note, filters: [reasonKeys], marketReason, softJobs, softJobsTitle, softDelay, softDelay1, discTitle, discLede, discUnder, nextLabel, take`. Tokens: `{outbound}`.
- **library**: `title, answer, playsLede, objLede, offerTitle, offerLede, proofLede, pilotsLabel, pilotsField, claimsLede, mediaLede, postLede, companyLede, findingsTitle, liveToken, sourcesNote`.

### next: the proposal page

```js
next: { label, title, answer, kpis, pickTitle, pickLabel, pickLede, default: "itemId", legend: [5],
  seriesNote, jobsWord, topLabel,
  items: [{ id, n, status: "Live", occ?, code?, big?, bigNote?, rows: [["Buyer", "..."]], note, src }],
  knobsTitle, knobsLede, swapLabel, keepLabel, knobs: [["Target list", "The trade's own ranking", "swap" | "keep"]],
  knobsNote, knobsSrc, knobsNote2, planTitle, planLede,
  ask: { eyebrow, title, lede, ctas: [{ label, to: "prospects", ghost? }] } }
```

When the daily run has a regional series for an item (`live.geo.series[item.id]`), the item gets its own tile map.

---

## theme.json

```json
{ "why": "Where the colours and type came from.", "accent": "#fd583a",
  "accentInk": "#c8452b", "accent2": "#c44a31", "accent3": "#8e3a29", "onAccent": "#190905", "accentHover": "#ff6d52", "heroLine": "255,190,170",
  "fonts": { "sans": { "family": "Manrope", "weights": [300, 400, 500, 600, 700] }, "mono": { "family": "Kode Mono", "weights": [400, 500, 600] } } }
```

Only `accent` is required; the rest are derived (and contrast-checked) unless pinned. The site is dark-led (near-black hero and maps, light paper sections), so the accent must read on black: the build lifts a colour that is too dark and says so. Pick fonts from Google Fonts that echo the company's own site.

---

## pipeline/config.mjs

Exports `default { locale, news, accountKinds, delayKinds, claims, jobs, packs, custom, counts, places, marketOnly, maxSignals }`. Regexes are written as literals.

- `news.queries: [{ q, lens }]`: Google News searches (`when:60d` limits age). `lens` is free text; rules can be limited to lenses.
- `news.rules: [{ kind, all: [re], any: [re], not: [re], lens?, needs: "none" | "named" | "place" | "place_or_named", fallthrough? }]`: first match wins. `kind: "skip"` drops the headline (the company's own press). A rule whose anchor is missing drops the headline unless `fallthrough: true`.
- `news.exclude`, `excludeExempt`, `perAccount`, `skipTiers`, `shortName`, `ambiguous`, `context`, `aliases: { accountId: [names] }`, `influencerAliases`, `influencerQuery`, `fallbackKind`.
- `accountKinds`: kinds that become account signals when the account is named in the headline.
- `claims: { url, label, checks: [["label", /phrase/i]] }`: re-read the company's site daily.
- `jobs: { kind: "hiring", match: /role/i, min: 2, what: "data roles", boards: [{ acct, ats: "greenhouse" | "lever" | "ashby" | "smartrecruiters" | "workable", token }] }`.
- `packs.bls: { primary: "472082", series: { key: "472082" }, metros: true }` US wages (writes `live.geo`); `packs.permits: { cities: ["nyc", "chi", "sea", "aus", "tx"], include, exclude }`; `packs.usaspending: { keywords, match, discover, notWork, minAmount }`.
- `custom: [{ id, name, run: async ({ G, C, util, state, today }) => ({ rep, signals: [], projects: [] }) }]` for a source no pack covers. `util.report(id, name, kind, url, cadence)` makes the status record; `util.get`, `util.getJson`, `util.stripHtml`, `util.hash` are there too.
- `counts: { name: ({ signals, projects, accountSignals, discovered, jobs, G }) => number }` adds numbers the pages can quote as `counts:name`.
- `places: { "Navi Mumbai": "MH" }` adds place names for pinning headlines to regions.

Offline check against a saved run: `OFFLINE_NEWS=site/data/live.json node --import ./tools/offline-fetch.mjs pipeline/run.mjs`.

## live.json (written by the daily run)

`{ generatedAt, runDay, firstRun, counts: { sources, sourcesOk, signals, newSignals, projects, projectValue, delays, dataCenters, accountsWithLive, hiring, discovered, kinds, ... }, sources: [{ id, name, status, note, url }], geo?, signals: [{ id, kind, title, source, url, date, entities, st, firstSeen }], accountSignals: { accountId: [{ k, title, url, source, date }] }, projects, federal?, jobs?, events: { eventId: { ok, changedAt } }, claims, history }`.

---

## Copy rules

1. Every fact has a source. A company's own claim is labelled as its claim.
2. Placeholders the company must fill are written `[like this]` and listed in `confirm` on the play.
3. Outbound copy (plays, openers) uses no dashes or hyphens: no em dash, no en dash, no hyphenated words. `tools/validate.mjs` fails it.
4. No personal email addresses or phone numbers of prospects. Titles to search, not people.
5. Sentence case, plain verbs, numbers as digits. Say what something is, not how good it is.
6. The byline is an independent work sample, not affiliated with the company.
