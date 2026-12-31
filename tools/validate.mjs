#!/usr/bin/env node
/* Checks an engine's data before it is built or published. Errors block; warnings are worth reading.
   node tools/validate.mjs [--strict]   (--strict turns warnings into errors) */
import fs from "node:fs";
import { loadSite, exists, read, rel, args, log } from "./lib.mjs";

const A = args();
const errors = [], warns = [];
const err = (where, msg) => errors.push(where + ": " + msg);
const warn = (where, msg) => warns.push(where + ": " + msg);

let G, R, files;
try { ({ G, R, files } = loadSite()); } catch (e) { console.error("Could not load the data files: " + e.message); process.exit(1); }
if (!G) { console.error("site/data/research.js did not define window.GTM"); process.exit(1); }
const M = G.meta || {};
const has = (o, k) => o && o[k] !== undefined && o[k] !== null && o[k] !== "";
const arr = (x, where, min = 0) => { if (!Array.isArray(x)) { err(where, "should be a list"); return []; } if (x.length < min) warn(where, "has " + x.length + ", expected at least " + min); return x; };

/* ---------- meta ---------- */
["org", "slug", "title", "description", "preparedBy", "preparedFor"].forEach(k => { if (!has(M, k)) err("meta." + k, "missing"); });
if (M.slug && !/^[a-z0-9-]{2,40}$/.test(M.slug)) err("meta.slug", "use lowercase letters, digits and dashes");
if (!Array.isArray(M.unit) || M.unit.length !== 2) warn("meta.unit", 'set the noun for an account, e.g. ["contractor", "contractors"]');

/* ---------- sources ---------- */
const S = G.sources || {};
if (!Object.keys(S).length) err("sources", "no sources");
Object.entries(S).forEach(([id, s]) => {
  if (!Array.isArray(s) || s.length < 2) return err("sources." + id, "should be [title, url]");
  if (!/^https?:\/\//.test(s[1])) err("sources." + id, "url should start with https://");
  if (!s[0] || s[0].length < 4) warn("sources." + id, "title is too short to tell a reader where it is from");
});
const cited = new Set();
const cite = (ids, where) => [].concat(ids || []).forEach(id => { if (typeof id !== "string") return; cited.add(id); if (!S[id]) err(where, "cites unknown source " + id); });

/* ---------- geo and ROI ---------- */
const GEO = G.geo;
const geoCodes = new Set();
if (GEO) {
  if (!["us", "india", "list"].includes(GEO.type)) err("geo.type", 'use "us", "india" or "list"');
  arr(GEO.items, "geo.items", 3).forEach((w, i) => {
    if (!Array.isArray(w) || typeof w[0] !== "string" || typeof w[2] !== "number") err("geo.items[" + i + "]", "should be [code, name, value, smallSample?]");
    else geoCodes.add(w[0]);
  });
  if (typeof GEO.national !== "number") warn("geo.national", "missing: the national figure draws the reference line");
  if (!GEO.metric) warn("geo.metric", "missing: say what the number is");
  if (GEO.type === "list" && !G.regions) warn("regions", "a list geo should name its regions in GTM.regions { code: name }");
}
if (G.roi) {
  if (typeof G.roi.compute !== "function") err("roi.compute", "should be a function (v, F, roi) returning headline, verdict, rows");
  else {
    const F = { usd: v => "$" + Math.round(v), usd2: v => "$" + v.toFixed(2), num: v => String(Math.round(v)), money: v => "$" + Math.round(v), revFmt: v => "$" + v + "M", pct: v => v + "%", geo: v => String(v) };
    try {
      const v = Object.assign({}, G.roi.defaults || {});
      const p = (G.roi.presets || []).find(x => x.id === v.preset) || (G.roi.presets || [])[0];
      if (p) Object.assign(v, p.values || {}, p.wage !== undefined ? { wage: p.wage } : {}, p.burden !== undefined ? { burden: p.burden } : {});
      const r = G.roi.compute(v, F, G.roi);
      ["headline", "rows"].forEach(k => { if (!r || r[k] === undefined) err("roi.compute()", "result has no " + k); });
      if (r && r.verdict && (!r.verdict.title || !r.verdict.text)) err("roi.compute()", "verdict needs title and text");
      if (r && JSON.stringify(r).match(/NaN|undefined/)) err("roi.compute()", "result contains NaN or undefined at the default inputs");
      if (GEO && typeof G.roi.region === "function") {
        const rr = G.roi.compute(G.roi.region(v, GEO.items[0][2]), F, G.roi);
        if (!rr || !rr.regionRows) warn("roi.region", "the regional result has no regionRows for the map side panel");
      }
    } catch (e) { err("roi.compute()", "throws at the default inputs: " + e.message); }
  }
  (G.roi.presets || []).forEach((p, i) => { if (!p.id || !p.label) err("roi.presets[" + i + "]", "needs id and label"); cite(p.src, "roi.presets[" + i + "]"); });
  (G.roi.notes || []).forEach((n, i) => cite(n.slice(1), "roi.notes[" + i + "]"));
}

/* ---------- ICP, tiers, scoring ---------- */
const ICP = G.icp || {};
const tiers = arr(ICP.tiers, "icp.tiers", 2);
const T = {}; tiers.forEach(t => { if (!t.id) err("icp.tiers", "a tier has no id"); T[t.id] = t; });
const outbound = tiers.filter(t => t.outbound);
if (!outbound.length) err("icp.tiers", "mark at least one tier outbound: true");
if (outbound.length > 5) warn("icp.tiers", outbound.length + " outbound tiers is a lot for one page; 3 or 4 read best");
outbound.forEach(t => { if (!t.plain || !t.plain.tag || !t.plain.why || !t.plain.action) warn("icp.tiers." + t.id + ".plain", "needs label, tag, why and action for the tier cards"); });
const PLAYS = {}; (G.plays || []).forEach(p => { PLAYS[p.id] = p; });
tiers.forEach(t => { if (t.play && !PLAYS[t.play]) err("icp.tiers." + t.id, "play " + t.play + " is not in plays"); });
(ICP.questions || []).forEach((q, i) => { if (!T[q[2]]) err("icp.questions[" + i + "]", "routes to unknown tier " + q[2]); });
arr(ICP.committee, "icp.committee", 3);
if (!ICP.statement) warn("icp.statement", "missing");
(ICP.chain || []).forEach((c, i) => cite(c.src, "icp.chain[" + i + "]"));
if ((ICP.chain || []).length && !(ICP.chain || []).some(c => c.buyer)) warn("icp.chain", "mark the party that signs with buyer: true");

const SIG = {}; arr(G.signals, "signals", 5).forEach(x => { if (!x.k || !x.n || typeof x.w !== "number") err("signals", "each signal needs k, n and a numeric w"); SIG[x.k] = x; cite(x.src, "signals." + x.k); if (x.play && !PLAYS[x.play]) warn("signals." + x.k, "play " + x.play + " is not in plays"); });
(R.addSignals || []).forEach(x => { SIG[x.k] = x; });
const SC = G.scoring || {};
const factors = arr(SC.factors, "scoring.factors", 2);
const total = factors.reduce((t, f) => t + (f.max || 0), 0);
if (total !== 100) warn("scoring.factors", "max points add up to " + total + ", not 100");
const RULES = ["bands", "geo", "map", "flag", "signals"];
factors.forEach(f => {
  const r = f.rule || {};
  if (!f.k || !f.n || !f.max) err("scoring.factors", "each factor needs k, n and max");
  if (!RULES.includes(r.type)) err("scoring.factors." + f.k, "rule.type should be one of " + RULES.join(", "));
  if ((r.type === "bands" || r.type === "geo") && !Array.isArray(r.bands)) err("scoring.factors." + f.k, "rule.bands should be [[threshold, points], ...] from high to low");
  if (r.type === "geo" && !GEO) err("scoring.factors." + f.k, "a geo rule needs GTM.geo");
  if (r.type === "map" && !r.map) err("scoring.factors." + f.k, "rule.map is missing");
  Object.keys(r.signals || {}).forEach(k => { if (!SIG[k]) warn("scoring.factors." + f.k, "signal " + k + " is not in the signal library"); });
  const pts = [r.else, r.below, r.yes, r.no, ...(r.bands || []).map(b => b[1]), ...Object.values(r.map || {}), ...Object.values(r.signals || {}), ...(r.override || []).map(o => o.pts)].filter(x => typeof x === "number");
  if (r.type !== "signals" && pts.some(p => p > f.max)) err("scoring.factors." + f.k, "awards more than its max of " + f.max);
});
if (!factors.some(f => f.rule && f.rule.type === "signals")) warn("scoring.factors", "no signals factor: live signals will not move the score");
(SC.presets || []).forEach(p => factors.forEach(f => { if (p.w && p.w[f.k] === undefined) warn("scoring.presets." + p.k, "has no weight for " + f.k); }));

/* ---------- accounts ---------- */
const LISTS = G.lists || {};
const accts = arr(G.accounts, "accounts", 15);
const ids = new Set();
accts.forEach((a, i) => {
  const w = "accounts." + (a.id || i);
  if (!a.id || !a.n) err(w, "needs id and n");
  if (ids.has(a.id)) err(w, "duplicate id");
  ids.add(a.id);
  if (!T[a.tier]) err(w, "tier " + a.tier + " is not a tier");
  if (!a.st) warn(w, "no region code (st)");
  else if (GEO && geoCodes.size && !geoCodes.has(a.st) && GEO.type !== "list") warn(w, "region " + a.st + " has no value in geo.items, so it scores as unknown");
  (a.sig || []).forEach(k => { if (!SIG[k] && k !== "ranked") warn(w, "signal " + k + " is not in the signal library"); });
  if (!(a.ev || []).length && !a.list) warn(w, "no evidence: every account needs a sourced reason to be on the list");
  (a.ev || []).forEach((e, j) => { if (!Array.isArray(e) || typeof e[1] !== "string") err(w + ".ev[" + j + "]", "should be [signal or null, text, ...sourceIds]"); else cite(e.slice(2), w + ".ev[" + j + "]"); });
  if (a.list && !LISTS[a.list]) err(w, "list " + a.list + " is not in lists");
  if (a.seg && G.segs && !G.segs[a.seg]) warn(w, "segment " + a.seg + " is not in segs");
});
const outN = accts.filter(a => T[a.tier] && T[a.tier].outbound).length;
if (outN < 10) warn("accounts", "only " + outN + " accounts are in outbound tiers");
Object.entries(LISTS).forEach(([k, l]) => cite(l.src, "lists." + k));

/* ---------- plays and outbound copy ---------- */
const dash = /[—–]|\s-\s|\w-\w/;
const plays = arr(G.plays, "plays", 3);
plays.forEach(p => {
  if (!p.id || !p.n) err("plays", "each play needs id and n");
  arr(p.steps, "plays." + p.id + ".steps", 2).forEach((s, i) => {
    const w = "plays." + p.id + ".steps[" + i + "]";
    if (typeof s.d !== "number" || !s.ch || !Array.isArray(s.b)) err(w, "needs d (day), ch (channel) and b (paragraphs)");
    const text = (s.s || "") + "\n" + (s.b || []).join("\n");
    if (dash.test(text.replace(/\{[a-z_]+\}|\[[^\]]+\]/g, ""))) (A["allow-dashes"] ? warn : err)(w, "outbound copy uses a dash or hyphen; rewrite without them");
  });
});
(R.openers || []).forEach((o, i) => { if (o.text && dash.test(o.text.replace(/\{[a-z_]+\}/g, ""))) (A["allow-dashes"] ? warn : err)("openers[" + i + "]", "uses a dash or hyphen; rewrite without it"); });
arr(G.objections, "objections", 5).forEach((o, i) => cite(o.src, "objections[" + i + "]"));

/* ---------- events ---------- */
const MODES = G.modes || {};
const travel = (G.costs && G.costs.travel) || {};
const lenses = new Set((R.lenses || []).map(l => l.id));
const iso = /^\d{4}-\d{2}-\d{2}$/;
arr(G.events, "events", 4).forEach(e => {
  const w = "events." + e.id;
  if (!e.id || !e.n) err(w, "needs id and n");
  if (e.start && !iso.test(e.start)) err(w, "start should be YYYY-MM-DD");
  if (e.end && !iso.test(e.end)) err(w, "end should be YYYY-MM-DD");
  if (e.start && new Date(e.start) < new Date(Date.now() - 86400000 * 3)) warn(w, "starts in the past (" + e.start + ")");
  if (e.mode && !MODES[e.mode] && !["exhibit_full"].includes(e.mode)) warn(w, "mode " + e.mode + " is not in modes");
  if (e.travel && travel[e.travel] === undefined) warn(w, "travel " + e.travel + " is not in costs.travel");
  if (e.fit && (e.fit < 1 || e.fit > 5)) err(w, "fit should be 1 to 5");
  if (lenses.size && e.lens && !lenses.has(e.lens)) warn(w, "lens " + e.lens + " is not in REASON.lenses");
  (e.dl || []).forEach(d => { if (d[0] && !iso.test(d[0])) err(w, "deadline date should be YYYY-MM-DD"); });
  cite(e.src, w);
});
if (!(G.events || []).some(e => e.top)) warn("events", "no event marked top: true; the events page leads with one");
(G.awards || []).forEach(a => cite(a.src, "awards." + a.id));
(G.later || []).forEach((l, i) => cite([l[2]], "later[" + i + "]"));

/* ---------- reasons and pages ---------- */
const REASONS = R.reasons || {};
if (!Object.keys(REASONS).length) err("REASON.reasons", "no reasons: every name needs a reason on the list");
Object.entries(REASONS).forEach(([k, d]) => {
  const w = d.when || {};
  [].concat(w.signal || []).forEach(s => { if (!SIG[s]) warn("reasons." + k, "signal " + s + " is not in the signal library"); });
  if (!d.label || !d.icon) err("reasons." + k, "needs label and icon");
});
const VIEWS = ["market", "segments", "warm", "signals", "events", "prospects", "library", "next"];
(R.nav || []).forEach(n => { if (!VIEWS.includes(n.id)) err("REASON.nav", "unknown page id " + n.id + " (use " + VIEWS.join(", ") + ")"); });
if ((R.nav || []).some(n => n.id === "warm") && !(R.warm && (R.warm.vendors || []).length)) warn("REASON.warm", "the warm page is in the nav but has no vendor trail");
((R.warm && R.warm.links) || []).forEach((l, i) => { cite(l.src, "warm.links[" + i + "]"); if (l.acct && !ids.has(l.acct)) warn("warm.links[" + i + "]", "account " + l.acct + " is not in accounts"); });
((R.warm && R.warm.vendors) || []).forEach(v => cite(v.src, "warm.vendors." + v.id));
((R.warm && R.warm.timeline) || []).forEach((t, i) => cite([t.src], "warm.timeline[" + i + "]"));
(G.notes || []).forEach((n, i) => cite(n.src, "notes[" + i + "]"));
(G.marketFacts || []).forEach((n, i) => cite(n.src, "marketFacts[" + i + "]"));
(G.claims || []).forEach((c, i) => cite(c.src, "claims[" + i + "]"));
(G.competitors || []).forEach((c, i) => cite(c.src, "competitors[" + i + "]"));
(G.company || []).forEach((c, i) => cite(c.slice(2), "company[" + i + "]"));

/* ---------- text hygiene across every data file ---------- */
const raw = files.map(f => read("site/data/" + f)).join("\n");
const left = raw.match(/\b(TODO|FIXME|XXX)\b|lorem ipsum|\{\{[A-Z_]+\}\}/g);
if (left) err("data", "leftover markers: " + [...new Set(left)].join(", "));
const emails = (raw.match(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[a-z]{2,}/g) || []).filter(e => !/example\.(com|org)|noreply|users\.noreply/i.test(e));
if (emails.length) warn("data", "email addresses in public data: " + [...new Set(emails)].slice(0, 5).join(", ") + ". Ask before publishing anyone's contact details.");
const phones = (raw.match(/(?:\+\d{1,3}[\s.-]?)?\(?\d{3}\)?[\s.-]\d{3}[\s.-]\d{4}\b|\+91[\s-]?\d{5}[\s-]?\d{5}\b/g) || []);
if (phones.length) warn("data", "looks like a phone number: " + [...new Set(phones)].slice(0, 3).join(", ") + ". Check it is not personal.");

/* Text carried over from an example engine is the most common slip, so look for each example's own words. */
const slug = M.slug || "";
const leakFiles = [];
if (exists("examples")) fs.readdirSync(rel("examples")).forEach(ex => leakFiles.push([ex, "examples/" + ex + "/leak.txt"]));
if (exists("tools/leaks")) fs.readdirSync(rel("tools/leaks")).forEach(f => leakFiles.push([f.replace(/\.txt$/, ""), "tools/leaks/" + f]));
for (const [ex, f] of leakFiles) {
  if (ex === slug) continue;
  if (!exists(f)) continue;
  const words = read(f).split("\n").map(s => s.trim()).filter(s => s && !s.startsWith("#"));
  const hits = words.filter(wd => new RegExp("\\b" + wd.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "\\b", "i").test(raw));
  if (hits.length) err("data", "text from the " + ex + " example is still here: " + hits.slice(0, 8).join(", "));
}

const unused = Object.keys(S).filter(id => !cited.has(id) && !raw.includes('"' + id + '"'));
if (unused.length > Object.keys(S).length * 0.4) warn("sources", unused.length + " sources are never cited");

/* ---------- report ---------- */
const strict = !!A.strict;
const all = strict ? errors.concat(warns) : errors;
log("Validated " + (M.org || "engine") + ": " + accts.length + " accounts (" + outN + " outbound), " + Object.keys(SIG).length + " signals, " + plays.length + " plays, " + (G.events || []).length + " events, " + Object.keys(S).length + " sources.");
if (warns.length) { log("\nWarnings (" + warns.length + "):"); warns.slice(0, 80).forEach(w => log("  - " + w)); if (warns.length > 80) log("  ...and " + (warns.length - 80) + " more"); }
if (errors.length) { log("\nErrors (" + errors.length + "):"); errors.slice(0, 80).forEach(e => log("  x " + e)); }
if (all.length) process.exit(1);
log("\nNo blocking problems.");
