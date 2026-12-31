/* RCM hiring in India (weekly). Google searches over LinkedIn India job pages, through Apify's Google SERP proxy, for the
   roles that work payer portals by hand, in the cities where US billing work is delivered. Posts are kept in state for
   30 days and counted per employer: 5 or more gives rcm_volume on an account, or a Tier 2 New prospect for anyone else. */
import { resolver, prospect, sig, due, keep, carry, norm, searchAll, readJobTitle } from "./shared.mjs";

const ROLES = ['"AR caller"', '"AR follow up"', '"claim status"', '"eligibility verification"', '"prior authorization"', '"denial management"'];
const CITIES = ["Noida", "Gurugram", "Delhi", "Chennai", "Hyderabad", "Bengaluru", "Mohali", "Coimbatore"];
const AGENCY = /\b(consult\w*|staffing|recruit\w*|placements?|manpower|talent|hr|jobs?)\b/i;

export default {
  id: "rcm",
  name: "RCM hiring in India",
  async run({ G, C, util, state, today }) {
    const rep = util.report("rcm", "Portal work hiring in India (Google through Apify, weekly)", "search", "https://www.naukri.com/ar-calling-jobs", "Weekly");
    if (!due(state, "rcm", 7, today)) return carry(state, "rcm", rep, "ok", "Weekly.");
    const r = await searchAll(ROLES.flatMap(q => CITIES.map(c => "site:in.linkedin.com/jobs/view " + q + " " + c)), { when: "w", country: "in", state, C });
    if (r.skipped) return carry(state, "rcm", rep, "skipped", "Skipped: " + r.skipped + ".");
    if (r.failed === r.asked) return carry(state, "rcm", rep, "failed", r.error + ".");
    const posts = (state.rcm = state.rcm || { posts: {} }).posts;
    r.items.forEach(x => { const j = readJobTitle(x); if (j && !AGENCY.test(j.company)) posts[x.url] = { e: j.company, t: j.role, d: today }; });
    Object.keys(posts).forEach(u => { if ((Date.parse(today) - Date.parse(posts[u].d)) / 864e5 > 30) delete posts[u]; });
    const by = {};
    Object.entries(posts).forEach(([url, p]) => { const k = norm(p.e); (by[k] = by[k] || { name: p.e, list: [] }).list.push({ ...p, url }); });
    const resolve = resolver(G), signals = [], projects = [];
    Object.values(by).filter(e => e.list.length >= 5).forEach(e => {
      const line = e.list.length + " portal work posts in 30 days (" + [...new Set(e.list.map(p => p.t))].slice(0, 3).join(", ") + ")";
      const last = e.list.map(p => p.d).sort().pop(), a = resolve({ name: e.name });
      if (a) signals.push(sig("rcm_volume", a, a.n + ": " + line, e.list[0].url, last, "LinkedIn India"));
      else projects.push(prospect({ name: e.name, tier: "t2", desc: line, url: e.list[0].url, date: last, signal: "rcm_volume" }));
    });
    rep.items = signals.length + projects.length;
    rep.status = r.failed ? "partial" : "ok";
    rep.note = r.asked + " searches" + (r.failed ? ", " + r.failed + " failed" : "") + ", " + Object.keys(posts).length + " posts from " + Object.keys(by).length + " employers in 30 days, " + rep.items + " with five or more. Apify $" + r.spent.toFixed(2) + " (estimated).";
    return keep(state, "rcm", today, { rep, signals, projects });
  }
};
