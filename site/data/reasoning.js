/* Tross engine: the framing on top of the facts. Page copy, reasons, openers and the vendor trail.
   Counts that can change with time are worked out here or read from the daily run, never typed into the copy. */
(() => {
  const G = window.GTM;
  const inScope = G.accounts.filter(a => a.tier !== "excl");
  const CALL = inScope.filter(a => a.call).length;
  const key = G.sysKey;
  const live = new Set(G.trossSystems.map(key));
  const uses = {};
  inScope.forEach(a => new Set(a.systems.map(key)).forEach(k => (uses[k] = uses[k] || []).push(a)));
  const using = n => (uses[key(n)] || []).slice().sort((x, y) => (y.call - x.call) || (y.sig.length - x.sig.length));
  const withLive = inScope.filter(a => a.overlap >= 1).length;
  const known = inScope.filter(a => a.overlap !== null).length;
  const called = c => Math.max((c.counts && c.counts.callThisWeek) || 0, CALL);

  /* ---- Any system: one item per EHR or portal ---- */
  const MISSING = ["NextGen", "AdvancedMD", "Tebra", "Epic", "Oracle Health", "MEDITECH", "Greenway", "Veradigm", "DrChrono", "Dentrix", "Open Dental", "Practice Fusion", "Eaglesoft"];
  const PORTAL = new Set(["Availity", "CoverMyMeds", "DHCS", "EyeMed", "Health Net", "MedPoint Management", "PEAR portal", "Preferred IPA", "UnitedHealthcare", "DSN Atlas"].map(key));
  const item = (n, on) => {
    const who = using(n), portal = PORTAL.has(key(n)), ops = G.trossOps[n];
    const names = who.slice(0, 6).map(a => a.n).join(", ") + (who.length > 6 ? " and " + (who.length - 6) + " more" : "");
    const status = ops ? "Live" : on ? "In the FAQ only" : "Not listed";
    return {
      id: key(n), n, status, big: String(who.length),
      bigNote: (who.length === 1 ? "company here names it" : "companies here name it") + (portal ? " as a portal they work in" : " as a system their customers run"),
      rows: [
        ["Tross status", ops ? "Live, " + ops + (ops === 1 ? " operation" : " operations") : on ? "Named in the FAQ, not on the integrations page" : "Not on the integrations page"],
        ["Who needs it", names || "None found yet. Look for companies in " + (portal ? "managed care or claims" : "this specialty")],
        ["Play", ops ? (portal ? "P5 Claim status at scale" : "P2 Name your system") : "P6 Connector launch, once it is live"],
        ["First message", ops ? (portal ? "How many checks do you run in " + n + " each month? Tross does them through one API." : "Tross already has " + n + " live. Which system comes after it for you?")
          : "If Tross could read and write in " + n + ", which customer would you start with?"]
      ],
      note: n === "Epic" ? "Mostly large health systems, with its own developer programme. Asked for often, but not the place to start." : ops ? "Operation count read on 31 Dec 2026." : "A request count, not a promise. Tross decides what gets built.",
      src: on && !ops ? ["faq"] : ["integ"]
    };
  };
  const items = G.trossSystems.map(n => item(n, true)).sort((a, b) => b.big - a.big).concat(MISSING.map(n => item(n, false)).sort((a, b) => b.big - a.big));
  const needed = MISSING.filter(n => using(n).length >= 5 && n !== "Epic").length;

  window.REASON = Object.assign(window.REASON || {}, {
    brand: { word: "TROSS", tag: "GTM Engine · Proposal" },
    nav: [
      { id: "market", slug: "markets", label: "Markets" },
      { id: "segments", slug: "segments", label: "Segments" },
      { id: "warm", slug: "alternatives", label: "Alternatives", title: "Alternatives and their customers" },
      { id: "signals", slug: "signals", label: "Signals" },
      { id: "events", slug: "events", label: "Events" },
      { id: "prospects", slug: "prospects", label: "Prospects" },
      { id: "library", slug: "library", label: "Library" },
      { id: "next", slug: "any-system", label: "Any system", cta: true }
    ],

    /* Why a name is on the list. "call" is the only one that says act now. */
    reasons: {
      call: { label: "Call this week", icon: "★", about: "A need and a deadline within 90 days, on a system Tross has live", when: { live: "call" }, override: [{ when: { call: true }, detail: "A need and a deadline in the last 90 days, and Tross covers at least one of its systems" }] },
      need: { label: "Needs a connection", icon: "◆", about: "Hiring for it, or its own page shows a gap", when: { signal: ["hiring_integ", "ehr_gap", "rcm_volume", "pain_post"] },
        override: [
          { when: { signal: "ehr_gap" }, detail: "Its own page shows an EHR gap", label: "EHR gap" },
          { when: { signal: "hiring_integ" }, detail: "Has a role open that builds connections", label: "Hiring for it" },
          { when: { signal: "rcm_volume" }, detail: "Hiring at volume for portal work", label: "Portal hiring" }
        ] },
      urgent: { label: "Has a deadline", icon: "↗", about: "New money, a new customer, a launch or a new leader", when: { signal: ["funding", "new_customer", "launch_exec", "yc_new"] },
        override: [
          { when: { signal: "new_customer" }, detail: "Announced a new customer", label: "New customer" },
          { when: { signal: "funding" }, detail: "Raised money in the last 120 days", label: "New money" },
          { when: { signal: "launch_exec" }, detail: "A launch or a new leader in the last 120 days", label: "Launch or leader" }
        ] },
      overlap: { label: "Systems already live", icon: "▦", about: "Tross has at least two of the systems it names", when: { field: { overlap: [2, 3, 4, 5, 6, 7, 8] } }, detail: "Tross has at least two of the systems it names" },
      trail: { label: "Buys access today", icon: "◎", about: "Named as a customer by another access vendor", when: { signal: "warm_trail" }, detail: "Named as a customer by another access vendor" },
      fresh: { label: "Fresh builder", icon: "▲", about: "Young company with few connections live", soft: true, when: { field: { tier: "t3" } }, detail: "Young company with few connections live" },
      fit: { label: "Fit only", icon: "≡", about: "Right kind of company, but not both a need and a deadline yet", when: { live: "fit" } },
      locked: { label: "Out of scope", icon: "×", about: "Left out of outreach for now", when: { field: { tier: "excl" } }, detail: "Left out of outreach for now" }
    },

    /* The second line of a first email, from the reason the company is on the list. First match wins. */
    openers: [
      { when: { signal: "ehr_gap" }, text: "I saw that {gap} is still marked as on the way on your site." },
      { when: { signal: "hiring_integ" }, text: "I saw {company} is hiring {role}." },
      { when: { signal: "rcm_volume" }, text: "I saw {company} is hiring for claim status and eligibility work." },
      { when: { signal: "new_customer" }, text: "Congratulations on the new customer. A new customer often brings a new EHR." },
      { when: { signal: "yc_new" }, text: "Congratulations on getting into YC." },
      { when: { signal: "funding" }, text: "Congratulations on the raise." },
      { when: { signal: "launch_exec" }, text: "I read the recent news from {company}." }
    ],

    feedKinds: {
      hiring_integ: "Hiring", ehr_gap: "EHR gap", new_customer: "New customer", rcm_volume: "Portal hiring", funding: "New money", yc_new: "New in YC", pain_post: "Talks about it",
      warm_trail: "Vendor customer", launch_exec: "Launch or leader", marketplace: "Marketplace", rule: "Rule or policy", competitor: "Rival move", connector_launch: "Tross connector", connector_change: "Tross connector",
      chatter: "Public talk", mention: "Mention"
    },
    liveTags: { call: "Call", fit: "Fit", hiring_integ: "Hiring", ehr_gap: "Gap", new_customer: "Customer", rcm_volume: "Volume", funding: "Money", yc_new: "YC", launch_exec: "Launch", warm_trail: "Vendor", marketplace: "Listing", pain_post: "Post" },
    marketNames: { t1: "Tier 1, to check", t2: "Tier 2, to check", t3: "Tier 3, to check" },

    researchLinks: [
      ["Integration leads", "https://www.linkedin.com/search/results/people/?keywords={q}%20integrations"],
      ["CTO or VP Engineering", "https://www.linkedin.com/search/results/people/?keywords={q}%20CTO"],
      ["Open jobs", "https://www.linkedin.com/jobs/search/?keywords={q}"],
      ["News", "https://news.google.com/search?q={q}"],
      ["Its EHR list", "https://www.google.com/search?q={q}%20EHR%20integrations"]
    ],

    lenses: [
      { id: "portal", n: "Portal workers", about: "Billing companies and their India teams" },
      { id: "build", n: "Health AI vendors", about: "The companies that write into EHRs" },
      { id: "ehr", n: "One EHR's crowd", about: "Where users and add on vendors of one EHR meet" },
      { id: "watch", n: "Watch, do not spend", about: "Right industry, wrong buyer" },
      { id: "wrong", n: "Wrong room", about: "No one here signs for this" }
    ],
    eventPaths: [
      ["Start at the buyer", "Vendors and billing companies, not hospitals."],
      ["Ask who is hard to email", "Founders answer email. Billing operations leaders often do not."],
      ["Look near home", "Tross works from Gurugram. One US billing show comes to Chennai."],
      ["Spend last", "Walk first. Take a booth only after a pilot has numbers."]
    ],
    fitLadder: [
      { fit: 5, rule: "Go, with meetings booked" },
      { fit: 4, rule: "Walk, or a small booth with proof" },
      { fit: 3, rule: "Go if it is local or cheap" },
      { fit: 2, rule: "Read the exhibitor list" },
      { fit: 1, rule: "Skip" }
    ],

    warm: {
      paths: [
        ["Start from the vendors", "Every tool a buyer could choose instead of Tross."],
        ["Read who they name", "Logos, case studies and quotes on their own pages."],
        ["Match to the list", "A named customer already pays to reach EHRs or payers."],
        ["Ask what is missing", "Not a request to switch. Which system does it not reach?"]
      ],
      vendors: [
        { id: "asteroid", n: "Asteroid Integrate", kind: "Browser agents", state: "Launched as an API in Jul 2026", read: "Closest rival. Same promise, more systems claimed.", src: ["asteroid_home", "asteroid_int"] },
        { id: "cloudcruise", n: "CloudCruise", kind: "Browser automation", state: "Used by health AI teams", read: "Engineers build each flow. Tross sells it built.", src: ["cloudcruise_home"] },
        { id: "stedi", n: "Stedi", kind: "Clearinghouse API", state: "Covers payers over EDI", read: "Works beside Tross. Its customers still need portals and EHRs.", src: ["stedi_customers"] },
        { id: "inhouse", n: "Built in house", kind: "Own engineers", state: "The most common choice", read: "Every open integration role is this vendor's invoice.", src: ["faq"] }
      ],
      links: [
        { v: "asteroid", n: "Thyme Care", acct: "thyme", role: "Case study: 30,000+ care tasks a month", src: ["asteroid_home"] },
        { v: "asteroid", n: "Prosper AI", acct: "prosper", role: "Logo on the home page", src: ["asteroid_home"] },
        { v: "asteroid", n: "Vitable Health", role: "Logo on the home page", src: ["asteroid_home"] },
        { v: "asteroid", n: "Develop Health", role: "Logo on the home page", src: ["asteroid_home"] },
        { v: "asteroid", n: "Trifetch", role: "Logo on the home page", src: ["asteroid_home"] },
        { v: "cloudcruise", n: "Charta Health", acct: "charta", role: "Its CTO is quoted", src: ["cloudcruise_home"] },
        { v: "cloudcruise", n: "Valerie Health", acct: "valerie", role: "Its CTO is quoted", src: ["cloudcruise_home"] },
        { v: "cloudcruise", n: "Substrate", acct: "substrate", role: "A cofounder is quoted", src: ["cloudcruise_home"] },
        { v: "stedi", n: "Substrate", acct: "substrate", role: "Named as a customer", src: ["stedi_customers"] },
        { v: "cloudcruise", n: "Trapeze", role: "Case study on EHR logins", src: ["cloudcruise_trapeze"] },
        { v: "cloudcruise", n: "Medallion", role: "Logo on the home page", src: ["cloudcruise_home"] },
        { v: "stedi", n: "Tennr", acct: "tennr", role: "Named as a customer", src: ["stedi_customers"] },
        { v: "stedi", n: "Adonis", acct: "adonis", role: "Named as a customer", src: ["stedi_customers"] },
        { v: "stedi", n: "Candid Health", acct: "candid", role: "Named as a customer", src: ["stedi_customers"] },
        { v: "stedi", n: "CombineHealth", acct: "combinehealth", role: "Named as a customer", src: ["stedi_customers"] },
        { v: "stedi", n: "Cair Health", role: "Named as a customer", src: ["stedi_customers"] },
        { v: "stedi", n: "SPRY", role: "Named as a customer", src: ["stedi_customers"] },
        { v: "inhouse", n: "Adonis", acct: "adonis", role: "Hiring someone to choose which EHRs to build next", src: ["a_adonis_job"] },
        { v: "inhouse", n: "Duet", acct: "duet", role: "Hiring for athenahealth, eClinicalWorks and Elation", src: ["a_duet_job"] },
        { v: "inhouse", n: "Assort Health", acct: "assort", role: "Hiring a leader for custom EHR integrations", src: ["a_assort_job"] },
        { v: "inhouse", n: "Vocca", acct: "vocca", role: "Hiring a lead engineer for integrations", src: ["a_vocca_job"] }
      ],
      timeline: [
        { y: "Mar 2025", t: "Appeals court upholds an early order for a vendor using automated access", src: "gaps" },
        { y: "Jan 2026", t: "LQpay sells one API over 125+ EMR systems", src: "lqpay" },
        { y: "Jul 2026", t: "Asteroid launches Integrate", src: "asteroid_int", key: true },
        { y: "Jul 2026", t: "Abridge buys browser agent maker Altrina", src: "altrina", key: true },
        { y: "Aug 2026", t: "Tross announces its pre seed", src: "preseed", self: true },
        { y: "Sep 2026", t: "Tross goes live on premises", src: "sep", self: true },
        { y: "Oct 2026", t: "Tross adds Dentrix Ascend and prior authorization", src: "oct", self: true },
        { y: "Jan 2027", t: "Prior authorization API rule begins for some plans", src: "cms", key: true }
      ],
      free: ["asteroid", "cloudcruise"]
    },

    pages: {
      home: {
        title: "Who needs an EHR connection this week?",
        sub: c => called(c) + " companies do, and Tross already has a system each one uses. Every morning this engine says who to call, and why.",
        cta: ["prospects", "See who to call →"],
        heroNote: "Each bright dot is a real company, sorted into a tier",
        status: [
          { k: "counts:hiringNow", l: "hiring for integrations" },
          { k: "counts:gapsOpen", l: "with an EHR gap" },
          { k: "counts:newProspects", l: "new names found" }
        ],
        inputs: [
          { href: "signals", n: "Job boards", s: "Company boards, Hacker News, LinkedIn", v: c => (c.counts.hiringNow || 0) + " hiring" },
          { href: "signals", n: "Integration pages", s: "Coming soon, on request", v: c => (c.counts.gapsOpen || 0) + " gaps" },
          { href: "signals", n: "News scan", s: "Raises, customers, rivals, rules", v: c => (c.counts.signals || 0) + " items" },
          { href: "next", n: "Tross's own list", s: "Every live system, re-read daily", v: () => "22 listed" },
          { href: "market", n: "Wage survey", s: "BLS, by state", v: c => c.geoCount + " areas" }
        ],
        stages: [
          { href: "segments", h: "Surface", p: "How many systems must it reach?", li: ["Small practices use many EHRs", "One health system uses one"] },
          { href: "market", h: "Cost", p: "What does building it cost?", li: ["Engineer time, then upkeep", "Buying wins in {above} of {geoCount} areas"] },
          { href: "signals", h: "Urgency", p: "Why now?", li: ["A need and a deadline", "Both within 90 days"] },
          { href: "segments", h: "Score", p: "Who comes first?", bars: true }
        ],
        inLabel: "1. What it reads every morning",
        coreLabel: "2. How it reasons",
        outLabel: "3. Who to call (companies)",
        loopLabel: "4. Gets smarter",
        outCard: ["A first message for each", "Built from the reason it is here"],
        loop: [["Replies", "Which reason opened the door"], ["Systems asked for", "What to connect next"], ["Pilots", "Real match rates replace placeholders"], ["Reweight", "Points move to what works"]],
        modelEye: "How it works",
        modelTitle: "How likely is it that they buy now?",
        modelLede: "Surface × cost × urgency × fit × how free they are to choose. If any one is near zero, do not call.",
        whysEye: "The call rule",
        whysTitle: "One signal is never enough to call",
        whysLede: "A company is marked call this week only when it shows a need and a deadline in the same 90 days, and Tross has at least one of its systems live. A single signal raises its rank and nothing more.",
        whys: [
          { count: "reason:call", u: "companies", t: "Call this week", b: "A need, a deadline and a system Tross covers.", href: "prospects", s: "See who" },
          { count: "reason:need", u: "companies", t: "Show a need", b: "Hiring for integrations, or an EHR gap on their own page.", href: "signals", s: "See the signals" },
          { count: "reason:urgent", u: "companies", t: "Have a deadline", b: "New money, a new customer, a launch or a new leader.", href: "signals", s: "See the news" },
          { count: "reason:overlap", u: "companies", t: "Use systems Tross has", b: "At least two of the systems they name are live today.", href: "next", s: "See the systems" }
        ],
        feedKinds: ["hiring_integ", "ehr_gap", "new_customer", "funding", "launch_exec", "yc_new", "connector_launch", "rcm_volume"],
        feedTitle: "What the engine saw",
        feedLede: "From public sources on the last run. The label on the left says why it matters. An orange dot means new since the last run.",
        pathLede: "Read the site in this order. It ends with {accounts} companies in reach and a {plan} event plan."
      },

      market: {
        q: "Where does building cost most?",
        label: "Markets",
        title: "Where does building in house cost the most?",
        answer: "**{top.name}**, where a developer earns {top.value} an hour. Buying one connection beats building it in {n} of {total} areas, at our placeholder price.",
        kpis: [
          { l: "Software developer, US median", v: "{national}", s: "Government wage survey, May {year}", geoUnit: true },
          { l: "Highest state", v: "{top.value}", s: "{top.name}", geoUnit: true },
          { l: "One claim check by hand", v: "$13.80", s: "Against $3.64 done electronically" },
          { l: "Buying wins above", v: "{threshold}", s: "Developer wage, at our inputs", hot: true, geoUnit: true }
        ],
        selected: "CA",
        legend: ["Wage 50%+ above the line", "20 to 50% above", "Up to 20% above", "Below: sell speed, not cost", "No wage data"],
        mapTitle: "Move the price. Watch the map.",
        mapLede: "Orange: buying costs less than one engineer's time. Grey: sell speed instead.",
        mapHowto: "Each tile is a state and its median hourly developer wage. Click one. Drag a slider to see states flip.",
        sliderNote: "Tross publishes no price. $5,000 a month is our placeholder.",
        sideLabel: "Selected state",
        noData: "BLS publishes no estimate here.",
        jobsLabel: "Developers employed here",
        rankTitle: "Wages, state by state",
        rankLede: "What a software developer earns, from the US government wage survey.",
        rankHowto: "Dollars per hour. Solid line: where buying starts to win. Dashed line: US median.",
        methodTitle: "How we worked it out",
        method: [
          ["Take the wage", "Median hourly pay for software developers in each state, from BLS."],
          ["Add the real cost", "Add 40% for taxes, benefits and tools. A labelled default."],
          ["Count the months", "3 engineer months to build, then a fifth of an engineer to keep it running. Both are placeholders."],
          ["Add the wait", "The customer who cannot go live pays nothing while you build."]
        ],
        factsTitle: "Why portals still cost so much",
        roiTitle: "Build or buy, one connection, 12 months",
        roiLede: "Every input can be changed. Replace the price, the months and the waiting revenue with real ones.",
        noThreshold: "Building always costs less at these inputs. Lead with speed.",
        nextLabel: "who buys",
        take: "Lead with cost in {n} areas and with speed in the other {rest}. For a team in India the salary is lower, so sell the wait: the delay is the same length anywhere."
      },

      segments: {
        q: "Who buys?",
        label: "Segments",
        title: "Who buys, and who do we call first?",
        answer: "**{outbound} companies in three tiers.** The buyer is the health AI or billing company that loses a deal when it cannot connect.",
        kpis: [
          { l: "Companies researched", v: "{accounts}", s: "Each with a source" },
          { l: "In reach today", v: "{outbound}", s: "Three outbound tiers" },
          { l: "People in the decision", v: "{committee}", s: "Roles that can say yes or no" },
          { l: "Name a system Tross has", v: withLive + " of " + known, s: "Among those whose systems are public", hot: true }
        ],
        chainTitle: "Why we sell to the software company, not the clinic",
        chainLede: "The clinic picked its EHR years ago. The company selling to that clinic has to deal with it.",
        funnelTitle: "From 381 companies to {outbound}",
        funnelLede: "Each step removes companies that cannot buy yet.",
        funnel: c => [
          ["381", "companies", "Found in funding news, YC lists and vendors' customer pages", 100],
          [String(c.accounts), "companies", "Read one by one: systems, jobs, news", 80],
          [String(c.inScope), "companies", c.count("excl") + " removed: large health systems only, or an EHR vendor", 66],
          [String(c.outbound), "companies", c.count("side") + " provider groups moved to a side lane", 52],
          [String(called(c)), "companies", "A need and a deadline within 90 days, on a system Tross has", 36]
        ],
        funnelSrc: ["yc", "fierce", "stedi_customers", "asteroid_home"],
        tiersTitle: "Three tiers and a side lane",
        tiersLede: "A tier sets the first move. The score sets the order.",
        treeTitle: "How a company lands in a tier",
        treeHowto: "Ask these questions in order. A company stops at the first yes.",
        disqLabel: "Who we say no to, early",
        scoreTitle: "How a company earns a score out of 100",
        scoreLede: "Half is fit and half is timing. A signal older than 120 days counts for nothing.",
        topTitle: "The top of the list",
        topHowto: "Each row is one company. Click a row to see its score worked out above.",
        committeeTitle: "Who is in the room",
        committeeLede: "Seven roles across two kinds of company. At a software company the integrations lead champions it. At a billing company it is the head of automation.",
        nextLabel: "what else they could buy",
        take: "Win the person who owns the list of systems. Give security its answers before it asks."
      },

      warm: {
        q: "What else could they buy?",
        label: "Alternatives",
        title: "Who already pays for EHR and payer access?",
        answer: "**{subs} companies we can name**, across {vendors} alternatives. They need no education, only a system their current choice does not reach.",
        kpis: [
          { l: "Alternatives traced", v: "{vendors}", s: "Three vendors and in house builds" },
          { l: "Named buyers", v: "{subs}", s: "From vendors' own pages and job posts" },
          { l: "Use browser agents", v: "{free}", s: "Closest to what Tross sells", hot: true },
          { l: "Systems Asteroid claims", v: "100+", s: "Tross lists 22, with operations shown for each" }
        ],
        howTitle: "How we found them",
        subsLabel: "Companies that already pay for access",
        trailTitle: "The trail",
        trailLede: "Left: what they chose. Right: who chose it, with the source. Hover a vendor to trace it.",
        timelineTitle: "Why the timing is now",
        timelineLede: "Three vendors launched the same idea within a year.",
        lessonsTitle: "What buyers have learned",
        lessonsLede: "They bring these to the first call.",
        compareLabel: "Compare every alternative",
        tasksLabel: "What it does",
        reachLabel: "Reach",
        liveKinds: ["competitor"],
        liveTitle: "Rival moves this month",
        liveLede: "A rival's new customer is a company that now knows it needs this.",
        nextLabel: "why call today",
        take: "Do not ask anyone to switch. Ask which system their current choice does not reach, and take that one."
      },

      signals: {
        q: "Why call today?",
        label: "Signals",
        title: "What tells us the moment is now?",
        answer: c => "**" + ((c.counts || {}).callThisWeek || CALL) + " companies** meet the call rule: a need and a deadline in the same 90 days. One signal alone raises the rank. It never triggers a call.",
        kpis: [
          { l: "Call this week", k: "counts:callThisWeek", s: "Need, deadline and a live system", hot: true },
          { l: "Hiring for integrations", k: "counts:hiringNow", s: "Among the companies we track" },
          { l: "EHR gaps open", k: "counts:gapsOpen", s: "On companies' own pages" },
          { l: "New names", k: "counts:newProspects", s: "Not on our list yet" }
        ],
        tabs: [
          { k: "all", label: "All" },
          { k: "need", label: "Needs", kinds: ["hiring_integ", "ehr_gap", "rcm_volume", "pain_post"] },
          { k: "urgent", label: "Deadlines", kinds: ["funding", "new_customer", "launch_exec", "yc_new"] },
          { k: "new", label: "New prospects", view: "projects", projectKind: "new", limit: 40, note: "Found by the engine and not checked by a person. Read the site before adding one to the list." },
          { k: "rivals", label: "Rivals", kinds: ["competitor", "warm_trail"] },
          { k: "rules", label: "Rules and talk", kinds: ["rule", "chatter", "connector_launch", "connector_change"] }
        ],
        projectKinds: { new: "New prospect" },
        noRegion: "US",
        feedTitle: "What the scan found",
        feedLede: "The label on the left says why each item matters. An orange dot means new since the last run.",
        libTitle: "What each signal is worth",
        libLede: "Points add up to 50 at most. Needs and deadlines count for more than activity.",
        countLabel: "Companies",
        sweepsTitle: "What runs itself, and what needs a person",
        sweepsLede: "Orange tags run automatically. The rest take a person a few minutes.",
        nextLabel: "where to show up",
        take: "Two signals of different kinds, close together, are worth more than five of the same kind."
      },

      events: {
        q: "Where do we meet them?",
        label: "Events",
        title: "Which rooms are worth the trip?",
        answer: "**{n} reviewed, one that matters most: {topShort}.** The full committed plan costs {committed}.",
        kReviewed: "Events reviewed",
        kCommitted: "Committed plan",
        kCond: "Conditional",
        condNote: "Only after a pilot has numbers",
        kTop: "Until the one that matters",
        kTopSub: "{topShort}, February",
        timelineLede: "Orange is a booth, white is a visit. Most are not worth a ticket.",
        ladderLede: "We rate each event from 1 to 5 on how many of Tross's buyers attend.",
        cardsTitle: "Every event, with its reason",
        restTitle: "Costs and later dates",
        laterLabel: "Waiting for dates",
        nextLabel: "work the list",
        take: "Email reaches founders. Chennai reaches the people who run portal teams, for the price of a domestic flight."
      },

      prospects: {
        q: "Who do we contact?",
        label: "Prospects",
        title: "Who do we contact first, and what do we say?",
        answer: c => "**" + called(c) + " to call this week, {outbound} in reach.** Pick one and the engine writes the first message from its reason.",
        note: "Built from public sources, so Tross's own customers and open deals are not marked here. Remove them before anything is sent. Companies marked fit only do not show both a need and a deadline yet.",
        filters: ["call", "need", "urgent", "overlap", "trail", "fresh", "fit"],
        discTitle: "New names the engine found",
        nextLabel: "the same engine, any system",
        take: "Start with the companies marked call this week. Everyone else waits for a second signal."
      },

      library: {
        title: "What do we say, offer and measure?",
        answer: "7 plays, 11 objections, one pilot and 7 public claims to settle first.",
        playsLede: "Three to five touches over about three weeks, then stop.",
        objLede: "What buyers will raise. Rows marked confirm need Tross's own data.",
        offerTitle: "Pilot outline",
        offerLede: "Small, measured, with the pass mark agreed first. Brackets are for Tross to fill in.",
        proofLede: "In priority order. The uptime page comes first.",
        pilotsLabel: "Pilots opened within 60 days",
        pilotsField: "Pilots opened in 60 days",
        claimsLede: "Settle these before outreach starts. A careful buyer will find them.",
        mediaLede: "Where the people who sign already read.",
        postLede: "For every new connector. Fill each bracket with real data.",
        companyLede: "What is public about the product and the company.",
        findingsTitle: "{n} findings the engine is built on",
        sourcesNote: "Read in December 2026. Reference numbers match the small links throughout. Where a number is a company's own claim, the page says so."
      },
      next: { q: "Which system comes next?" }
    },

    next: {
      label: "Any system",
      title: "Which system should Tross connect next?",
      answer: "**NextGen.** " + using("NextGen").length + " of the " + inScope.length + " companies in scope name it, and Tross does not list it. Pick any system to see who needs it and what to say.",
      kpis: [
        { l: "Systems Tross lists", v: String(Object.keys(G.trossOps).length), s: "After merging duplicates" },
        { l: "Companies naming athenahealth", v: String(using("athenahealth").length), s: "Live today" },
        { l: "Companies naming NextGen", v: String(using("NextGen").length), s: "Not listed", hot: true },
        { l: "Other gaps worth a look", v: String(needed - 1), s: "Named by five or more, Epic aside" }
      ],
      pickTitle: "Pick a system",
      pickLabel: "EHRs and portals",
      pickLede: "Live systems first, then the ones companies ask for that Tross does not list. Counts come from the companies' own pages.",
      default: "nextgen",
      items,
      knobsTitle: "What changes for each new system",
      knobsLede: "A new connector gives a reason to write to a list that already exists.",
      swapLabel: "Changes for each system",
      keepLabel: "Stays the same",
      knobs: [
        ["Who to write to", "The companies that name it", "swap"], ["First message", "One line with the system's name", "swap"], ["Where they gather", "That EHR's user meeting", "swap"],
        ["The call rule", "A need and a deadline within 90 days", "keep"], ["The score", "Same five factors", "keep"], ["The daily run", "Same sources, one more name", "keep"], ["The offer", "One system, one action, one pilot", "keep"]
      ],
      planTitle: "The first 30 days",
      planLede: "From the first call to the next connector.",
      ask: {
        eyebrow: "The proposal",
        title: "Start with the marked companies this week",
        lede: "Then let every reply name the next system. The list, the messages and the daily run are ready.",
        ctas: [{ label: "Work the list", to: "prospects" }, { label: "Open the playbook", to: "library", ghost: true }]
      }
    }
  });
})();
