/* Tross engine: the facts. Parts beside it add their own keys: accounts.js, events.js, geo.js, playbook.js.
   Every number points at a source in `sources`. Tross's own claims are labelled as claims. */
window.GTM = Object.assign(window.GTM || {}, {
  meta: {
    org: "Tross",
    orgShort: "Tross",
    slug: "tross",
    feed: "https://aniruddha-garje.github.io/tross-gtm-engine/data/live.json",
    siteUrl: "https://aniruddha-garje.github.io/tross-gtm-engine/",
    orgUrl: "https://ontross.com/",
    title: "GTM Engine, prepared for Tross",
    description: "A daily go-to-market engine for Tross. Shows who to call, why, and where to meet them. Independent work sample, not affiliated with Tross.",
    preparedBy: "Aniruddha Garje",
    preparedFor: "Tross's founders",
    unit: ["company", "companies"],
    currency: "USD",
    asOf: "2026-12-31",
    status: "For review",
    indexable: false,
    footer: "Independent work sample by Aniruddha Garje, built from public sources. Not affiliated with or endorsed by Tross."
  },

  /* The systems on ontross.com/integrations on 31 Dec 2026, plus ModMed, which only the FAQ lists.
     sysKey makes two spellings of one system match: "Athena Prod" and "athenahealth", "Health Net Provider" and "Health Net". */
  trossSystems: ["athenahealth", "Availity", "CoverMyMeds", "Dentrix Ascend", "DHCS", "DSN Atlas", "eClinicalWorks", "Elation", "EyeMed", "EZDerm", "Glace", "Health Net", "MEDENT", "MedPoint Management", "ModMed", "Netsmart", "PEAR portal", "Preferred IPA", "TherapyNotes", "UnitedHealthcare", "Zedmed"],
  /* Operations listed for each system that day. The daily run re-reads them. */
  trossOps: { athenahealth: 56, Availity: 12, CoverMyMeds: 11, "Dentrix Ascend": 30, DHCS: 2, "DSN Atlas": 18, eClinicalWorks: 62, Elation: 35, EyeMed: 4, EZDerm: 38, Glace: 7, "Health Net": 22, MEDENT: 2, "MedPoint Management": 19, Netsmart: 7, "PEAR portal": 1, "Preferred IPA": 1, TherapyNotes: 5, UnitedHealthcare: 5, Zedmed: 9 },
  sysKey(name) {
    const k = String(name).toLowerCase().replace(/\(.*?\)/g, "").replace(/[^a-z0-9]/g, "");
    return { athena: "athenahealth", athenaprod: "athenahealth", athenaone: "athenahealth", healthnetprovider: "healthnet", pear: "pearportal", unitedhealthcaremember: "unitedhealthcare" }[k] || k;
  },

  sources: {
    /* Tross */
    tross: ["Tross homepage", "https://ontross.com/"],
    integ: ["Tross: integrations", "https://ontross.com/integrations"],
    faq: ["Tross: FAQs", "https://ontross.com/faqs"],
    trust: ["Tross: Trust Center", "https://trust.ontross.com"],
    checker: ["Tross: EHR and payer API checker", "https://ontross.com/api-checker"],
    mcp: ["Tross blog: Launching Tross MCP", "https://ontross.com/blog/launching-tross-mcp"],
    mcpgit: ["GitHub: Tross MCP", "https://github.com/getayden/tross-mcp"],
    sep: ["Tross blog: September 2026 product update", "https://ontross.com/blog/september-2026-product-update-elation-zedmed"],
    oct: ["Tross blog: October 2026 product update", "https://ontross.com/blog/october-2026-product-update-dentrix-prior-auth"],
    hlth26: ["Tross blog: Tross at HLTH 2026", "https://ontross.com/blog/tross-at-hlth-2026"],
    gaps: ["Tross blog: Examining EHRs at HLTH 2026", "https://ontross.com/blog/ehr-api-gaps-hlth-2026"],
    altrina: ["Tross blog: What the Abridge and Altrina deal means", "https://ontross.com/blog/ehr-automation-abridge-altrina"],
    redoxalt: ["Tross blog: Redox alternatives", "https://ontross.com/blog/5-best-redox-alternatives-to-integrate-with-ehrs-in-2026"],
    ecwpost: ["Tross blog: eClinicalWorks write access", "https://ontross.com/blog/5-best-tools-for-eclinicalworks-write-access"],
    availpost: ["Tross blog: Availity API integration", "https://ontross.com/blog/availity-api-integration-eligibility-claims-prior-authorizations"],
    bhehr: ["Tross blog: behavioral health EHRs", "https://ontross.com/blog/behavioral-health-ehrs"],
    preseed: ["Indian Startup News: Tross raises pre-seed led by All In Capital", "https://indianstartupnews.com/funding/healthcare-ai-infrastructure-startup-tross-raises-pre-seed-funding-led-by-all-in-capital-12405616"],
    /* Market */
    bls: ["BLS: Occupational Employment and Wage Statistics, software developers (15-1252)", "https://www.bls.gov/oes/current/oes151252.htm"],
    aetna: ["Aetna: electronic transaction savings calculator (2024 CAQH Index costs)", "https://www.aetna.com/health-care-professionals/claims-payment-reimbursement/provider-electronic-savings-calculator.html"],
    caqh: ["CAQH: 2025 CAQH Index, executive report", "https://index.caqh.org/hubfs/Index/CAQH_IndexReport_2025_Executive%20Report_v6.pdf"],
    cms: ["Federal Register: CMS Interoperability and Prior Authorization final rule (CMS-0057-F)", "https://www.federalregister.gov/documents/2024/02/08/2024-00895/medicare-and-medicaid-programs-patient-protection-and-affordable-care-act-advancing-interoperability"],
    fierce: ["Fierce Healthcare: 2026 fundraising tracker", "https://www.fiercehealthcare.com/health-tech/fierce-healthcare-fundraising-tracker-26"],
    yc: ["yc-oss: Y Combinator healthcare companies", "https://yc-oss.github.io/api/industries/healthcare.json"],
    /* Vendors in the field */
    asteroid_home: ["Asteroid homepage", "https://asteroid.ai/"],
    asteroid_int: ["Launch Archive: Asteroid Integrate", "https://launcharchive.ai/launches/asteroid-integrate--x_2082133992426340475"],
    cloudcruise_home: ["CloudCruise homepage", "https://cloudcruise.com/"],
    cloudcruise_trapeze: ["CloudCruise: Trapeze case study", "https://cloudcruise.com/case-studies/trapeze"],
    stedi_customers: ["Stedi: customers", "https://www.stedi.com/customers"],
    lqpay: ["GlobeNewswire: LQpay launches Agentic AI API", "https://www.globenewswire.com/news-release/2026/01/06/3213376/0/en/lqpay-launches-agentic-ai-api-delivering-human-like-access-across-125-emr-pm-systems-through-a-single-rest-api.html"],
    anchor: ["Anchor Browser homepage", "https://anchorbrowser.io/"],
    browserbase: ["Browserbase homepage", "https://www.browserbase.com/"],
    redox: ["Redox homepage", "https://www.redoxengine.com/"],
    healthgorilla: ["Health Gorilla homepage", "https://www.healthgorilla.com/"],
    particle: ["Particle Health homepage", "https://www.particlehealth.com/"],
    zus: ["Zus Health homepage", "https://www.zushealth.com/"],
    oneup: ["1upHealth homepage", "https://1up.health/"],
    metriport: ["Metriport: customers", "https://www.metriport.com/customers"]
  },
  sourceGroups: [
    { n: "Tross", ids: ["tross", "integ", "faq", "trust", "checker", "mcp", "mcpgit", "sep", "oct", "hlth26", "gaps", "altrina", "redoxalt", "ecwpost", "availpost", "bhehr", "preseed"] },
    { n: "Market", ids: ["bls", "aetna", "caqh", "cms", "fierce", "yc"] },
    { n: "Vendors in the field", ids: ["asteroid_home", "asteroid_int", "cloudcruise_home", "cloudcruise_trapeze", "stedi_customers", "lqpay", "anchor", "browserbase", "redox", "healthgorilla", "particle", "zus", "oneup", "metriport"] }
  ],

  /* ---------- build versus buy, one connection over 12 months ---------- */
  roi: {
    defaults: { preset: "us", wage: 65.38, loading: 1.4, months: 3, upkeep: 20, price: 5000, deal: 5000, week: 0.25 },
    presets: [
      { id: "us", label: "US median developer", tag: "$65.38", values: { wage: 65.38, months: 3 }, src: "bls" },
      { id: "ca", label: "California developer", tag: "$83.85", values: { wage: 83.85, months: 3 }, src: "bls" },
      { id: "claim", label: "Tross's claim of 6 months", tag: "6 months", values: { wage: 65.38, months: 6 }, src: "tross" },
      { id: "india", label: "Team in India [placeholder wage]", tag: "$20", values: { wage: 20, months: 3 } }
    ],
    presetKeys: ["wage", "months"],
    inputs: [
      { legend: "Build it yourself", preset: true, fields: [
        { k: "wage", l: "Developer wage ($ an hour)", step: "0.01", hint: "BLS median by state" },
        { k: "loading", l: "Loading factor", step: "0.05", hint: "Default. Taxes, benefits, tools" },
        { k: "months", l: "Engineer months to build", step: "0.5", hint: "Placeholder. Half of Tross's 6+ month claim" },
        { k: "upkeep", l: "Upkeep (% of an engineer)", step: "5", hint: "Placeholder. After launch, every month" }
      ] },
      { legend: "Buy it from Tross", fields: [
        { k: "price", l: "Tross price ($ a month, one system)", step: "250", hint: "Placeholder. Tross publishes no price" },
        { k: "week", l: "Months to go live", step: "0.25", hint: "Tross's claim: new systems within a week" }
      ] },
      { legend: "Waiting", fields: [
        { k: "deal", l: "Revenue waiting ($ a month)", step: "500", hint: "Placeholder. The customer who needs this system" }
      ] }
    ],
    sliders: [
      ["price", "Tross price, a month", 1000, 12000, 250, v => "$" + v],
      ["months", "Engineer months to build", 1, 9, 0.5, v => v + " months"],
      ["upkeep", "Upkeep, share of an engineer", 0, 50, 5, v => v + "%"]
    ],
    notes: [
      ["Wages are government medians for all software developers. An engineer who knows EHRs may cost more.", "bls"],
      ["Tross says it removes \"6+ month integration bottlenecks\". The model uses 3 months, so the case has to survive half the claim.", "tross"],
      ["Tross says existing systems are instant and new ones typically take a week. Both are its claims.", "faq"],
      ["Price, upkeep and waiting revenue are placeholders until the founders fill them in."],
      ["A team staffed in India changes the salary side. It does not change the delay side."]
    ],
    compute(v, F) {
      const effort = v.months + (12 - v.months) * v.upkeep / 100;             /* engineer months in the first year */
      const month = v.wage * 173.33 * v.loading;                              /* one loaded engineer month */
      const build = month * effort, buy = v.price * 12;
      const saved = Math.max(0, v.months - v.week), delay = saved * v.deal;
      const gap = build - buy, good = gap > 0;
      const threshold = buy / (173.33 * v.loading * effort);
      return {
        headline: (good ? "Saves " : "Costs ") + F.usd(Math.abs(gap)) + (good ? "" : " more"),
        sub: "in engineer cost, one system, first 12 months. Then add the " + F.usd(delay) + " that stops waiting.",
        good,
        verdict: good
          ? { title: "Lead with cost, then time", text: "At " + F.usd2(v.wage) + " an hour, building one connection costs more than buying it, before counting " + saved.toFixed(1) + " months of waiting revenue." }
          : { title: "Lead with time, not cost", text: "At " + F.usd2(v.wage) + " an hour, building is cheaper on salary alone. The case is the " + saved.toFixed(1) + " months of waiting, worth " + F.usd(delay) + " at these inputs." },
        short: good
          ? { title: "Buying wins on salary", text: "One built connection costs " + F.usd(build) + " in year one here." }
          : { title: "Sell speed here", text: "Building costs " + F.usd(build) + " in year one, less than buying at this price." },
        rows: [
          ["Build in house", F.usd(build), effort.toFixed(1) + " engineer months at " + F.usd(month)],
          ["Buy from Tross", F.usd(buy), "Placeholder price of " + F.usd(v.price) + " a month"],
          ["Difference", (good ? "" : "minus ") + F.usd(Math.abs(gap)), "Engineer cost only"],
          ["Revenue that stops waiting", F.usd(delay), saved.toFixed(1) + " months at " + F.usd(v.deal)]
        ],
        regionRows: [["Loaded engineer month", F.usd(month)], ["Build one connection", F.usd(build)], ["Buy one connection", F.usd(buy)], ["Difference", (good ? "" : "minus ") + F.usd(Math.abs(gap))]],
        threshold, thresholdLabel: "Buying wins above",
        summary: "One EHR or portal connection, first 12 months. Build: " + F.usd(build) + ". Buy: " + F.usd(buy) + " (placeholder price). Waiting revenue released: " + F.usd(delay) + " (placeholder)."
      };
    },
    region(v, value) { return Object.assign({}, v, { wage: value }); }
  },

  marketFacts: [
    { v: "$13.80", t: "What a provider spends on one claim status check done by hand. Electronic: $3.64.", src: ["aetna"] },
    { v: "$12.88", t: "What one manual prior authorization costs a provider. Electronic: $5.38.", src: ["aetna"] },
    { v: "40%", t: "Share of medical plan prior authorizations that are fully electronic. The rest is portals, phone and fax.", src: ["caqh"] },
    { v: "1 Jan 2027", t: "When Medicare Advantage and state Medicaid programs must offer a prior authorization API. Other plan types follow their own dates, and employer plans are not listed.", src: ["cms"] },
    { v: "63%", t: "Share of medical plans still building those APIs, by CAQH's count.", src: ["caqh"] }
  ],

  /* ---------- who buys ---------- */
  icp: {
    statement: "Healthtech and revenue cycle companies in the US whose product has to read from or write to provider EHRs or payer portals that offer no usable API, and whose next customer runs a system they have not connected. Tross says it gives them API access to those systems.",
    firmo: [
      ["Product", "Writes notes, appointments, documents, claims or authorizations into someone else's system"],
      ["Customers", "Independent and specialty practices, or the billing companies that serve them"],
      ["Systems", "At least one on Tross's live list, or a clear request for one"],
      ["Size", "Seed to Series B software companies, or billing firms with 50 to 5,000 staff"],
      ["Timing", "A public reason in the last 90 days: a hire, a gap, a raise or a launch"]
    ],
    chain: [
      { n: "Clinic or practice", p: "Picks the EHR and cannot change it for a vendor.", src: ["gaps"] },
      { n: "EHR or payer", p: "Sets what the official API allows.", src: ["gaps"] },
      { n: "Health AI or RCM company", p: "Loses the deal if it cannot connect. It signs.", buyer: true, tag: "Our buyer", src: ["faq"] },
      { n: "Its engineers", p: "Build and repair each connection today.", src: ["faq"] }
    ],
    tiers: [
      { id: "t1", name: "Tier 1, long tail writers", short: "Tier 1", def: "Health AI apps that write into or read from the EHRs of independent and specialty practices: voice, scribes, intake, engagement.", play: "p2", outbound: true, sendable: true,
        lead: ["call", "need", "urgent", "overlap", "trail"], plain: { label: "Tier 1", tag: "Long tail writers", why: "Every new clinic can bring a new EHR.", action: "Name the systems Tross already has live", tab: "Apps that write into small practice EHRs" } },
      { id: "t2", name: "Tier 2, portal workers", short: "Tier 2", def: "Billing companies and AI revenue cycle vendors that check eligibility, claim status and prior authorization in payer portals, including teams in India.", play: "p5", outbound: true, sendable: true,
        lead: ["call", "need", "urgent", "overlap", "trail"], plain: { label: "Tier 2", tag: "Portal workers", why: "Every claim check is a login someone does by hand.", action: "Offer a claim status pilot, priced per check", tab: "Teams that live in payer portals" } },
      { id: "t3", name: "Tier 3, fresh builders", short: "Tier 3", def: "Young companies, from YC batches since 2025, that touch provider systems and have few connections live.", play: "p4", outbound: true, sendable: true,
        lead: ["call", "need", "urgent", "fresh", "overlap"], plain: { label: "Tier 3", tag: "Fresh builders", why: "Small teams promise every EHR on day one.", action: "Send a founder note with the sandbox", tab: "New startups with a list of EHRs to build" } },
      { id: "side", name: "Side lane, provider groups", short: "Side lane", def: "Provider groups with their own automation teams that may want Tross on premises. This lane is an inference from Tross's California managed care portals.", play: "p5", sendable: true,
        lead: ["need", "overlap"], plain: { label: "Side lane", tag: "Provider groups", why: "They own the automation budget.", action: "Ask, do not pitch", tab: "An inference, not yet proven" } },
      { id: "excl", name: "Excluded for now", short: "Excluded", def: "Vendors that sell mainly to large health systems, EHR vendors, payers, and companies already building this at scale.", excluded: true, lead: ["locked"],
        plain: { label: "Excluded", tag: "Not now", why: "No buyer for this here today.", action: "Leave out of outreach", tab: "Removed, with the reason" } }
    ],
    questions: [
      ["Does it read from or write into provider or payer systems? If not", "Excluded", "excl", "out"],
      ["Does it work payer portals at volume?", "Tier 2", "t2", "tier"],
      ["Are its customers on many small practice EHRs?", "Tier 1", "t1", "tier"],
      ["Did it launch recently, with few connections live?", "Tier 3", "t3", "tier"],
      ["Is it a provider group with its own automation team?", "Side lane", "side", "side"]
    ],
    disq: ["Sells only to large Epic health systems. Tross lists no Epic connector.", "Sells an EHR. That is a system to connect to, not a buyer.", "Is a payer.", "Is a consumer app that never touches a provider's records.", "Has ten or more integration engineers already."],
    committee: [
      { r: "Integrations lead", titles: "Head of Integrations, Integrations Engineer, Interoperability Lead, Forward Deployed Engineer", care: "Clearing the queue of systems to connect", fear: "Owning someone else's breakage", win: "One hard system live in a week", tag: "Champion" },
      { r: "CTO or VP Engineering", titles: "CTO, VP Engineering, Head of Engineering", care: "Engineers on the product, not on logins", fear: "A new dependency in the critical path", win: "Build versus buy on one page", tag: "Signer" },
      { r: "CEO, at seed stage", titles: "CEO, Co Founder", care: "The deal waiting on one EHR", fear: "Telling a customer no", win: "The deal closes", tag: "Approver" },
      { r: "Head of implementation", titles: "Head of Implementation, VP Customer Success, Deployment Lead", care: "Go live dates", fear: "A promised system that is not ready", win: "The same week, every time", tag: "Influencer" },
      { r: "Security and compliance", titles: "Head of Security, CISO, Compliance Officer, Privacy Officer", care: "BAA, SOC 2, credentials, audit trail", fear: "Automated logins to patient records", win: "Clear answers before being asked", tag: "Veto" },
      { r: "COO, at billing companies", titles: "COO, VP Operations, VP Revenue Cycle", care: "Cost per claim worked", fear: "Risk to payer access", win: "Fewer hours in portals", tag: "Signer" },
      { r: "Automation lead, at billing companies", titles: "Head of Automation, RPA Lead, Director of Transformation", care: "Bots that keep running", fear: "Another tool to look after", win: "Portal changes fixed by someone else", tag: "Champion" }
    ]
  },

  segs: { voice: "Voice and front office", scribe: "Scribes and notes", intake: "Intake and referrals", engage: "Patient engagement", practice: "Practice automation", rcmai: "AI revenue cycle", auth: "Prior authorization", rcm: "Billing services", dental: "Dental", records: "Records and risk", group: "Provider groups", other: "Other" },
  lists: {},
  statuses: ["Not started", "Contacted", "Replied", "Call booked", "Sandbox open", "Pilot", "Won", "Not now"],
  tierAngles: {
    t1: "Writes into small practice EHRs. Lead with the systems Tross already has live.",
    t2: "Works in payer portals. Lead with a claim status pilot.",
    t3: "Small team, long list of EHRs. Lead with the sandbox.",
    side: "Provider group. Ask how portals are worked today.",
    excl: "Out of scope for now."
  },

  /* ---------- score out of 100 ---------- */
  scoring: {
    factors: [
      { k: "overlap", n: "Connector overlap", short: "Overlap", max: 15, q: "How many of its systems does Tross already have live?",
        rows: [["3 or more live", 15], ["2 live", 12], ["1 live", 8], ["Systems not public", 4], ["None live", 2]],
        rule: { type: "bands", field: "overlap", bands: [[3, 15], [2, 12], [1, 8]], below: 2, else: 4, note: "{value} of its named systems live in Tross", elseNote: "Its customers' systems are not public" } },
      { k: "surface", n: "Surface", short: "Surface", max: 15, q: "How scattered are its customers' systems?",
        rows: [["Independent and specialty practices", 15], ["Mixed", 9], ["Large health systems", 3]],
        rule: { type: "map", field: "surface", map: { frag: 15, mixed: 9, large: 3 }, else: 9, notes: { frag: "Sells to independent and specialty practices", mixed: "Sells to practices and larger groups", large: "Sells to large health systems" } } },
      { k: "workflow", n: "Workflow fit", short: "Workflow", max: 10, q: "Does it write, or only read?",
        rows: [["Writes, or works claims and authorizations", 10], ["Reads only", 4]],
        rule: { type: "flag", field: "writes", yes: 10, no: 4, note: "Writes to the EHR or works claims", elseNote: "Mostly reads" } },
      { k: "stage", n: "Stage and size", short: "Stage", max: 10, q: "Can it decide quickly?",
        rows: [["Seed to Series B, or a billing firm of 50 to 5,000", 10], ["Larger", 5], ["Before product", 3]],
        rule: { type: "map", field: "stage", map: { early: 10, rcm: 10, larger: 5, pre: 3 }, else: 5, notes: { early: "Seed to Series B", rcm: "Billing firm of the right size", larger: "Larger company, slower to sign", pre: "Before product" } } },
      { k: "sig", n: "Signals", short: "Signals", max: 50, q: "Is there a dated reason to call?", rule: { type: "signals" } }
    ],
    presets: [
      { k: "balanced", n: "Balanced", d: "Every factor counts as listed.", w: { overlap: 1, surface: 1, workflow: 1, stage: 1, sig: 1 } },
      { k: "timing", n: "Timing first", d: "Signals count double.", w: { overlap: 1, surface: 1, workflow: 1, stage: 1, sig: 2 } },
      { k: "fit", n: "Fit first", d: "Live connectors count triple.", w: { overlap: 3, surface: 1, workflow: 1, stage: 1, sig: 1 } }
    ]
  },

  signals: [
    { k: "hiring_integ", n: "Hiring for integrations", w: 16, why: "A post to build or own EHR or portal connections is a budget with a job description.", where: "Public job boards, Hacker News, LinkedIn and Indeed", freq: "Daily and weekly", play: "p1", src: ["yc"] },
    { k: "ehr_gap", n: "Publishes an EHR gap", w: 14, why: "Its own page says an EHR is coming soon or on request.", where: "Its integrations, docs and FAQ pages", freq: "Weekly", play: "p2", src: [] },
    { k: "new_customer", n: "New customer", w: 12, why: "A new logo often brings a system it has never connected.", where: "News and newsrooms", freq: "Daily", play: "p3", src: [] },
    { k: "rcm_volume", n: "Volume portal hiring", w: 12, why: "Five or more claim status, eligibility or prior authorization openings in 30 days.", where: "LinkedIn India job pages", freq: "Weekly", play: "p5", src: [] },
    { k: "funding", n: "New money", w: 10, why: "The build plan for the next year is being written now.", where: "News", freq: "Daily", play: "p4", src: ["fierce"] },
    { k: "yc_new", n: "New in YC", w: 8, why: "Small team, first customers, every EHR still to build.", where: "YC company list", freq: "Daily", play: "p4", src: ["yc"] },
    { k: "pain_post", n: "Talks about the problem", w: 8, why: "Someone at the company writes about EHR access in public.", where: "LinkedIn, Hacker News, Reddit", freq: "Weekly", play: "p2", src: [] },
    { k: "warm_trail", n: "Already buys access", w: 6, why: "Named by a browser automation, clearinghouse or records vendor.", where: "Vendors' customer pages", freq: "Monthly", play: "p7", src: ["stedi_customers"] },
    { k: "launch_exec", n: "Launch or new leader", w: 6, why: "A new agent needs new write access. A new leader reopens build or buy.", where: "News and product pages", freq: "Daily and weekly", play: "p2", src: [] },
    { k: "marketplace", n: "New EHR marketplace listing", w: 4, why: "It has started on one system and has the rest to go.", where: "EHR partner directories", freq: "Monthly", play: "p2", src: [] },
    { k: "epic_only", n: "Large health systems only", w: -10, why: "Tross lists no Epic connector.", where: "Research", freq: "Quarterly", src: ["integ"] },
    { k: "locked", n: "Builds or buys it already", w: -8, why: "Ten or more integration engineers, or a recent deal with a rival.", where: "Research and news", freq: "Quarterly", src: [] }
  ],

  /* ---------- the vendors a buyer compares ---------- */
  competitors: [
    { n: "Tross", hq: "Gurugram and San Francisco", how: "One API over many EHRs and portals. New systems typically within a week, by its own claim.", tasks: "Claim status, notes, scheduling, records, prior authorization", reach: "22 integrations and 398 operations listed on 31 Dec 2026", gtm: "Healthtech and RCM companies", status: "Pre seed, Aug 2026. SOC 2 Type 1, Type 2 in progress", src: ["integ", "faq", "preseed"] },
    { n: "Asteroid Integrate", hq: "YC Winter 2025", how: "Browser agents behind an API", tasks: "Payer portals, EHRs, registries", reach: "100+ portals, EHRs and registries, by its own claim", gtm: "Healthcare operations teams and AI companies", status: "Launched Jul 2026. SOC 2 Type 2, by its own claim", src: ["asteroid_home", "asteroid_int"] },
    { n: "CloudCruise", hq: "YC Winter 2024", how: "Browser automation that repairs itself", tasks: "Logins, forms and data on sites with no API", reach: "Any website", gtm: "Developers at health AI companies", status: "Names Charta, Valerie and Substrate", src: ["cloudcruise_home", "cloudcruise_trapeze"] },
    { n: "LQpay Agentic API", hq: "US", how: "One REST API over RPA", tasks: "EMR and practice management actions", reach: "125+ EMR and PM systems, by its own claim. Portals not mentioned.", gtm: "US healthcare vendors", status: "Launched 6 Jan 2026", src: ["lqpay"] },
    { n: "Anchor Browser and Browserbase", hq: "Tools for developers", how: "Hosted browsers. The customer writes the agent.", tasks: "Anything in a browser", reach: "Any website", gtm: "Engineers", status: "No healthcare connectors to buy", src: ["anchor", "browserbase"] },
    { n: "Redox", hq: "US", how: "Official interfaces, HL7 and FHIR", tasks: "Records, scheduling, orders", reach: "Strongest with health systems", gtm: "Digital health and providers", status: "The default for official interfaces", src: ["redox", "redoxalt"] },
    { n: "Stedi", hq: "US", how: "Clearinghouse API", tasks: "Eligibility, claims, remittance", reach: "Payers over EDI", gtm: "Developers at RCM and health AI companies", status: "Names many of the companies in this engine", src: ["stedi_customers"] },
    { n: "Health Gorilla, Particle, Zus, 1upHealth, Metriport", hq: "US", how: "Record networks and FHIR", tasks: "Read patient history", reach: "National record exchange", gtm: "Digital health", status: "Read heavy. Writing back is another job", src: ["healthgorilla", "particle", "zus", "oneup", "metriport"] },
    { n: "Build in house", hq: "The buyer's own team", how: "Engineers, scripts and RPA", tasks: "Whatever the next customer needs", reach: "One system at a time", gtm: "The real rival in most deals", status: "See the Markets page for its cost", src: ["faq", "bls"] }
  ],
  failures: [
    { h: "Upkeep is the real cost.", t: "Tross's FAQ puts it plainly: one integration is manageable, a dozen is a full time job. So the pitch is who gets woken up when a portal changes.", src: ["faq"] },
    { h: "Reading is not writing.", t: "Record networks return history. A scheduling or scribe product has to put something back, and that is where official access runs out.", src: ["gaps"] },
    { h: "Access has rules.", t: "In March 2025 an appeals court upheld an early order against PointClickCare blocking a vendor's automated access. Tross's own post says it is not a blanket permission.", src: ["gaps"] },
    { h: "Agent builders are being bought.", t: "Abridge bought browser agent company Altrina in Jul 2026. Good for the category, and a warning that large buyers may build.", src: ["altrina"] }
  ],

  company: [
    ["Product", "APIs that read from and write to EHRs and payer portals: claim status, notes, scheduling, records and prior authorization.", "tross", "oct"],
    ["Coverage", "22 integrations and 398 operations listed on 31 Dec 2026, up from 21 and 390 earlier in the month.", "integ"],
    ["Speed (Tross's claim)", "Existing platforms instantly, new platforms typically within a week.", "faq"],
    ["Security", "HIPAA compliant and SOC 2 Type 1, with Type 2 in progress. Configurable data retention.", "faq", "trust"],
    ["On premises", "First customer live on premises, per the September update.", "sep"],
    ["MCP", "Reads and writes from ChatGPT, Claude and Claude Code. Every write needs a person to approve it. A sandbox runs on demo data.", "mcp", "mcpgit"],
    ["Funding", "Pre seed announced 20 Aug 2026, led by All In Capital with DeVC. Expects 200,000+ patient interactions in 2026.", "preseed"],
    ["In market", "Exhibited at HLTH USA in Las Vegas, 15 to 18 Nov 2026.", "hlth26"]
  ],

  notes: [
    { h: "Job posts say it best", t: "Adonis is hiring someone to decide which EHRs to build next, \"balancing sales pipeline demand\". That is Tross's pitch, written by a buyer.", src: ["a_adonis_job"] },
    { h: "Read the whole post, not the title", t: "The best posts carry titles like product manager or senior engineer. A title search missed four of the strongest names here.", src: ["a_adonis_job", "a_thyme_job", "a_vocca_job", "a_overjet_job"] },
    { h: "Hiring shows need, not a purchase", t: "Of 20 companies named as customers by two browser automation vendors, 8 had a public job board and 2 listed an integration role. In the wider pool it was 56 of 102. Small sample, so treat it as a caution.", src: ["asteroid_home", "cloudcruise_home"] },
    { h: "One signal is not a reason to call", t: "Many companies here have a raise or a hire. Few have both a need and a deadline in the same 90 days. Only those get called this week.", src: ["fierce"] },
    { h: "Two EHRs carry the overlap", t: "athenahealth and eClinicalWorks appear on most integration pages read for this engine. Tross has both. Lead with them, then name the rare one.", src: ["integ"] },
    { h: "NextGen is the biggest hole", t: "29 of the 66 companies in scope name NextGen, 18 name AdvancedMD and 14 name Tebra. Tross lists none of them. Epic comes up more often, but mostly beside smaller EHRs.", src: ["integ"] },
    { h: "The India lane is close to home", t: "Large billing companies run portal work from Gurugram, Noida and Chennai. Tross can meet them in person.", src: ["a_cosentus_news", "ev_hbmaint"] }
  ],
  plan30: [
    { w: "Week 1", d: "Call the marked ones", items: ["Write to every company marked call this week", "Confirm price, SOC 2 dates and the coverage list", "Ask each reply one question: which system is next?"] },
    { w: "Week 2", d: "Name the gap", items: ["Send the coverage note to companies with a published gap", "Open five sandboxes", "Book the Chennai conference"] },
    { w: "Week 3", d: "Work the portals", items: ["Offer three claim status pilots", "Visit one billing company in Gurugram or Noida", "Publish one connector page per live system"] },
    { w: "Week 4", d: "Read the results", items: ["Compare replies by signal", "Move points toward what got meetings", "Pick the next two connectors from lost deals"] }
  ]
});
