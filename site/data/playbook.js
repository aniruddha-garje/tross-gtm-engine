/* Plays, objections, the offer, measurement and the claims register.
   Outbound copy has no dashes. Anything in [brackets] must come from Tross before a message is sent. */
window.GTM = Object.assign(window.GTM || {}, {
  plays: [
    { id: "p1", n: "P1 Replace the req", who: "Any tier with an integration role open", trig: "Hiring for integrations", owner: "CTO, for the first message", steps: [
      { d: 1, ch: "Email", s: "The integration role you have open", b: ["Hi {first_name},", "I saw {company} is hiring {role}.", "{live_line}", "You could start on the live ones now and keep the hire for the work only your team can do.", "Which connection would you hand that person first?", "{sender}"] },
      { d: 4, ch: "LinkedIn", b: ["Hi {first_name}, I wrote about the integration role at {company}. What would that person connect first? I can tell you today if Tross covers it."] },
      { d: 9, ch: "Email", s: "Build or buy, on one page", b: ["Hi {first_name},", "Here is a one page comparison for a single connection over 12 months, with your own salary and timeline as inputs: [calculator link]", "Would it help to run it together on the first system on your list?", "{sender}"] },
      { d: 16, ch: "Email", s: "I will stop here", b: ["Hi {first_name},", "I will not keep writing. If the role stays open, or a system holds up a customer, send me the name of the system and I will answer the same day.", "{sender}"] }
    ], confirm: ["Calculator link", "Coverage list on the day of sending"] },

    { id: "p2", n: "P2 Name your system", who: "Tier 1: apps that write into small practice EHRs", trig: "Publishes an EHR gap, or lists systems Tross already has live", owner: "GTM lead", steps: [
      { d: 1, ch: "Email", s: "Which EHR is your next customer on?", b: ["Hi {first_name},", "{live_line}", "One API reads and writes in each system, and Tross looks after the connection when something changes.", "Which system is your next customer on? If it is new to us, I will tell you whether we can connect it and by when.", "{sender}"] },
      { d: 4, ch: "LinkedIn", b: ["Hi {first_name}, I asked which EHR {company_s} next customer is on. Send me the name and I will tell you today if Tross covers it."] },
      { d: 8, ch: "Email", s: "Try it on demo data", b: ["Hi {first_name},", "You can see it work before talking to anyone. The sandbox prepares a chart, saves a note and reads a claim, all on demo data: [sandbox link]", "Every write waits for a person to approve it.", "Is this worth 20 minutes with whoever owns integrations?", "{sender}"] },
      { d: 13, ch: "Call", b: ["Hi {first_name}, this is {sender} from Tross.", "I have one question. Which EHR or portal has a customer waiting on it right now?", "If it is live: I can show you a read and a write in it this week.", "If it is not: I will come back within a day with a yes or no and a date."] },
      { d: 18, ch: "Email", s: "Last one from me", b: ["Hi {first_name},", "I will stop here. When a customer asks for a system you do not have, send me its name and I will reply the same day.", "{sender}"] }
    ], confirm: ["Sandbox link: the launch post and GitHub give two different addresses", "Coverage list on the day of sending"] },

    { id: "p3", n: "P3 New logo, new system", who: "Any tier that just announced a customer", trig: "New customer in the news", owner: "GTM lead", steps: [
      { d: 1, ch: "Email", s: "Which EHR does [new customer] run?", b: ["Hi {first_name},", "Congratulations on [new customer].", "Which EHR are they on? {live_line}", "If theirs is on the list, you can start now. If it is not, I will tell you whether we can connect it before your go live date.", "{sender}"] },
      { d: 5, ch: "LinkedIn", b: ["Hi {first_name}, one question on [new customer]. Is their EHR one you have already connected?"] },
      { d: 11, ch: "Email", s: "For the customer after that", b: ["Hi {first_name},", "If [new customer] is covered, think of the next one. Which system do you hope nobody asks for?", "Send me that name.", "{sender}"] }
    ], confirm: ["The new customer's name, from the news link", "Their EHR, if their patient portal link shows it"] },

    { id: "p4", n: "P4 Build plan after the raise", who: "Tier 3: young companies with few connections live", trig: "New money, or new in YC", owner: "A founder", steps: [
      { d: 1, ch: "Email", s: "The EHR list for this year", b: ["Hi {first_name},", "How many EHRs and payer portals are on {company_s} list this year?", "{live_line}", "You can try it from Claude or ChatGPT on demo data in a few minutes: [sandbox link]", "If one of your first customers is waiting on a system, reply with its name and I will tell you if we can connect it.", "{sender}"] },
      { d: 5, ch: "LinkedIn", b: ["Hi {first_name}, founder to founder. Which EHR did your first customers ask for that you do not have yet?"] },
      { d: 10, ch: "Email", s: "One system, two weeks", b: ["Hi {first_name},", "A simple offer. Pick one system and one action, such as saving a note or booking a visit. We connect it, you test it with one customer for [pilot length], and you decide.", "Which one would you pick?", "{sender}"] },
      { d: 17, ch: "Email", s: "I will leave it here", b: ["Hi {first_name},", "I know the first year is full. When an EHR is the reason a deal is stuck, write to me and I will answer the same day.", "{sender}"] }
    ], confirm: ["Sandbox link", "Pilot length and price"] },

    { id: "p5", n: "P5 Claim status at scale", who: "Tier 2 and provider groups that work payer portals", trig: "Volume portal hiring, or a new AI billing product", owner: "GTM lead, with the CEO for visits", steps: [
      { d: 1, ch: "Email", s: "Claim status without the logins", b: ["Hi {first_name},", "How many claim status checks does {company} run in payer portals each month?", "Tross does them through one API. Availity and UnitedHealthcare are live today.", "I would like to propose a small pilot. We take [number] claims on one portal, you compare our answers with your team, and you pay per check.", "Would that be useful?", "{sender}"] },
      { d: 5, ch: "Call", b: ["Hi {first_name}, this is {sender} from Tross.", "Which payer portal takes the most hours in your team today?", "Would you test one week of those claims against an API, with your own team as the check?"] },
      { d: 9, ch: "Email", s: "The pilot on one page", b: ["Hi {first_name},", "One portal. [number] claims. [pilot length].", "We measure three things: how many answers match your team, how long each check takes, and what each one costs.", "If the match rate is below [target], you stop and owe nothing more.", "Shall I send the agreement?", "{sender}"] },
      { d: 14, ch: "Visit or call", b: ["Hi {first_name}, if your team is in Gurugram, Noida or Delhi, we can come to your office and run it on screen with your claims lead. If not, 20 minutes on a call will do."] },
      { d: 19, ch: "Email", s: "Closing this for now", b: ["Hi {first_name},", "I will stop here. If a portal changes and your team loses a day to it, write to me.", "{sender}"] }
    ], confirm: ["Number of claims, pilot length and target match rate", "Price per check", "That Availity and UnitedHealthcare claim status are open to new customers"] },

    { id: "p6", n: "P6 Connector launch", who: "Every account that names the new system", trig: "A new system appears on Tross's integrations page", owner: "GTM lead", steps: [
      { d: 0, ch: "Email", s: "[System] is live", b: ["Hi {first_name},", "{company} works with practices on [system]. As of today, Tross can read and write in it.", "It covers [operations]. The docs are here: [docs link]", "Do you have a customer on it now?", "{sender}"] },
      { d: 4, ch: "LinkedIn", b: ["Hi {first_name}, [system] is now live in Tross. Is that one on your list?"] },
      { d: 12, ch: "Email", s: "What is after [system]?", b: ["Hi {first_name},", "We choose the next connector from what companies like yours ask for. If you could have one more by next month, which would it be?", "{sender}"] }
    ], confirm: ["System name and operations, from the integrations page", "Docs link"] },

    { id: "p7", n: "P7 Coverage gap", who: "Companies a rival vendor names as a customer", trig: "Already buys access", owner: "GTM lead", steps: [
      { d: 1, ch: "Email", s: "The system your current vendor does not reach", b: ["Hi {first_name},", "I saw {company} named as a customer by [vendor]. I am not asking you to switch.", "Which EHR or portal does it not cover for you today?", "{live_line}", "We could take just that one.", "{sender}"] },
      { d: 6, ch: "LinkedIn", b: ["Hi {first_name}, does your current setup write back to every EHR your customers use, or are there one or two you still do by hand?"] },
      { d: 13, ch: "Email", s: "A second route", b: ["Hi {first_name},", "When one connection goes down, a second route keeps customers working. Is there a system where you would want one?", "{sender}"] }
    ], confirm: ["Vendor name, from the source link on the account"] }
  ],
  sequenceRules: [
    "Open with the reason the company is on the list. If the reason is over 90 days old, do not mention it.",
    "One question in each message.",
    "Never say a system is covered without checking the integrations page that day.",
    "Stop after the last touch. Start again only on a new signal.",
    "A reply that names a system gets a yes, a no or a date the same day."
  ],

  objections: [
    { q: "We already use Redox or Stedi.", a: "Keep them. Redox connects through official interfaces and Stedi moves claims and eligibility to payers. Ask which system or action neither one reaches, and quote only for that.", proof: "Coverage table with one customer's systems filled in", conf: false, src: ["redox", "stedi_customers", "redoxalt"] },
    { q: "Automation in portals is brittle.", a: "Agree that portals change. Then talk about what happens next: who notices, how fast it is fixed, and what the caller sees meanwhile. Tross says it handles the maintenance.", proof: "Uptime and repair time for each live connector", conf: true, src: ["faq"] },
    { q: "Do the EHR's terms allow this?", a: "Answer for one system at a time, in writing. A 2025 appeals ruling helped one vendor that used automated access, but it was an early order on its own facts. Tross's own post says so.", proof: "One page for each system: whose login, what permission, what terms", conf: true, src: ["gaps"] },
    { q: "Do you have SOC 2 Type 2, and will you sign a BAA?", a: "Tross is SOC 2 Type 1 certified and says Type 2 is in progress. Give the expected date and send the BAA before it is asked for.", proof: "Type 1 report, Type 2 date, standard BAA", conf: true, src: ["faq", "trust"] },
    { q: "Is it fast enough for a voice agent?", a: "Tross says real time use is a core design goal. No number is public, so bring one: the time to find a slot and book it while a caller waits.", proof: "Typical and slowest times for read slot and book visit", conf: true, src: ["faq"] },
    { q: "Who fixes it when a portal changes?", a: "Tross does, by its own FAQ. Put the response time in the contract, because this is the reason to buy.", proof: "Support terms with a repair time", conf: true, src: ["faq"] },
    { q: "What does it cost?", a: "Tross prices by scope. Give a range on the first call. Compare it with one engineer's time using the model on the Markets page.", proof: "Price per connection and per check", conf: true, src: ["faq", "bls"] },
    { q: "We already built athenahealth.", a: "Good, keep it. Ask what comes next. NextGen, AdvancedMD and Tebra are named often by companies on this list, so the next request is rarely the last.", proof: "A quote for only the next system", conf: false, src: ["integ"] },
    { q: "Payer APIs arrive in 2027, so why buy now?", a: "The federal rule covers prior authorization at Medicare Advantage, Medicaid and marketplace plans, with dates from 1 Jan 2027. Employer plans are not listed, and 63% of medical plans were still building.", proof: "One page on what the rule does and does not cover", conf: false, src: ["cms", "caqh"] },
    { q: "We need it on our own servers.", a: "One customer has run Tross on premises since September, by its own update. Offer a reference call.", proof: "Reference customer and deployment guide", conf: true, src: ["sep"] },
    { q: "What do you do with patient data?", a: "Tross says it is a transport layer, encrypts data at rest and lets the customer set how long data is kept.", proof: "Data flow diagram and the retention setting", conf: false, src: ["faq"] }
  ],

  pilot: [
    ["Scope", "One system and one action. For apps: save a note or book a visit. For billing teams: claim status on Availity or UnitedHealthcare."],
    ["Length", "[pilot length], starting when access is approved."],
    ["Volume", "[number] claims, or one live customer for apps."],
    ["Baseline", "The customer's own team doing the same work in the same week."],
    ["What we measure", "Answers that match, time for each action, failures, and hours a person still spends."],
    ["Pass mark", "[target] match rate, agreed before the first call."],
    ["Price", "[price per check] for billing teams or [price per connection] for apps. Credited if they continue."],
    ["Security", "BAA signed first. Least access needed. Writes approved by a person during the pilot."],
    ["After", "Pass: move to a monthly plan and name the second system. Fail: stop, with a written reason."]
  ],
  proofAssets: [
    ["Uptime and repair page", "Each live connector with its uptime and last repair. It answers the hardest objection."],
    ["Coverage page per system", "What Tross reads and writes in it, and what it does not. The API checker is a good start."],
    ["Claim status result", "One pilot with volume, match rate and cost per check."],
    ["Two minute write back video", "A note saved to an EHR and read back, on demo data."],
    ["Security pack", "BAA, SOC 2 report, data flow, retention, and whose login is used."],
    ["Build or buy sheet", "The model on the Markets page with the buyer's own numbers."]
  ],

  routing: [
    ["Health AI or software company naming a system", "GTM lead, CTO copied", "4 business hours", "Yes, no or a date for that system"],
    ["Billing company, US or India", "CEO", "1 business day", "Claim status pilot outline"],
    ["Startup under two years old", "A founder", "1 business day", "Sandbox link and one question"],
    ["Provider group, MSO or IPA", "CEO", "1 business day", "Ask how portals are worked today"],
    ["Asks for a system Tross lacks", "CTO", "1 business day", "Feasibility answer, then log the request"],
    ["EHR vendor or payer", "CEO", "2 business days", "Partnership call, not a sales call"]
  ],
  qc: "A qualified conversation is one where the buyer names a system, a customer or volume waiting on it, and who signs.",
  crm: [
    ["Account", "Tier, play, score, systems its customers run, systems Tross covers, current vendor, signal and its date"],
    ["Contact", "Committee role, champion yes or no, security contact yes or no"],
    ["Opportunity", "System requested, action needed, volume or customer waiting, date needed, loss reason"],
    ["System request", "System, company asking, date, yes or no given, date shipped"]
  ],
  report: [
    ["Replies by signal", "Which reasons got meetings, and which points should move"],
    ["Call this week list", "How many companies met the rule, and how many were called"],
    ["Systems asked for", "Requests by system, set against the roadmap"],
    ["Pilots", "Opened, passed and failed, with match rates"],
    ["Lost deals", "The system or document that was missing"]
  ],
  utm: {
    base: "https://ontross.com/",
    sources: ["linkedin", "email", "hbma_chennai", "vive27", "google", "github", "partner"],
    mediums: ["email", "social", "event", "referral", "organic"],
    contents: ["sandbox", "calculator", "coverage_page", "pilot_outline", "api_checker"],
    terms: ["integrations_lead", "cto", "ceo", "coo", "automation_lead"],
    campaignHint: "e.g. 2027_q1_name_your_system",
    defaults: { source: "email", medium: "email", campaign: "2027_q1_name_your_system", content: "sandbox", term: "integrations_lead" }
  },

  claims: [
    { c: "How many systems", found: "The integrations page lists 22 with 398 operations. The FAQ names 13. (31 Dec 2026)", fix: "Use one dated count in both places.", src: ["integ", "faq"] },
    { c: "ModMed", found: "In the FAQ, missing from the integrations page. 18 companies on this list name ModMed.", fix: "Add it to the integrations page with its operations, or take it out of the FAQ.", src: ["faq", "integ"] },
    { c: "Any EHR", found: "The headline says APIs for any EHR or payer portal. Epic, NextGen and Oracle Health are not listed.", fix: "Say what is live, then how long a new one takes, with a recent example and its dates.", src: ["tross", "integ"] },
    { c: "6+ months saved", found: "The site description says it removes 6+ month integration bottlenecks. No customer example sits beside it.", fix: "One customer story with a start date and a live date.", src: ["tross"] },
    { c: "Sandbox address", found: "The launch post and the GitHub page give two different sandbox addresses.", fix: "Pick one. Every play sends people there.", src: ["mcp", "mcpgit"] },
    { c: "Company name", found: "The Trust Center is under Ayden Technologies Inc., doing business as Tross.", fix: "Explain it in one line on the security page, before a buyer's compliance team asks.", src: ["trust"] },
    { c: "SOC 2", found: "Type 1 certified, Type 2 in progress, no date.", fix: "Publish the expected month.", src: ["faq"] }
  ],
  boilerplate: "Tross gives healthtech and revenue cycle companies one API to read from and write to EHRs and payer portals. Teams use it to check claim status, save clinical notes, book visits and submit prior authorizations without building each connection themselves. Tross is HIPAA compliant and SOC 2 Type 1 certified. [customer count] companies use it across [systems live] systems.",
  media: [
    { o: "HIStalk", a: "Health IT leaders and vendors", ang: "What it takes to write a note into ten EHRs", t: "After the uptime page is live" },
    { o: "HBMA RCM Advisor", a: "US billing company owners", ang: "A claim status pilot with match rate and cost per check", t: "Before the August conference" },
    { o: "Fierce Healthcare", a: "Digital health founders and investors", ang: "Data story: which EHRs health AI companies ask for most", t: "Before ViVE" },
    { o: "Healthcare IT Today", a: "Health IT buyers", ang: "What the January 2027 prior authorization rule leaves out", t: "January" },
    { o: "Indian Startup News", a: "Founders and talent in India", ang: "US healthcare plumbing built in Gurugram", t: "With the next customer or raise" }
  ],
  aeo: [
    ["Does eClinicalWorks have an API that writes?", "Upgrade the existing eClinicalWorks post with a live demo", "Article, FAQPage"],
    ["How do I check claim status on Availity by API?", "Upgrade the existing Availity post with code", "HowTo"],
    ["Redox alternatives for small practice EHRs", "Narrow the existing Redox post to small practices", "Article"],
    ["Which EHRs do behavioral health practices use?", "Link the existing guide to a live connector for each EHR", "Article, Dataset"],
    ["How do I connect to NextGen?", "New page. 29 companies here name it and Tross does not list it", "FAQPage"],
    ["What does CMS 0057 F require in 2027?", "New page: who is covered and who is not", "FAQPage"],
    ["How much does an EHR integration cost to build?", "New page using the model on the Markets page", "Article, Dataset"]
  ],
  founders: [
    { who: "CEO (Padam Kataria)", lane: "What buyers are asking for", posts: ["The EHRs health AI companies ask for most, counted.", "One integration is manageable. A dozen is a full time job.", "What billing leaders in Chennai told us about portals."], src: ["faq", "ev_hbmaint"] },
    { who: "CTO (Meet Shah)", lane: "What breaks and how it is fixed", posts: ["A portal changed on a Tuesday. Here is the repair.", "Why every write waits for a person.", "What on premises changed in our design."], src: ["mcp", "sep"] }
  ],
  postTemplate: "**[System] is live.** You can now [read action] and [write action] in [system] through Tross. It took [days] from request to live. First used by [customer or type of customer] to [job done]. Docs: [link]. Which system should be next?",

  /* What runs by itself and what a person does. */
  sweeps: [
    { n: "Integration roles on company job boards", what: "Reads the public job boards of the accounts that have one.", freq: "Daily", auto: true, links: [["Example board", "https://jobs.ashbyhq.com/duet"]], example: ["Duet has had an integration engineer role open since July.", "a_duet_job"], recipe: "Open the post and copy the systems it names. They go in the first line of the message." },
    { n: "Hacker News hiring thread", what: "Health companies that mention integrations in the monthly thread.", freq: "Daily", auto: true, links: [["Hacker News jobs threads", "https://news.ycombinator.com/submitted?id=whoishiring"]], recipe: "New names land in the New prospects tab. Check the site, then add the account." },
    { n: "New YC healthcare companies", what: "New companies that touch EHRs, claims or scheduling.", freq: "Daily", auto: true, links: [["YC healthcare", "https://www.ycombinator.com/companies?industry=Healthcare"]], recipe: "Read the one line description. If it writes to a provider's system, it is tier 3." },
    { n: "Integration pages", what: "Looks for coming soon, on request and new systems on accounts' own pages.", freq: "Weekly", auto: true, links: [["Example page", "https://www.relatient.com/modmed-ehr-dash-integration/"]], example: ["Relatient marks parts of its ModMed integration as coming soon.", "a_relatient_gap"], recipe: "Quote the page in one short line. Do not call it a weakness." },
    { n: "LinkedIn job search", what: "Integration roles outside the companies we track.", freq: "Weekly", auto: true, links: [["EHR integration engineer", "https://www.linkedin.com/jobs/search/?keywords=%22EHR%20integration%20engineer%22&f_TPR=r604800"], ["Interoperability engineer", "https://www.linkedin.com/jobs/search/?keywords=%22interoperability%20engineer%22%20healthcare&f_TPR=r604800"], ["Forward deployed, healthcare", "https://www.linkedin.com/jobs/search/?keywords=%22forward%20deployed%20engineer%22%20healthcare&f_TPR=r604800"]], recipe: "Read the full post, not the title. Skip hospitals and staffing agencies." },
    { n: "Portal work hiring in India", what: "Billing companies with five or more claim status, eligibility or prior authorization openings.", freq: "Weekly", auto: true, links: [["AR caller, Noida", "https://www.naukri.com/ar-caller-jobs-in-noida"], ["AR caller, Gurugram", "https://www.naukri.com/ar-caller-jobs-in-gurgaon"], ["AR caller, Chennai", "https://www.naukri.com/ar-caller-jobs-in-chennai"], ["Prior authorization", "https://www.naukri.com/prior-authorization-jobs"]], recipe: "Count openings for each employer. Five or more means the work is done by hand at volume." },
    { n: "Which EHR a new customer runs", what: "Clinics link to a patient portal, and the link often gives the EHR away.", freq: "On every new customer signal", auto: false, links: [["Search for a portal link", "https://www.google.com/search?q=%22patient+portal%22+clinic+site%3Aportal.athenahealth.com"]], recipe: "Open the new customer's website and hover over Patient Portal. An athenahealth, healow or NextGen address names the system. Use it in play 3." },
    { n: "People who own integrations", what: "Find the champion and the signer by title.", freq: "Before every first touch", auto: false, links: [["Head of integrations", "https://www.linkedin.com/search/results/people/?keywords=%22head%20of%20integrations%22%20health"], ["Head of automation, billing", "https://www.linkedin.com/search/results/people/?keywords=%22head%20of%20automation%22%20revenue%20cycle"]], recipe: "Search the company name with a title from the committee list. Keep names in the CRM, not on this site." },
    { n: "Lost deals and support tickets", what: "The best source of the next connector, and only Tross can see it.", freq: "Weekly", auto: false, links: [["Any system page", "#any-system"]], recipe: "Log every system a buyer asked for. Two requests in a month is a roadmap item." }
  ],
  sweepNote: "LinkedIn and Reddit searches run through Apify's Google search service. The other automatic sweeps use free public feeds. When a source is out of quota, the source list on this page says so."
});
