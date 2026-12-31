/* The daily run. Every collector is isolated: one source failing never stops the others,
   and a failed source keeps its last good data with an honest status on the site.
   What runs, and how headlines are read, is set in pipeline/config.mjs. Nothing here knows the company. */
import * as util from "./lib/util.mjs";
import { collectNews } from "./collectors/news.mjs";
import { collectEvents, collectClaims } from "./collectors/pages.mjs";
import { collectJobs } from "./collectors/jobs.mjs";
import { collectWages } from "./collectors/wages.mjs";
import { collectPermits } from "./collectors/permits.mjs";
import { collectFederal } from "./collectors/federal.mjs";

const { loadSite, readJson, writeJson, isoDay, report } = util;
/* The template repo itself never runs: its site/ only shows the worked example. */
if ((await import("node:fs")).existsSync(new URL("../site/data/.template", import.meta.url))) { console.log("Template repo: nothing to run. Start an engine with node tools/new-engine.mjs."); process.exit(0); }
const C = (await import("./config.mjs")).default;
const STATE = "data/state.json";
const LIVE = "site/data/live.json";

const { G } = loadSite();
const ORG = (G.meta && (G.meta.orgShort || G.meta.org)) || "Company";
const today = isoDay();
const state = readJson(STATE, { seen: {}, pages: {}, history: [] });
state.seen = state.seen || {};
const prev = readJson(LIVE, null);
const started = Date.now();
const log = (...a) => console.log(new Date().toISOString().slice(11, 19), ...a);
const P = C.packs || {};
const none = id => Promise.resolve({ rep: null, skipped: id });
const guard = (id, name, p) => p.catch(e => { const rep = report(id, name, "collector", "", "Daily"); rep.status = "failed"; rep.note = String(e && e.message || e).slice(0, 160); return { rep, failed: true }; });
const say = (label, r) => { (r.reps || [r.rep]).filter(Boolean).forEach(x => log((label || x.id) + ":", x.status, x.note)); return r; };

log("run start", today, "for", ORG);
const custom = (C.custom || []).map(c => guard(c.id, c.name || c.id, Promise.resolve().then(() => c.run({ G, C, util, state, today }))).then(r => say(c.id, r)));
const [newsR, eventsR, claimsR, jobsR, geoR, permitsR, fedR, ...customR] = await Promise.all([
  C.news && (C.news.queries || []).length + (C.news.perAccount === false ? 0 : 1) ? guard("news", "News scan", collectNews(G, C)).then(r => say("news", r)) : none("news"),
  guard("events", "Event page watch", collectEvents(G, state, today)).then(r => say("events", r)),
  C.claims && C.claims.url ? guard("claims", ORG + " public claims", collectClaims(C, state, today, ORG)).then(r => say("claims", r)) : none("claims"),
  C.jobs && (C.jobs.boards || []).length ? guard("jobs", "Hiring signals", collectJobs(G, C)).then(r => say("jobs", r)) : none("jobs"),
  P.bls ? guard("bls", "BLS wage survey", collectWages(G, C)).then(r => say("bls", r)) : none("bls"),
  P.permits ? guard("permits", "Building permits", collectPermits(C)).then(r => say(null, r)) : none("permits"),
  P.usaspending ? guard("fed", "Federal subcontracts", collectFederal(G, C)).then(r => say("fed", r)) : none("fed"),
  ...custom
]);

/* First-seen dates are what make "new today" honest across runs. */
const stamp = id => (state.seen[id] = state.seen[id] || today);
const firstRun = !prev;
const failed = r => !r || r.failed || (r.rep && r.rep.status === "failed");

const news = failed(newsR) ? (prev?.signals || []).filter(s => s.from !== "jobs" && s.from !== "custom") : (newsR.items || []).map(i => ({ ...i, firstSeen: stamp("n:" + i.id) }));
const extraSignals = [];
const projects = [];
const permitReps = (permitsR.reps || []);
if (permitReps.length) {
  if (permitReps.every(r => r.status === "failed")) projects.push(...(prev?.projects || []).filter(p => p.from !== "custom"));
  else projects.push(...(permitsR.projects || []).map(p => ({ ...p, firstSeen: stamp("p:" + p.id) })));
}
customR.forEach((r, i) => {
  const id = (C.custom[i] || {}).id || "custom";
  if (failed(r)) { (prev?.signals || []).filter(s => s.from === id).forEach(s => extraSignals.push(s)); return; }
  (r.signals || []).forEach(s => extraSignals.push({ ...s, from: id, id: s.id || util.hash(id + s.title), entities: s.entities || [], firstSeen: stamp("c:" + (s.id || util.hash(id + s.title))) }));
  (r.projects || []).forEach(p => projects.push({ ...p, from: id, firstSeen: stamp("p:" + p.id) }));
});
projects.sort((a, b) => (b.cost || 0) - (a.cost || 0));

/* Hiring: one item per account that is hiring for the roles that matter. */
const J = C.jobs || {};
const jobHits = failed(jobsR) ? prev?.jobs?.hits || {} : jobsR.hits || {};
const jobKind = J.kind || "hiring";
const byId = Object.fromEntries(G.accounts.map(a => [a.id, a]));
Object.entries(jobHits).forEach(([acct, x]) => {
  const a = byId[acct];
  if (!a) return;
  extraSignals.push({ id: util.hash("j:" + acct + x.n), kind: jobKind, from: "jobs", title: a.n + " has " + x.n + " open " + (x.n === 1 ? "role" : "roles") + (J.what ? " in " + J.what : "") + ": " + x.titles.slice(0, 3).join(", "), source: (x.source || "Job board").replace(/^\w/, c => c.toUpperCase()), url: x.url, date: x.date || today, entities: [acct], st: a.st, firstSeen: stamp("j:" + acct + ":" + x.n) });
});

const signals = [...extraSignals, ...news].sort((a, b) => (b.date || "").localeCompare(a.date || "")).slice(0, C.maxSignals || 260);

/* Only a headline that names the company becomes an account signal. */
const fallbackKind = (C.news && C.news.fallbackKind) || "mention";
const ruleKinds = new Set(((C.news && C.news.rules) || []).map(r => r.kind).filter(k => k !== "skip"));
const accountKinds = new Set(C.accountKinds || [...ruleKinds, jobKind].filter(k => k !== fallbackKind && !(C.marketOnly || []).includes(k)));
const accountSignals = {};
const push = (id, x) => (accountSignals[id] = accountSignals[id] || []).push(x);
signals.forEach(s => {
  if (!accountKinds.has(s.kind)) return;
  (s.entities || []).filter(e => byId[e]).forEach(id => push(id, { k: s.kind, title: s.title, url: s.url, source: s.source, date: s.date, firstSeen: s.firstSeen }));
});

/* A named federal subaward is a structured record, so it counts as a signal directly. */
const money = n => "$" + (n >= 1e6 ? (n / 1e6).toFixed(n >= 1e7 ? 1 : 2) + "M" : Math.round(n / 1e3) + "K");
let federal;
if (P.usaspending) {
  const fedMatches = failed(fedR) ? prev?.federal?.matches || {} : fedR.matches || {};
  const discovered = (failed(fedR) ? prev?.federal?.discovered || [] : fedR.discovered || []).map(d => ({ ...d, firstSeen: stamp("d:" + d.name) }));
  Object.entries(fedMatches).forEach(([id, hits]) => hits.forEach(h => push(id, {
    k: "fed", title: money(h.amount) + " federal subaward from " + h.prime + (h.desc ? ": " + h.desc.toLowerCase() : ""),
    url: h.url, source: "USAspending.gov", date: h.date, firstSeen: stamp("f:" + id + h.date + h.amount), agency: h.agency, amount: h.amount
  })));
  federal = { matches: fedMatches, discovered };
}
Object.values(accountSignals).forEach(list => list.sort((a, b) => (b.date || "").localeCompare(a.date || "")));

const isNew = x => x.firstSeen === today && !firstRun;
const sources = [newsR, ...(permitReps.length ? [{ reps: permitReps }] : []), fedR, geoR, jobsR, eventsR, claimsR, ...customR]
  .flatMap(r => (r && r.reps) || (r && r.rep ? [r.rep] : [])).filter(Boolean);
const discovered = federal ? federal.discovered : [];
const delayKinds = C.delayKinds || ["delay"];
const kinds = {};
signals.forEach(s => { kinds[s.kind] = (kinds[s.kind] || 0) + 1; });
const counts = {
  sources: sources.length,
  sourcesOk: sources.filter(s => s.status === "ok" || s.status === "partial").length,
  signals: signals.length,
  newSignals: signals.filter(isNew).length,
  projects: projects.length,
  newProjects: projects.filter(isNew).length,
  projectValue: projects.reduce((s, p) => s + (p.cost || 0), 0),
  delays: signals.filter(s => delayKinds.includes(s.kind)).length,
  dataCenters: projects.filter(p => p.kind === "dc").length,
  accountsWithLive: Object.keys(accountSignals).length,
  hiring: Object.keys(jobHits).length,
  discovered: discovered.length,
  newDiscovered: discovered.filter(isNew).length,
  kinds
};
Object.entries(C.counts || {}).forEach(([k, fn]) => { try { counts[k] = fn({ signals, projects, accountSignals, discovered, jobs: jobHits, G }); } catch { counts[k] = 0; } });

state.history = [...(state.history || []).filter(h => h.date !== today), { date: today, ...counts, kinds: undefined }].slice(-120);

const geo = geoR && geoR.geo ? geoR.geo : P.bls ? prev?.geo || null : null;
const live = {
  generatedAt: new Date().toISOString(),
  runDay: today,
  durationSec: Math.round((Date.now() - started) / 1000),
  firstRun,
  counts,
  sources,
  geo: geo || undefined,
  signals,
  accountSignals,
  projects,
  federal,
  jobs: J.boards && J.boards.length ? { hits: jobHits, boards: (jobsR && jobsR.boards) || prev?.jobs?.boards || {} } : undefined,
  events: eventsR.events || prev?.events || {},
  claims: claimsR.claims || prev?.claims || null,
  claimsChangedAt: claimsR.changedAt || prev?.claimsChangedAt || null,
  history: state.history
};

writeJson(LIVE, live, false);
writeJson(STATE, state);
log("run done in", live.durationSec + "s", JSON.stringify({ ...counts, kinds: undefined }));
if (sources.length && sources.every(s => s.status === "failed")) { console.error("every source failed"); process.exit(1); }
