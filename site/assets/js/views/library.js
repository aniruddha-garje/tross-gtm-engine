/* Library: the full playbook, one tab away from the story. */
import { h, put, band, sec, table, list, field, copyBtn, usd, frange, enc, txt, SYM } from "../ui.js";
import { G, R, S, ORG, PLAY, evCost, topEvent } from "../core.js";
import { refs } from "../shared.js";

const b = t => h("strong", { style: "font-weight:600" }, t);
const WORDS = ["Zero", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten"];
function block(title, lede, ...kids) { return h("div", { class: "lblock" }, h("h3", null, title), lede ? h("p", null, lede) : null, kids); }
function rich(text) {
  const frag = document.createDocumentFragment();
  const re = /(\{[a-z_]+\}|\[[^\]]+\])/g;
  let last = 0, m;
  while ((m = re.exec(text))) {
    if (m.index > last) frag.append(text.slice(last, m.index));
    frag.append(h("span", { class: "ph" }, m[0]));
    last = re.lastIndex;
  }
  if (last < text.length) frag.append(text.slice(last));
  return frag;
}
const P = () => (R.pages && R.pages.library) || {};

function plays() {
  let cur = G.plays[0].id;
  const tabs = h("div", { class: "seg", style: "margin-bottom:14px" });
  const box = h("div");
  function draw() {
    put(tabs, G.plays.map(p => { const x = h("button", { class: "btn" + (p.id === cur ? " is-on" : ""), type: "button" }, p.n); x.addEventListener("click", () => { cur = p.id; draw(); }); return x; }));
    const p = PLAY[cur];
    put(box,
      h("div", { class: "grid3", style: "margin-bottom:14px" },
        h("div", { class: "card" }, h("p", { class: "card-t" }, "Who"), p.who),
        h("div", { class: "card" }, h("p", { class: "card-t" }, "Trigger"), p.trig),
        h("div", { class: "card" }, h("p", { class: "card-t" }, "Owner"), p.owner)),
      h("div", { class: "play-steps" }, p.steps.map(s => {
        const body = s.b.join("\n\n");
        const tag = s.d < 0 ? Math.abs(s.d) + " days before" : (p.relative === "after" && s.d > 0 ? s.d + " days after" : "Day " + s.d);
        return h("div", { class: "pstep" },
          h("div", { class: "pstep-h" }, h("span", { class: "tag is-dark" }, tag), h("span", { class: "tag" }, s.ch), s.s ? h("span", { style: "font-weight:500" }, rich(s.s)) : null),
          h("div", { class: "pstep-b" }, rich(body)),
          h("div", { style: "margin-top:8px" }, copyBtn((s.s ? "Subject: " + s.s + "\n\n" : "") + body, "Copy")));
      })),
      (p.confirm || []).length ? h("div", { class: "card", style: "margin-top:14px" }, h("p", { class: "card-t" }, "Before sending"), list(p.confirm)) : null);
  }
  draw();
  return [block((WORDS[G.plays.length] || G.plays.length) + " plays", txt(P().playsLede, {}, "Short sequences, then stop."), tabs, box), (G.sequenceRules || []).length ? block("Sequence rules", null, list(G.sequenceRules)) : null];
}

function objections() {
  return [block("Objection library", txt(P().objLede, { org: ORG }, "Answers to what every buyer raises. Rows marked confirm need {org}'s own data."),
    table([{ t: "Objection" }, { t: "Answer" }, { t: "Proof to show" }, { t: "Status" }, { t: "Ref" }],
      (G.objections || []).map(o => [b("“" + o.q + "”"), o.a, o.proof, h("span", { class: "tag " + (o.conf ? "is-warn" : "is-ok") }, o.conf ? "Confirm" : "Ready"), refs(o.src)]), { cls: "tbl-wide", caption: "Objections" }))];
}

function pilot() {
  const title = txt(P().offerTitle, {}, "Pilot charter");
  return [block(title, txt(P().offerLede, {}, "The offer behind every play: short, measured, with exit criteria agreed before day one."),
    table([{ t: "Term" }, { t: "Proposal" }], (G.pilot || []).map(p => [b(p[0]), p[1]]), { caption: title }),
    h("div", { class: "toolbar", style: "margin-top:10px" }, copyBtn(() => ORG + " " + title.toLowerCase() + " (proposal)\n\n" + (G.pilot || []).map(p => p[0] + ": " + p[1]).join("\n"), "Copy charter"))),
  (G.proofAssets || []).length ? block("Proof assets to build", txt(P().proofLede, {}, "In priority order."), table([{ t: "Asset" }, { t: "What it is" }], G.proofAssets.map(p => [b(p[0]), p[1]]), { caption: "Proof assets" })) : null];
}

function renderUtm() {
  const U = G.utm;
  const combo = (label, opts, val) => {
    const id = "u" + Math.random().toString(36).slice(2, 7);
    const i = h("input", { type: "text", list: id, value: val, autocomplete: "off", spellcheck: "false" });
    return [field(label, i), h("datalist", { id }, opts.map(o => h("option", { value: o }))), i];
  };
  const base = h("input", { type: "url", value: U.base, spellcheck: "false" });
  const D = U.defaults || {};
  const src = combo("Source", U.sources, D.source || U.sources[0] || "email"), med = combo("Medium", U.mediums, D.medium || U.mediums[0] || "email");
  const camp = h("input", { type: "text", value: D.campaign || U.campaign || "", spellcheck: "false" });
  const con = combo("Content", U.contents, D.content || U.contents[0] || ""), term = combo("Term (persona)", U.terms, D.term || U.terms[0] || "");
  const out = h("output", { class: "utm-out" });
  const clean = v => v.trim().toLowerCase().replace(/[\s-]+/g, "_").replace(/[^a-z0-9_.]/g, "");
  const build = () => {
    const u = base.value.trim() || U.base;
    const p = [["utm_source", src[2].value], ["utm_medium", med[2].value], ["utm_campaign", camp.value], ["utm_content", con[2].value], ["utm_term", term[2].value]].map(x => [x[0], clean(x[1])]).filter(x => x[1]);
    out.textContent = u + (p.length ? (u.indexOf("?") === -1 ? "?" : "&") + p.map(x => x[0] + "=" + enc(x[1])).join("&") : "");
  };
  [base, src[2], med[2], camp, con[2], term[2]].forEach(i => i.addEventListener("input", build));
  build();
  return h("div", null, h("div", { class: "grid3" }, field("Landing page", base), src[0], src[1], med[0], med[1], field("Campaign", camp, U.campaignHint || "year_quarter_play_market"), con[0], con[1], term[0], term[1]), out, copyBtn(() => out.textContent, "Copy link"));
}

function renderScorer() {
  const evs = G.events.filter(e => e.start);
  const evSel = h("select", null, evs.map(e => h("option", { value: e.id }, e.n + " (" + frange(e.start, e.end) + ")")));
  const top = topEvent();
  if (top) evSel.value = top.id;
  const T = Object.assign({ cpq: [750, 2000], ratio: [10, 3], pilots: 1, qcs: 24, pipeline: 250000 }, G.eventScore || {});
  const cost = h("input", { type: "number", min: "0", step: "100" });
  const qcs = h("input", { type: "number", min: "0", step: "1", value: T.qcs });
  const pipe = h("input", { type: "number", min: "0", step: "1000", value: T.pipeline });
  const pilots = h("input", { type: "number", min: "0", step: "1", value: T.pilots });
  const out = h("div", { "aria-live": "polite", style: "margin-top:14px" });
  const syncCost = () => { const e = G.events.find(x => x.id === evSel.value); cost.value = e ? Math.round(evCost(e).total) : 0; };
  function draw() {
    const c = parseFloat(cost.value) || 0, q = parseFloat(qcs.value) || 0, p = parseFloat(pipe.value) || 0, n = parseFloat(pilots.value) || 0;
    const cpq = q ? c / q : Infinity, ratio = c ? p / c : Infinity;
    const t1 = cpq <= T.cpq[0] ? "good" : cpq <= T.cpq[1] ? "warn" : "bad";
    const t2 = ratio >= T.ratio[0] ? "good" : ratio >= T.ratio[1] ? "warn" : "bad";
    const t3 = n >= T.pilots ? "good" : "bad";
    const greens = [t1, t2, t3].filter(x => x === "good").length;
    const verdict = greens >= 2 ? ["Repeat", "Book it again at the same format."] : greens === 1 ? ["Change the format", "Keep the event, change how you show up."] : ["Drop", "Spend the money elsewhere next year."];
    const st = t => h("span", { class: "tag " + (t === "good" ? "is-ok" : t === "warn" ? "is-warn" : "is-orange") }, t === "good" ? "On target" : t === "warn" ? "Borderline" : "Off target");
    put(out, table([{ t: "Measure" }, { t: "Result", cls: "num" }, { t: "Target" }, { t: "Status" }], [
      ["Cost per qualified conversation", isFinite(cpq) ? usd(cpq) : "No conversations", usd(T.cpq[0]) + " or less; up to " + usd(T.cpq[1]) + " is borderline", st(t1)],
      ["Pipeline per dollar spent", isFinite(ratio) ? ratio.toFixed(1) + "x" : "No cost", T.ratio[0] + "x or more; " + T.ratio[1] + "x is borderline", st(t2)],
      [txt(P().pilotsLabel, {}, "Pilots opened within 60 days"), String(n), "At least " + T.pilots, st(t3)]
    ], { caption: "Event score" }), h("p", { style: "margin-top:10px" }, b(verdict[0] + ". "), verdict[1]));
  }
  evSel.addEventListener("change", () => { syncCost(); draw(); });
  [cost, qcs, pipe, pilots].forEach(i => i.addEventListener("input", draw));
  syncCost(); draw();
  return h("div", null, h("div", { class: "grid3" }, field("Event", evSel), field("Total cost (" + SYM.trim() + ")", cost, "From the event plan"), field("Qualified conversations", qcs, "Example values"), field("Pipeline (" + SYM.trim() + ")", pipe), field(txt(P().pilotsField, {}, "Pilots opened in 60 days"), pilots)), out);
}

function measure() {
  return [
    (G.routing || []).length ? block("Lead routing", "Every inbound lead has an owner and a clock.", table([{ t: "Lead" }, { t: "Owner" }, { t: "Respond within" }, { t: "First step" }], G.routing, { cls: "tbl-wide", caption: "Lead routing" })) : null,
    G.qc ? block("A qualified conversation", null, h("blockquote", null, G.qc)) : null,
    (G.crm || []).length ? block("CRM fields", "Add these before the first send so every report can be cut by tier, play and signal.", table([{ t: "Object" }, { t: "Fields" }], G.crm.map(c => [b(c[0]), c[1]]), { caption: "CRM fields" })) : null,
    G.utm ? block("UTM builder", "Lowercase, underscores, campaign as year_quarter_play_market.", renderUtm()) : null,
    G.events.length ? block("Score an event within 30 days", "Three numbers decide whether an event comes back next year.", renderScorer()) : null,
    (G.report || []).length ? block("Monthly report", "One page to the founders on the first Monday of the month.", table([{ t: "Section" }, { t: "What goes in it" }], G.report.map(r => [b(r[0]), r[1]]), { caption: "Monthly report" })) : null
  ];
}

function brand() {
  const L = S.live;
  const host = G.meta && G.meta.orgUrl ? G.meta.orgUrl.replace(/^https?:\/\//, "").replace(/\/$/, "") : "the company site";
  const liveNote = L && L.claims ? h("p", { class: "fineprint", style: "margin-bottom:10px" }, h("span", { class: "tag is-ok" }, "Checked today"), " " + L.claims.filter(c => c.live).length + " of " + L.claims.length + " tracked public claims are still on " + host + ".") : null;
  return [
    (G.claims || []).length ? block("Claims register", txt(P().claimsLede, {}, "Fix these before outbound starts. Buyers and editors do the arithmetic."), liveNote,
      table([{ t: "Claim" }, { t: "What is public now" }, { t: "Recommended fix" }, { t: "Ref" }], G.claims.map(c => [b(c.c), c.found, c.fix, refs(c.src)]), { cls: "tbl-wide", caption: "Claims register" })) : null,
    G.boilerplate ? block("Boilerplate, draft", "One paragraph for every release and media kit. Founders to confirm.", h("blockquote", null, G.boilerplate), h("div", { style: "margin-top:10px" }, copyBtn(G.boilerplate, "Copy boilerplate"))) : null,
    (G.media || []).length ? block("Media map", txt(P().mediaLede, {}, "These outlets reach the people who sign."), table([{ t: "Outlet" }, { t: "Reaches" }, { t: "Angle" }, { t: "Timing" }], G.media.map(m => [b(m.o), m.a, m.ang, m.t]), { cls: "tbl-wide", caption: "Media map" })) : null,
    (G.aeo || []).length ? block("Answer pages", "Questions buyers ask search and AI assistants. One page each.", table([{ t: "Question" }, { t: "Page type" }, { t: "Schema" }], G.aeo, { caption: "Answer pages" })) : null,
    (G.founders || []).length ? block("Founder post outlines", (WORDS[G.founders.length] || G.founders.length) + " lanes, outlines only. Each founder writes in their own voice.", h("div", { class: "grid3" }, G.founders.map(f => h("div", { class: "card" }, h("p", { class: "card-t" }, f.lane), h("h4", { style: "font:500 18px/1.2 var(--sans);margin-bottom:10px" }, f.who), list(f.posts), h("div", { style: "margin-top:8px" }, refs(f.src)))))) : null,
    G.postTemplate ? block("Company post template", txt(P().postLede, {}, "After every notable result. Fill every bracket from real data."), h("div", { class: "pstep" }, h("div", { class: "pstep-b" }, rich(G.postTemplate))), h("div", { style: "margin-top:8px" }, copyBtn(G.postTemplate, "Copy template"))) : null
  ];
}

function icp() {
  const co = G.company || G.origin || [];
  return [
    block("ICP statement", null, h("blockquote", null, G.icp.statement)),
    (G.icp.firmo || []).length ? block("Firmographic filters", null, table([{ t: "Filter" }, { t: "What qualifies" }], G.icp.firmo.map(f => [b(f[0]), f[1]]), { caption: "Filters" })) : null,
    block("Buying committee, titles to search", null, table([{ t: "Role" }, { t: "Titles" }], G.icp.committee.map(c => [b(c.r), c.titles]), { caption: "Titles" })),
    co.length ? block(ORG + " today", txt(P().companyLede, {}, "What is public about the product, customers and plan."), table([{ t: "Topic" }, { t: "What is public" }, { t: "Ref" }], co.map(o => [b(o[0]), o[1], refs(o.slice(2))]), { caption: ORG + " facts" })) : null
  ];
}

function findings() {
  return [block(txt(P().findingsTitle, { n: (G.notes || []).length }, "The findings the engine is built on"), null, h("div", { class: "grid2" }, (G.notes || []).map(n => h("div", { class: "card" }, h("h4", { style: "font:500 19px/1.25 var(--sans);letter-spacing:-.015em;margin-bottom:6px" }, n.h), h("p", { class: "fineprint", style: "font-size:14.5px" }, n.t.replace(/\{[a-z]+\}/g, txt(P().liveToken, {}, "the figure on the Market page")), " ", refs(n.src))))))];
}

function sources() {
  const ids = Object.keys(G.sources);
  const groups = (G.sourceGroups && G.sourceGroups.length ? G.sourceGroups : [{ n: "All sources", ids }]).map(g => [g.n, g.ids || ids.filter(id => g.match && new RegExp(g.match).test(id))]);
  const listed = new Set(groups.flatMap(g => g[1]));
  const rest = ids.filter(id => !listed.has(id));
  if (rest.length) groups.push(["Other sources", rest]);
  return [h("p", { class: "fineprint", style: "margin-bottom:20px;max-width:64ch" }, txt(P().sourcesNote, {}, "Reference numbers match the small links throughout. Where a number is only a company's claim, the page says so.")),
    ...groups.map(g => block(g[0], null, h("ul", { style: "display:grid;gap:5px" }, g[1].filter(id => G.sources[id]).map(id => h("li", { style: "font-size:14.5px" }, h("span", { class: "ref", style: "margin-right:8px" }, id), h("a", { href: G.sources[id][1], target: "_blank", rel: "noopener noreferrer" }, G.sources[id][0]))))))];
}

const TABS = [["plays", "Plays", plays], ["objections", "Objections", objections], ["pilot", "Offer", pilot], ["measure", "Measurement", measure], ["brand", "Brand and PR", brand], ["icp", "ICP", icp], ["findings", "Findings", findings], ["sources", "Sources", sources]];

export default function library(root, params) {
  const tabsDef = TABS.map(t => [t[0], t[0] === "pilot" ? txt(P().offerTitle, {}, "Pilot charter") : t[1], t[2]]);
  let cur = tabsDef.some(t => t[0] === params.sub) ? params.sub : "plays";
  const head = band({ label: "Library", title: txt(P().title, {}, "The full playbook"), answer: txt(P().answer, {}, "Everything behind the engine: every sequence, objection, tool and source.") });
  const tabs = h("div", { class: "ltabs", role: "tablist", "aria-label": "Library sections" });
  const box = h("div");
  const body = sec(null, null);
  body.body.append(tabs, box);
  const slug = location.hash.replace(/^#\/?/, "").split(/[/?]/)[0] || "library";
  function draw() {
    put(tabs, tabsDef.map(t => { const x = h("button", { class: "btn" + (t[0] === cur ? " is-on" : ""), type: "button", role: "tab", "aria-selected": String(t[0] === cur) }, t[1]); x.addEventListener("click", () => { cur = t[0]; history.replaceState(null, "", "#/" + slug + "/" + cur); draw(); }); return x; }));
    put(box, tabsDef.find(t => t[0] === cur)[2]());
  }
  root.append(head, body);
  draw();
}
