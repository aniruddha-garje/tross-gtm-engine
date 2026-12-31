/* Jobs weekly. Google searches over public LinkedIn, Ashby, Greenhouse and Lever job pages from the past week, through
   Apify's Google SERP proxy. The same role pattern as the job boards decides what counts. A known account gets
   hiring_integ; any other company becomes a New prospect for a person to check. */
import { resolver, prospect, sig, guessTier, due, keep, carry, searchAll, readJobTitle } from "./shared.mjs";

const ROLES = ['"EHR integration engineer"', '"interoperability engineer" healthcare', '"HL7" "FHIR" engineer', '"integration engineer" healthcare', '"forward deployed engineer" healthcare', '"implementation engineer" EHR', '"RPA developer" healthcare', '"integrations" engineer "eClinicalWorks" OR "athenahealth"'];
const SITES = ["site:linkedin.com/jobs/view", "(site:jobs.ashbyhq.com OR site:greenhouse.io OR site:jobs.lever.co)"];
const EMPLOYER_NOISE = /\b(hospital|health system|medical center|university|staffing|recruit\w*|consult\w*|talent|jobs?)\b/i;

export default {
  id: "jobsweekly",
  name: "Jobs weekly",
  async run({ G, C, util, state, today }) {
    const rep = util.report("jobsweekly", "LinkedIn and job board search (Google through Apify, weekly)", "search", "", "Weekly");
    if (!due(state, "jobsweekly", 7, today)) return carry(state, "jobsweekly", rep, "ok", "Weekly.");
    const r = await searchAll(SITES.flatMap(s => ROLES.map(q => s + " " + q)), { when: "w", state, C });
    if (r.skipped) return carry(state, "jobsweekly", rep, "skipped", "Skipped: " + r.skipped + ".");
    if (r.failed === r.asked) return carry(state, "jobsweekly", rep, "failed", r.error + ".");
    const resolve = resolver(G), signals = [], projects = [], per = {};
    r.items.forEach(x => {
      const j = readJobTitle(x);
      if (!j || !C.jobs.match.test(j.role)) return;
      const a = resolve({ name: j.company });
      if (a) (per[a.id] = per[a.id] || { a, list: [] }).list.push({ ...j, url: x.url });
      else if (!EMPLOYER_NOISE.test(j.company)) projects.push(prospect({ name: j.company, tier: guessTier(j.role + " " + x.q), desc: "Hiring: " + j.role, url: x.url, date: today, signal: "hiring_integ" }));
    });
    Object.values(per).forEach(({ a, list }) => signals.push(sig("hiring_integ", a, a.n + " is hiring: " + [...new Set(list.map(j => j.role))].slice(0, 3).join(", "), list[0].url, today, "Job search")));
    rep.items = signals.length + projects.length;
    rep.status = r.failed ? "partial" : "ok";
    rep.note = r.asked + " searches" + (r.failed ? ", " + r.failed + " failed" : "") + ", " + r.items.length + " job pages, " + signals.length + " tracked accounts, " + projects.length + " other companies. Apify $" + r.spent.toFixed(2) + " (estimated).";
    return keep(state, "jobsweekly", today, { rep, signals, projects });
  }
};
