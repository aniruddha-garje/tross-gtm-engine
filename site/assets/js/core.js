/* The engine's logic. Nothing here knows which company it is for: every rule, label and number
   comes from data/research.js (window.GTM, the facts) and data/reasoning.js (window.REASON, the framing).
   Scoring, the ROI model and the event cost model follow the Origin engine they were built from. */
import { store, usd, usd2, num, money, pd, nf2fmt, revFmt, tpl } from "./ui.js";

export const G = window.GTM;
export const R = window.REASON || {};
export const ORG = (G.meta && (G.meta.orgShort || G.meta.org)) || "the company";

/* Signals the reasoning layer adds (often ones the daily run detects) join the library before the negative ones. */
if (R.addSignals && R.addSignals.length && !G.__added) {
  const neg = G.signals.findIndex(x => x.w < 0);
  G.signals.splice(neg === -1 ? G.signals.length : neg, 0, ...R.addSignals);
  G.__added = true;
}

/* ---------- regions ---------- */
const US = { AL: "Alabama", AK: "Alaska", AZ: "Arizona", AR: "Arkansas", CA: "California", CO: "Colorado", CT: "Connecticut", DE: "Delaware", DC: "District of Columbia", FL: "Florida", GA: "Georgia", HI: "Hawaii", ID: "Idaho", IL: "Illinois", IN: "Indiana", IA: "Iowa", KS: "Kansas", KY: "Kentucky", LA: "Louisiana", ME: "Maine", MD: "Maryland", MA: "Massachusetts", MI: "Michigan", MN: "Minnesota", MS: "Mississippi", MO: "Missouri", MT: "Montana", NE: "Nebraska", NV: "Nevada", NH: "New Hampshire", NJ: "New Jersey", NM: "New Mexico", NY: "New York", NC: "North Carolina", ND: "North Dakota", OH: "Ohio", OK: "Oklahoma", OR: "Oregon", PA: "Pennsylvania", RI: "Rhode Island", SC: "South Carolina", SD: "South Dakota", TN: "Tennessee", TX: "Texas", UT: "Utah", VT: "Vermont", VA: "Virginia", WA: "Washington", WV: "West Virginia", WI: "Wisconsin", WY: "Wyoming" };
const IN = { AN: "Andaman and Nicobar", AP: "Andhra Pradesh", AR: "Arunachal Pradesh", AS: "Assam", BR: "Bihar", CH: "Chandigarh", CT: "Chhattisgarh", DH: "Dadra, Nagar Haveli, Daman and Diu", DL: "Delhi", GA: "Goa", GJ: "Gujarat", HR: "Haryana", HP: "Himachal Pradesh", JK: "Jammu and Kashmir", JH: "Jharkhand", KA: "Karnataka", KL: "Kerala", LA: "Ladakh", LD: "Lakshadweep", MP: "Madhya Pradesh", MH: "Maharashtra", MN: "Manipur", ML: "Meghalaya", MZ: "Mizoram", NL: "Nagaland", OD: "Odisha", PY: "Puducherry", PB: "Punjab", RJ: "Rajasthan", SK: "Sikkim", TN: "Tamil Nadu", TG: "Telangana", TR: "Tripura", UP: "Uttar Pradesh", UT: "Uttarakhand", WB: "West Bengal" };
export const GEO_TYPE = (G.geo && G.geo.type) || "list";
export const REGIONS = Object.assign({}, GEO_TYPE === "india" ? IN : GEO_TYPE === "us" ? US : {}, G.regions || {});
export const regionName = c => REGIONS[c] || c || "";
/* Kept for views written against the Origin engine. */
export const STATES = REGIONS;

/* ---------- lookups ---------- */
export const SIG = {};
G.signals.forEach(x => { SIG[x.k] = x; });
export const PLAY = {};
G.plays.forEach(p => { PLAY[p.id] = p; });
export const TIER = {};
G.icp.tiers.forEach(t => { TIER[t.id] = t; });
export const TIER_ORDER = G.icp.tiers.map(t => t.id);
export const OUTBOUND_TIERS = G.icp.tiers.filter(t => t.outbound).map(t => t.id);
export const SIDE_TIERS = TIER_ORDER.filter(t => !OUTBOUND_TIERS.includes(t));
export const TIER_SHORT = {};
G.icp.tiers.forEach(t => { TIER_SHORT[t.id] = t.short || t.name; });
export const SEG = G.segs || {};
export const STATUS = G.statuses || ["Not started", "Researching", "Contacted", "Meeting set", "Demo done", "Pilot", "Nurture", "Disqualified"];
export const FACTORS = G.scoring.factors;
export const PRESETS = {};
(G.scoring.presets || []).forEach(p => { PRESETS[p.k] = p; });
const EVEN = {};
FACTORS.forEach(f => { EVEN[f.k] = 1; });
if (!Object.keys(PRESETS).length) PRESETS.balanced = { k: "balanced", n: "Balanced", d: "Every factor counts as listed.", w: EVEN };
const FIRST_PRESET = PRESETS[Object.keys(PRESETS)[0]].w;
export const LISTS = G.lists || {};

/* ---------- state ---------- */
function mergeCosts(saved) {
  const base = JSON.parse(JSON.stringify(G.costs || { travel: {} }));
  if (saved) Object.keys(saved).forEach(k => {
    if (k === "travel") Object.assign(base.travel, saved.travel);
    else if (typeof saved[k] === "number") base[k] = saved[k];
  });
  return base;
}
export const S = {
  weights: Object.assign({}, EVEN, FIRST_PRESET, store.get("weights", {})),
  sigOv: store.get("sigov", {}),
  status: store.get("status", {}),
  roi: G.roi ? Object.assign({}, G.roi.defaults, store.get("roi", {})) : {},
  costs: mergeCosts(store.get("costs", null)),
  ev: store.get("ev", {}),
  merge: Object.assign({ first: "", sender: "" }, store.get("merge", {})),
  contacts: store.get("contacts", {}),
  selected: new Set(),
  live: null,
  liveFrom: "none"
};
export function applyPreset(id, silent) {
  if (!G.roi || !G.roi.presets || !G.roi.presets.length) return;
  const p = G.roi.presets.find(x => x.id === id) || G.roi.presets[0];
  S.roi.preset = p.id;
  Object.assign(S.roi, p.values || {}, p.wage !== undefined ? { wage: p.wage } : {}, p.burden !== undefined ? { burden: p.burden } : {});
  if (!silent) store.set("roi", S.roi);
}
if (G.roi && G.roi.presets && G.roi.presets.length && S.roi.preset && !store.get("roi", null)) applyPreset(S.roi.preset, true);

/* ---------- the geography metric (wage, spend, density...) ---------- */
export const GEOV = {};
export const geo = G.geo || null;
function indexGeo() { if (geo) geo.items.forEach(w => { GEOV[w[0]] = w[2]; }); }
indexGeo();
export const geoNat = () => (geo ? geo.national : null);
export const geoFmt = v => {
  if (v === null || v === undefined || !isFinite(v)) return "n/a";
  const f = geo && geo.fmt;
  if (f === "usd2") return usd2(v);
  if (f === "usd") return usd(v);
  if (f === "money") return money(v);
  if (f === "pct") return Math.round(v) + "%";
  if (f === "inr") return "₹" + num(v);
  return (geo && geo.prefix ? geo.prefix : "") + (Math.abs(v) < 100 ? nf2fmt(v) : num(v)) + (geo && geo.suffix ? geo.suffix : "");
};

export function applyLive(L) {
  S.live = L;
  if (!L || !geo) return;
  const items = (L.geo && L.geo.items) || (L.wages && L.wages.states) || null;
  if (items) {
    geo.items.forEach(w => { const x = items[w[0]]; if (x) w[2] = x.value !== undefined ? x.value : x.wage; });
    const nat = (L.geo && L.geo.national) || (L.wages && L.wages.national);
    if (nat) geo.national = nat;
    indexGeo();
  }
}
export const liveAcct = id => (S.live && S.live.accountSignals && S.live.accountSignals[id]) || [];

/* ---------- scoring ---------- */
export function activeSig(a) {
  const set = new Set(a.sig);
  liveAcct(a.id).forEach(x => { if (SIG[x.k]) set.add(x.k); });
  const ov = S.sigOv[a.id];
  if (ov) Object.keys(ov).forEach(k => { if (ov[k]) set.add(k); else set.delete(k); });
  return set;
}
export function matchWhen(w, a, sig) {
  if (!w) return true;
  return Object.keys(w).every(k => {
    const want = w[k];
    if (k === "signal") return [].concat(want).some(s => sig && sig.has(s));
    if (k === "geo") return want ? GEOV[a.st] !== undefined : GEOV[a.st] === undefined;
    if (k === "geoAbove") return GEOV[a.st] !== undefined && GEOV[a.st] >= geoNat();
    const have = a[k];
    return Array.isArray(want) ? want.includes(have) : have === want;
  });
}
function fmtBy(f, v) {
  if (v === null || v === undefined) return "";
  if (f === "rev") return revFmt(v);
  if (f === "usd2") return usd2(v);
  if (f === "usd") return usd(v);
  if (f === "money") return money(v);
  if (f === "num") return num(v);
  if (f === "geo") return geoFmt(v);
  return String(v);
}
export function noteFor(t, a, v, f) {
  if (!t) return "";
  return tpl(t, Object.assign({}, a, { value: fmtBy(f, v), region: regionName(a.st), seg: SEG[a.seg] || a.seg, rev: a.rev ? revFmt(a.rev) : "", metric: geo ? geo.metric : "", org: ORG }));
}
export function factorPts(f, a, sig) {
  const r = f.rule || {};
  if (r.override) {
    const o = r.override.find(x => matchWhen(x.when, a, sig));
    if (o) return { pts: o.pts, note: noteFor(o.note, a) };
  }
  const bandsOf = (v, bands, below) => { const b = bands.find(x => v >= x[0]); return b ? b[1] : (below === undefined ? 0 : below); };
  if (r.type === "bands") {
    const v = a[r.field];
    if (v === null || v === undefined || v === "") return { pts: r.else === undefined ? 0 : r.else, note: noteFor(r.elseNote, a) };
    return { pts: bandsOf(v, r.bands, r.below), note: noteFor(r.note, a, v, r.fmt) };
  }
  if (r.type === "geo") {
    const v = GEOV[a[r.field || "st"]];
    if (v === undefined) return { pts: r.else === undefined ? 0 : r.else, note: noteFor(r.elseNote, a) };
    return { pts: bandsOf(v, r.bands, r.below), note: noteFor(r.note, a, v, "geo") };
  }
  if (r.type === "map") {
    const v = a[r.field];
    if (v !== undefined && v !== null && r.map[v] !== undefined) return { pts: r.map[v], note: noteFor((r.notes || {})[v] || r.note, a, v) };
    if (r.signals) for (const k of Object.keys(r.signals)) if (sig.has(k)) return { pts: r.signals[k], note: noteFor((r.signalNotes || {})[k], a) };
    return { pts: r.else === undefined ? 0 : r.else, note: noteFor(r.elseNote, a) };
  }
  if (r.type === "flag") return a[r.field] ? { pts: r.yes, note: noteFor(r.note, a) } : { pts: r.no || 0, note: noteFor(r.elseNote, a) };
  if (r.type === "signals") {
    let pos = 0, neg = 0;
    sig.forEach(k => { const x = SIG[k]; if (!x) return; if (x.w > 0) pos += x.w; else neg += x.w; });
    const capped = Math.min(f.max, pos);
    const list = [...sig].map(k => SIG[k]).filter(Boolean).sort((x, y) => y.w - x.w);
    return { pts: capped + neg, pos: capped, neg, list, note: neg ? "Includes " + "−" + Math.abs(neg) + " for " + list.filter(x => x.w < 0).map(x => x.n.toLowerCase()).join(", ") : "From the ticked signals" };
  }
  return { pts: 0, note: "" };
}
export function score(a, weights) {
  const sig = activeSig(a);
  const W = weights || S.weights;
  const parts = {};
  let raw = 0, max = 0;
  FACTORS.forEach(f => {
    const p = factorPts(f, a, sig);
    parts[f.k] = p;
    const w = W[f.k] === undefined ? 1 : W[f.k];
    raw += p.pts * w;
    max += f.max * w;
  });
  return { total: max > 0 ? Math.max(0, Math.min(100, Math.round(100 * raw / max))) : 0, parts, sig };
}
/* The rows shown for a factor, derived from its rule unless the data spells them out. */
export function factorRows(f) {
  if (f.rows) return f.rows;
  const r = f.rule || {};
  const rows = (r.override || []).map(o => [o.label || noteFor(o.note, {}), o.pts]);
  if (r.type === "bands" || r.type === "geo") {
    const bf = r.bandFmt || (r.type === "geo" ? "geo" : r.fmt);
    r.bands.forEach(b => rows.push([(r.bandLabel ? tpl(r.bandLabel, { v: fmtBy(bf, b[0]) }) : fmtBy(bf, b[0]) + "+"), b[1]]));
    if (r.below !== undefined) rows.push([r.belowLabel || "Below", r.below]);
    if (r.else !== undefined) rows.push([r.elseLabel || "Unknown", r.else]);
  } else if (r.type === "map") {
    Object.keys(r.map).forEach(k => rows.push([(r.labels || {})[k] || SEG[k] || k, r.map[k]]));
    Object.keys(r.signals || {}).forEach(k => rows.push([(r.signalLabels || {})[k] || (SIG[k] ? SIG[k].n : k), r.signals[k]]));
    if (r.else !== undefined) rows.push([r.elseLabel || "Elsewhere", r.else]);
  }
  return rows;
}
export function playFor(a) { const t = TIER[a.tier]; return t && t.play ? t.play : null; }

/* ---------- ROI: the company's own value model, written as a function in research.js ---------- */
const FMT = { usd, usd2, num, money, revFmt, pct: v => Math.round(v) + "%", geo: geoFmt };
export const hasRoi = !!(G.roi && typeof G.roi.compute === "function");
export function roiCalc(v) { return hasRoi ? G.roi.compute(v, FMT, G.roi) : null; }
export const roiNow = () => roiCalc(S.roi);
export function roiForRegion(code) {
  if (!hasRoi || typeof G.roi.region !== "function" || GEOV[code] === undefined) return null;
  return roiCalc(G.roi.region(Object.assign({}, S.roi), GEOV[code]));
}
/* The geo value at which the company's product pays for itself, if its model defines one. */
/* Infinity means the product never pays for itself at these inputs: every region reads as below. */
export const threshold = () => { const r = roiNow(); return r && r.threshold !== undefined && r.threshold !== null && !Number.isNaN(r.threshold) ? r.threshold : null; };

/* ---------- events ---------- */
const FULL = m => m === "exhibit_full" || m === "exhibit_robot";
export const isBooth = m => FULL(m) || m === "exhibit_light";
const LBL = Object.assign({ booth: "Booth", build: "Booth build", services: "Show services", freight: "Demo freight", drayage: "Drayage and handling", collateral: "Collateral", lightBuild: "Light booth build", lightServices: "Show services", passes: "Passes", travel: "Travel" }, G.costLabels || {});
export function evState(e) {
  const o = S.ev[e.id] || {};
  return { mode: o.mode || e.mode, people: o.people !== undefined ? o.people : e.people };
}
export function evCost(e) {
  const st = evState(e), C = S.costs, p = Math.max(0, st.people || 0);
  const trav = (C.travel[e.travel] || 0) * p;
  const who = LBL.travel + ", " + p + (p === 1 ? " person" : " people");
  const home = (G.costs && G.costs.home) || "us";
  let lines = [], note = null;
  if (FULL(st.mode)) {
    lines = [[LBL.booth, e.booth || 0], [LBL.build, C.build || 0], [LBL.services, C.services || 0], [LBL.freight, e.reg === home ? (C.freightUS || C.freightHome || 0) : (C.freightIntl || C.freightAway || 0)], [LBL.drayage, C.drayage || 0], [LBL.collateral, C.collateral || 0], [who, trav]];
    if (!e.booth) note = "No booth rate found; booth not included";
  } else if (st.mode === "exhibit_light") {
    lines = [[LBL.booth, e.booth || 0], [LBL.lightBuild, C.lightBuild || 0], [LBL.lightServices, C.lightServices || 0], [LBL.collateral, C.collateral || 0], [who, trav]];
    if (!e.booth) note = "No booth rate found; booth not included";
  } else if (st.mode === "walk" || st.mode === "speak" || st.mode === "paper") {
    lines = [[LBL.passes, (e.pass || 0) * p], [who, trav]];
    if (!e.pass && st.mode === "walk" && !/free/i.test(e.cost || "")) note = "Pass price not found; not included";
  }
  const total = lines.reduce((t, l) => t + l[1], 0);
  return { lines, total, note, mode: st.mode, people: p };
}
export function quarter(iso) { const d = pd(iso); return "Q" + (Math.floor(d.getMonth() / 3) + 1) + " " + d.getFullYear(); }
export function evTotals() {
  const out = { committed: 0, cond: 0, q: {}, n: 0 };
  G.events.forEach(e => {
    const c = evCost(e);
    if (!c.total) return;
    const q = e.start ? quarter(e.start) : "TBD";
    out.q[q] = out.q[q] || { c: 0, k: 0 };
    if (e.cond) { out.cond += c.total; out.q[q].k += c.total; } else { out.committed += c.total; out.q[q].c += c.total; out.n++; }
  });
  return out;
}
export function allDeadlines() {
  const out = [];
  G.events.forEach(e => (e.dl || []).forEach(d => out.push({ date: d[0], what: d[1], link: "events" })));
  (G.awards || []).forEach(a => { if (a.deadline && a.mode !== "skip") out.push({ date: a.deadline, what: a.n + (a.deadlineNote ? " (" + a.deadlineNote.toLowerCase() + ")" : " closes"), link: "events" }); });
  out.sort((a, b) => (a.date ? pd(a.date) : 0) - (b.date ? pd(b.date) : 0));
  return out;
}
export const topEvent = () => G.events.find(e => e.top) || null;
export const lensOf = e => (R.lenses || []).find(l => l.id === (e.lens || (R.eventLens || {})[e.id])) || (R.lenses || [])[0] || { id: "other", n: "Other" };

/* ---------- market context from the daily run ---------- */
export function marketJobs(st) {
  const L = S.live;
  if (!L || !L.projects) return null;
  const jobs = L.projects.filter(p => p.st === st);
  if (!jobs.length) return null;
  return { n: jobs.length, value: jobs.reduce((t, p) => t + (p.cost || 0), 0), where: (R.marketNames || {})[st] || regionName(st), top: jobs[0] };
}
const DELAY_KINDS = R.delayKinds || ["delay"];
export function marketDelays(st) {
  const L = S.live;
  if (!L || !L.signals) return [];
  return L.signals.filter(x => DELAY_KINDS.includes(x.kind) && x.st === st);
}

/* ---------- reasons: why is this name on the list? ---------- */
const REASONS = R.reasons || {};
export function reasonsFor(a, sc) {
  sc = sc || score(a);
  const sig = sc.sig, out = [];
  const evText = k => { const e = a.ev.find(x => x[0] === k); return e ? e[1] : null; };
  const live = liveAcct(a.id);
  const v = GEOV[a.st], nat = geoNat();
  const ctx = { region: regionName(a.st), value: geoFmt(v), pct: v !== undefined && nat ? Math.round((v / nat - 1) * 100) : 0, national: geoFmt(nat), list: a.list && LISTS[a.list] ? LISTS[a.list].short || LISTS[a.list].n : "", rk: a.rk, rev: a.rev ? revFmt(a.rev) : "", n: a.n, city: a.c };
  const add = (k, d, detail, extra) => out.push(Object.assign({ k, label: d.label, icon: d.icon, detail: tpl(detail || "", ctx), soft: !!d.soft }, extra || {}));
  const keys = Object.keys(REASONS);
  keys.forEach(k => {
    const d = REASONS[k], w = d.when || {};
    if (w.fallback) return;
    if (d.override) { const o = d.override.find(x => matchWhen(x.when, a, sig)); if (o) { add(k, d, o.detail, o.label ? { label: o.label } : null); return; } }
    if (w.live) { const x = live.find(l => [].concat(w.live).includes(l.k)); if (x) { add(k, d, x.title, { live: true, url: x.url }); return; } return; }
    if (w.signal) { const s2 = [].concat(w.signal).find(s => sig.has(s)); if (s2) { add(k, d, evText(s2) || d.detail || (SIG[s2] && SIG[s2].n)); return; } return; }
    if (w.zone) { if ([].concat(w.zone).includes(a.zone)) add(k, d, ((d.zoneDetail || {})[a.zone]) || d.detail, (d.zoneLabel || {})[a.zone] ? { label: d.zoneLabel[a.zone] } : null); return; }
    if (w.geoAbove) { if (v !== undefined && nat && v >= nat) add(k, d, d.detail); return; }
    if (w.field) { if (matchWhen(w.field, a, sig)) add(k, d, d.detail); return; }
  });
  keys.filter(k => (REASONS[k].when || {}).fallback).forEach(k => {
    if (out.filter(x => !x.soft).length) return;
    const d = REASONS[k];
    if (a.list && LISTS[a.list]) add(k, d, LISTS[a.list].reason || d.detail);
  });
  const lead = (TIER[a.tier] && TIER[a.tier].lead) || [];
  out.sort((x, y) => { const i = lead.indexOf(x.k), j = lead.indexOf(y.k); return (i === -1 ? 99 : i) - (j === -1 ? 99 : j); });
  return out;
}
export function whySentence(a) {
  if (a.ang) return a.ang;
  const rules = (R.why || {})[a.tier] || [];
  const v = GEOV[a.st];
  const ctx = { region: regionName(a.st), value: geoFmt(v), n: a.n, city: a.c };
  const hit = rules.find(r => matchWhen(r.when, a, activeSig(a)));
  if (hit) return tpl(hit.text, ctx);
  return (G.tierAngles || {})[a.tier] || "";
}

/* ---------- outbound ---------- */
export function mergeVals(a, first, sender) {
  const v = { first_name: (first || "").trim(), sender: (sender || "").trim(), company: "", company_s: "", city: "", state: "", region: "", wage: "", value: "" };
  if (a) {
    v.company = a.n;
    v.company_s = /s$/i.test(a.n) ? a.n + "'" : a.n + "'s";
    v.city = a.c && !/to verify/i.test(a.c) ? a.c : "";
    v.state = v.region = regionName(a.st);
    const gv = GEOV[a.st];
    v.wage = v.value = gv !== undefined ? nf2fmt(gv) : "";
    Object.assign(v, a.vars || {});
  }
  return v;
}
export const fillTpl = (text, v) => text.replace(/\{([a-z_]+)\}/g, (m, k) => (v[k] ? v[k] : m));

/* The sequence rule: open with the signal that put the account on the list. */
export function openerLine(a, sc) {
  sc = sc || score(a);
  const sig = sc.sig, live = liveAcct(a.id);
  for (const o of (R.openers || [])) {
    const w = o.when || {};
    if (w.tier && ![].concat(w.tier).includes(a.tier)) continue;
    if (w.live && !live.some(l => [].concat(w.live).includes(l.k))) continue;
    if (w.signal && ![].concat(w.signal).some(s => sig.has(s))) continue;
    let ctx = {};
    if (w.jobs) { const j = marketJobs(a.st); if (!j || j.n < w.jobs) continue; ctx = { jobs: j.n, where: j.where, value: money(j.value) }; }
    if (o.skip) return null;
    return tpl(o.text, ctx);
  }
  return null;
}
export function firstTouch(a, first, sender, stepIndex) {
  const pid = playFor(a) || G.plays[0].id;
  const p = PLAY[pid];
  const step = p.steps[stepIndex || 0];
  const v = mergeVals(a, first, sender);
  const lines = step.b.slice();
  if (!stepIndex) {
    const line = openerLine(a);
    if (line && step.ch === "Email") lines.splice(1, 0, line);
  }
  return { play: p, step, subject: step.s ? fillTpl(step.s, v) : "", body: fillTpl(lines.join("\n\n"), v), vals: v };
}
export const unresolved = text => (text.match(/\{[a-z_]+\}|\[[^\]]+\]/g) || []);

/* Counts the home page can quote: "reason:robot", "counts:delays", "tier:t1", "accounts", "events", "geo". */
export function countOf(spec, accts) {
  const L = S.live, C = (L && L.counts) || {};
  if (typeof spec === "number") return spec;
  const [k, x] = String(spec).split(":");
  if (k === "counts") return C[x] || 0;
  if (k === "tier") return G.accounts.filter(a => a.tier === x).length;
  if (k === "accounts") return (accts || G.accounts).length;
  if (k === "events") return G.events.length;
  if (k === "geo") return geo ? geo.items.length : 0;
  if (k === "reason") return (accts || G.accounts).filter(a => reasonsFor(a, score(a)).some(r => r.k === x)).length;
  if (k === "signal") return (accts || G.accounts).filter(a => activeSig(a).has(x)).length;
  return 0;
}
