/* What the custom collectors share: tying a company name, domain or LinkedIn page to an account, the weekly and
   monthly gates, carrying the last good result forward on days a collector does not run, and the New prospect shape. */
import { hash } from "../lib/util.mjs";
import { serp } from "../lib/apify.mjs";

export const HEALTH = /\b(health\w*|clinic\w*|patients?|EHRs?|EMRs?|payers?|providers?|RCM|dental|behavioral)\b/i;
const LEGAL = /\b(inc|llc|ltd|limited|pvt|private|corp|corporation|co|company|technologies|technology|labs?)\b\.?/g;
export const norm = s => String(s || "").toLowerCase().replace(/&/g, " and ").replace(LEGAL, " ").replace(/\.(ai|com|io|health|co)\b/g, " ").replace(/[^a-z0-9]+/g, " ").trim();
export const domainOf = u => { try { return new URL(/^https?:/.test(u) ? u : "https://" + u).hostname.replace(/^www\./, "").toLowerCase(); } catch { return ""; } };
const liSlug = u => (String(u || "").match(/linkedin\.com\/company\/([^/?#]+)/i) || [])[1]?.toLowerCase() || "";

/* resolve({ name, url, linkedin }) returns the account, or null. Domain first, then LinkedIn, then an exact name. */
export function resolver(G) {
  const byDomain = {}, byLi = {}, byName = {};
  G.accounts.forEach(a => {
    if (a.domain) byDomain[a.domain.toLowerCase()] = a;
    if (a.linkedin) byLi[liSlug(a.linkedin)] = a;
    [a.n, ...(a.aliases || [])].forEach(n => { const k = norm(n); if (k.length >= 3) byName[k] = a; });
  });
  return ({ name, url, linkedin } = {}) => {
    const d = domainOf(url || "");
    if (d && !/linkedin|naukri|indeed|ycombinator|news\.google|reddit/.test(d)) {
      const hit = byDomain[d] || byDomain[d.split(".").slice(-2).join(".")];
      if (hit) return hit;
    }
    const s = liSlug(linkedin || url);
    if (s && byLi[s]) return byLi[s];
    return byName[norm(name)] || null;
  };
}

/* Weekly and monthly collectors run when their last success is old enough; a failed run retries the next day. */
export const due = (state, id, days, today) => { const last = (state.gate || {})[id]; return !last || (Date.parse(today) - Date.parse(last)) / 864e5 >= days; };
export const uniq = list => [...new Map((list || []).map(p => [p.id, p])).values()];
export function keep(state, id, today, out) {
  out.projects = uniq(out.projects);
  (state.gate = state.gate || {})[id] = today;
  (state.out = state.out || {})[id] = { day: today, signals: out.signals || [], projects: out.projects || [] };
  return out;
}
/* On a day off, or when a source is unavailable, show the last good result with an honest note. */
export function carry(state, id, rep, status, note) {
  const o = (state.out || {})[id];
  rep.status = status;
  rep.note = note + (o ? " Showing the read of " + o.day + "." : "");
  rep.items = o ? o.signals.length + o.projects.length : 0;
  return { rep, signals: o ? o.signals : [], projects: o ? o.projects : [] };
}

/* Run async tasks n at a time, so a weekly Apify sweep fits inside the 30 minute Actions job. */
export async function pool(tasks, n) {
  const out = [], queue = tasks.map((t, i) => [t, i]);
  await Promise.all(Array.from({ length: n }, async () => { while (queue.length) { const [t, i] = queue.shift(); out[i] = await t(); } }));
  return out;
}

const TIER = { t1: "Tier 1 guess", t2: "Tier 2 guess", t3: "Tier 3 guess", side: "Side lane guess" };
export const guessTier = text => /\b(RCM|revenue cycle|billing|claims?|denials?|eligibility|prior auth\w*|AR caller|AR follow)\b/i.test(text) ? "t2"
  : /\b(EHR|EMR|practices?|clinics?|scribe|scheduling|intake|referrals?|front office|voice)\b/i.test(text) ? "t1" : "t3";
export const prospect = ({ name, tier, desc, url, date, domain, signal }) =>
  ({ id: hash("new:" + norm(name)), kind: "new", market: TIER[tier] || TIER.t3, tierGuess: tier, holder: name, desc, url, date, domain: domain || "", signal });
export const sig = (kind, a, title, url, date, source) => ({ id: hash(kind + ":" + (a ? a.id : "") + ":" + title), kind, title, source, url, date, entities: a ? [a.id] : [], st: a ? a.st : undefined });

/* Run a list of Google searches, two at a time. Stops at the first skip: a used-up quota will not come back mid-run. */
export async function searchAll(queries, { when, country, state, C }) {
  const items = [];
  let spent = 0, failed = 0, skipped = null, error = "";
  await pool(queries.map(q => async () => {
    if (skipped) return;
    const r = await serp(q, { when, country, state, capUsd: C.apify.monthlyCapUsd });
    if (r.skipped) { skipped = r.skipped; return; }
    if (r.error) { failed++; error = r.error; }
    spent += r.costUsd || 0;
    r.items.forEach(x => items.push({ ...x, q }));
  }), 2);
  return { items: [...new Map(items.map(x => [x.url, x])).values()], spent, failed, skipped, error, asked: queries.length };
}

/* Job pages put the role and the company in the page title, each site in its own order. */
export function readJobTitle({ title, url }) {
  const t = title.replace(/\s*[|·].*$/, "").replace(/\s+-\s+LinkedIn$/i, "").trim();
  const m = /linkedin\.com/.test(url) ? t.match(/^(?<co>.{2,60}?) (?:is )?hiring (?<role>.{3,100}?)(?: in [A-Z].*)?$/i)
    : /ashbyhq\.com/.test(url) ? t.match(/^(?<role>.{3,100}?) @ (?<co>.{2,60})$/)
    : /greenhouse\.io/.test(url) ? t.match(/^Job Application for (?<role>.{3,100}?) at (?<co>.{2,60})$/i)
    : /lever\.co/.test(url) ? t.match(/^(?<co>.{2,60}?) - (?<role>.{3,100})$/) : null;
  return m && !/\.\.\.$|…$/.test(m.groups.co) ? { company: m.groups.co.trim(), role: m.groups.role.trim() } : null;
}
