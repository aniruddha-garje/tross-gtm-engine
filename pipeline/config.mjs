/* What the daily run reads for the Tross engine, and how a headline, a job post or a page becomes a signal.
   Boards and aliases come from the accounts file, so adding an account there is enough. */
import fs from "node:fs";
import { loadSite, isoDay } from "./lib/util.mjs";
import connectors from "./custom/connector-watch.mjs";
import hn from "./custom/hn-hiring.mjs";
import yc from "./custom/yc-new.mjs";
import docs from "./custom/docs-watch.mjs";
import jobsWeekly from "./custom/jobs-weekly.mjs";
import rcm from "./custom/rcm-hiring.mjs";
import chatter from "./custom/chatter.mjs";
import { warmTrail, marketplaces } from "./custom/page-trail.mjs";

const { G } = loadSite();
const inScope = G.accounts.filter(a => a.tier !== "excl");

const FUNDING = /\b(raises?|raised|nabs?|secures?|closes?|lands?|scores?|snags?|bags?)\b.*(\$|€|£|\bmillion\b|\bseries [a-e]\b|\bseed\b|\bround\b|\bfunding\b)|\b(series [a-e]|seed round|funding round)\b/i;
const CUSTOMER = /\b(selects?|chooses?|picks?|adopts?|deploys?|taps|goes live|implements?|partners? with|partnership|teams? up|rolls? out .* (with|across)|expands? .* (with|across|to))\b/i;
const LAUNCH = /\b(launch(es|ed)?|unveils?|introduces?|debuts?|releases?|acquires?|acquired|acquisition)\b/i;
const RULE = /\b(CMS|ONC|ASTP|HHS|TEFCA|information blocking|prior authorization (api|rule|reform)|interoperability rule|HTI-\d|state law)\b/i;
const RIVAL = /\b(Asteroid( Integrate)?|LQpay|Redox|Stedi|Health Gorilla|Particle Health|Zus Health|1upHealth|CloudCruise|Metriport|Anchor Browser|Browserbase)\b/;
const NOISE = /\b(shares?|stock|nasdaq|nyse|price target|target price|quarterly results|q[1-4] results|market size|market report|cagr|obituary|lawsuit|awards?|honoree|training|(facility|therapy) dog)\b/i;

/* Integration roles, in either word order. Wider than the brief's pattern, which missed "Engineer, Integrations". */
const ROLE = /\b(integrations?|interoperab\w*|interfaces?|implementation|forward[ -]deployed|solutions)\b.*\b(engineer\w*|developer|architect|analyst|lead|specialist)\b|\b(engineer\w*|developer|architect|head|director|manager|lead)\b.*\b(integrations?|interoperab\w*|forward[ -]deployed)\b|\bHL7\b|\bFHIR\b|\bEHR\b|\bEMR\b|\bRPA\b|browser automation|playwright|selenium|puppeteer|payer portal|availity|redox|mirth/i;

/* ---- the call rule: a need and a deadline in the same 90 days, on a system Tross has live ---- */
const NEED = ["hiring_integ", "ehr_gap", "rcm_volume", "pain_post"], URGENT = ["new_customer", "funding", "yc_new", "launch_exec"];
const days = d => (Date.now() - Date.parse(d)) / 864e5;
const tracked = (kind, accountSignals) => inScope.filter(a => a.sig.includes(kind) || (accountSignals[a.id] || []).some(s => s.k === kind)).length;
const csv = v => { const t = String(v ?? ""); return /[",\n]/.test(t) ? '"' + t.replace(/"/g, '""') + '"' : t; };

export default {
  locale: { hl: "en-US", gl: "US", ceid: "US:en" },

  news: {
    windowDays: 120,
    queries: [
      { q: '"health AI" OR "healthcare AI" raises "Series A" OR seed when:30d', lens: "funding" },
      { q: '"EHR integration" OR "EHR API" when:30d', lens: "market" },
      { q: 'eClinicalWorks OR athenahealth "partner" API AI when:30d', lens: "market" },
      { q: 'Epic "third party" OR "API access" EHR vendors when:30d', lens: "market" },
      { q: '"prior authorization" API CMS when:30d', lens: "rule" },
      { q: '"information blocking" OR "HTI-5" OR TEFCA when:30d', lens: "rule" },
      { q: 'Availity API OR partnership when:60d', lens: "market" },
      { q: '"Asteroid" "payer portals" OR "browser agents" healthcare when:90d', lens: "competitor" },
      { q: 'LQpay OR "Health Gorilla" OR "Particle Health" OR "Zus Health" when:90d', lens: "competitor" },
      { q: 'Redox healthcare interoperability when:90d', lens: "competitor" },
      { q: 'Stedi clearinghouse when:90d', lens: "competitor" }
    ],
    exclude: null,
    rules: [
      { kind: "skip", all: [/\bTross\b/i] },
      { kind: "launch_exec", all: [/\b(adds|appoints?|names?|hires?|welcomes?|taps)\b.*\b(veterans?|chief|ceo|cto|coo|cpo|cro|cfo|president|vp|head of)\b/i], not: [NOISE], needs: "named", fallthrough: true },
      { kind: "funding", all: [FUNDING], not: [NOISE], needs: "named", fallthrough: true },
      { kind: "new_customer", all: [CUSTOMER], not: [NOISE], needs: "named", fallthrough: true },
      { kind: "launch_exec", all: [LAUNCH], not: [NOISE], needs: "named", fallthrough: true },
      { kind: "competitor", all: [RIVAL, /\b(raises?|launch\w*|partner\w*|expands?|adds|acquires?|acquisition|integrat\w*|interoperability|unveils?|introduces?|selects?|joins?|api|funding|customers?)\b/i], not: [NOISE], lens: "competitor" },
      { kind: "rule", all: [RULE], not: [NOISE], lens: ["rule", "market"] }
    ],
    fallbackKind: "mention",
    perAccount: true,
    skipTiers: ["excl"],
    /* Names that are also common words or other companies: the headline must read as healthcare to count. */
    ambiguous: ["Duet", "Freed", "Mend", "Hubble", "Adonis", "Luma Health", "Artera", "Substrate", "Taiga", "Wisdom", "Confido", "Eleos", "Overjet", "Taxo", "Plutus", "Cesara", "Mendelia", "Framewise", "Janeen", "Droidal", "Altais", "Pelica", "Beacon Health", "Insight Health", "Linear Health", "Kairos Health", "Altair Health", "Prosper AI", "Shasta Health", "Suki", "Squad Health", "Claim Health", "Clicks Health", "Candid Health", "Charta Health", "Valerie Health", "Talkie.ai", "Avoca Systems", "Collectly", "Twofold", "Tennr", "Ascertain", "Relatient", "Vocca", "Pomelo Care", "Infinx", "Cosentus"],
    context: /\b(health\w*|medical|clinic\w*|patients?|physicians?|doctors?|dental|dentists?|EHRs?|EMRs?|payers?|payors?|providers?|RCM|revenue cycle|billing|claims|scribes?|prior auth\w*|hospitals?|telehealth|practices)\b/i,
    aliases: Object.fromEntries(G.accounts.filter(a => (a.aliases || []).length).map(a => [a.id, a.aliases]))
  },

  /* Exactly the signal library. Everything else stays market news and never touches a score. */
  accountKinds: G.signals.map(s => s.k),
  delayKinds: [],

  claims: {
    url: "https://ontross.com/integrations",
    checks: [["22 integrations", /\b22 integrations\b/i], ["398 operations", /\b398 operations\b/i],
      ...["Athena", "Availity", "CoverMyMeds", "Dentrix Ascend", "DHCS", "DSN Atlas", "eClinicalWorks", "Elation", "EyeMed", "EZDerm", "Glace", "Health Net", "MEDENT", "MedPoint", "Netsmart", "Pear", "Preferred IPA", "TherapyNotes", "UnitedHealthcare", "Zedmed"].map(n => [n + " listed", new RegExp("\\b" + n, "i")])]
  },

  jobs: {
    kind: "hiring_integ", match: ROLE, min: 1, what: "integration or deployment work",
    boards: inScope.filter(a => a.board).map(a => { const [ats, token] = a.board.split(":"); return { acct: a.id, ats, token }; })
  },

  packs: { bls: { primary: "151252" } },
  apify: { monthlyCapUsd: 15 },

  warmPages: [
    { url: "https://asteroid.ai/", label: "Asteroid's home page" },
    { url: "https://cloudcruise.com/", label: "CloudCruise's home page" },
    { url: "https://www.stedi.com/customers", label: "Stedi's customers page" },
    { url: "https://www.metriport.com/customers", label: "Metriport's customers page" }
  ],
  marketplacePages: [
    { url: "https://www.elationhealth.com/integrations/", label: "Elation's integrations page" },
    { url: "https://modmed.my.site.com/synapsysmarketplace/s/", label: "ModMed's marketplace" },
    { url: "https://www.opendental.com/site/programbridges.html", label: "Open Dental's program bridges page" }
  ],

  custom: [connectors, hn, yc, docs, jobsWeekly, rcm, chatter, warmTrail, marketplaces],

  counts: {
    hiringNow: ({ accountSignals }) => tracked("hiring_integ", accountSignals),
    gapsOpen: ({ accountSignals }) => tracked("ehr_gap", accountSignals),
    rcmEmployers: ({ projects, accountSignals }) => projects.filter(p => p.signal === "rcm_volume").length + tracked("rcm_volume", accountSignals),
    connectorMatches: () => inScope.filter(a => a.overlap >= 1).length,

    /* Also adds a "call" item to each account that meets the rule, and a "fit" item to each one that lacks a need, a
       deadline or both. Those items light the "Call this week" and "Fit only" chips on the site. */
    callThisWeek: ({ accountSignals }) => inScope.filter(a => {
      const fromFile = Object.entries(a.dated).map(([k, date]) => ({ k, date, title: (a.ev.find(e => e[0] === k) || [])[1], src: (a.ev.find(e => e[0] === k) || [])[2] }));
      /* A dated line in the accounts file was read by a person, so it wins over a later headline on the same event. */
      const all = fromFile.concat(accountSignals[a.id] || []).filter(s => s.date && days(s.date) <= 120);
      const pick = (ks, max) => all.filter(s => ks.includes(s.k) && days(s.date) <= max).sort((x, y) => (fromFile.includes(y) - fromFile.includes(x)) || y.date.localeCompare(x.date))[0];
      const link = s => s.url || (G.sources[s.src] || [])[1] || "https://" + a.domain;
      const add = item => (accountSignals[a.id] = accountSignals[a.id] || []).unshift({ source: "Call rule", ...item });
      const need = pick(NEED, 90), urgent = pick(URGENT, 90), anyNeed = pick(NEED, 120), anyUrgent = pick(URGENT, 120);
      if (a.overlap >= 1 && need && urgent) {
        add({ k: "call", title: "Need: " + (need.title || need.k) + " Deadline: " + (urgent.title || urgent.k), url: link(urgent), date: urgent.date });
        return true;
      }
      if (!anyNeed || !anyUrgent) add({ k: "fit", title: anyNeed ? "Shows a need. No deadline seen yet" : anyUrgent ? "Has a deadline. No need seen yet" : "No dated reason to call yet", url: link(anyNeed || anyUrgent || {}), date: (anyNeed || anyUrgent || {}).date || isoDay() });
      return false;
    }).length,

    /* Also writes site/data/discovered.csv, the list a person works through to promote names to accounts. */
    newProspects: ({ projects }) => {
      const rows = projects.filter(p => p.kind === "new");
      const head = ["domain", "company", "tier_guess", "signal", "evidence", "source_url", "first_seen"];
      fs.writeFileSync(new URL("../site/data/discovered.csv", import.meta.url), [head, ...rows.map(p => [p.domain, p.holder, p.tierGuess, p.signal, p.desc, p.url, p.firstSeen])].map(r => r.map(csv).join(",")).join("\n") + "\n");
      return rows.length;
    }
  }
};
