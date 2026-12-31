/* Warm accounts: who has already bought or run the category, found by starting from the vendors.
   For Origin this was "robot veterans". The trail, timeline and lessons all come from REASON.warm. */
import { h, s, put, band, sec, steps, collapse, table, txt } from "../ui.js";
import { G, R, S, ORG } from "../core.js";
import { refs, nextLink, feedItem, link, nextOf, NAV, eyebrowNo } from "../shared.js";
import { rich } from "./market.js";


export default function warm(root) {
  const P = (R.pages && R.pages.warm) || {};
  const W = R.warm || { vendors: [], links: [], timeline: [], paths: [] };
  const L = S.live;
  const seen = new Map();
  W.links.forEach(l => { if (!seen.has(l.n)) seen.set(l.n, { n: l.n, acct: l.acct, infl: l.infl || l.gc, links: [] }); seen.get(l.n).links.push(l); });
  const people = [...seen.values()];
  const subs = people.filter(p => !p.infl), infl = people.filter(p => p.infl);
  const ctx = { org: ORG, vendors: W.vendors.length, subs: subs.length, influencers: infl.length, links: W.links.length, free: W.links.filter(l => (W.free || []).includes(l.v) && !(l.infl || l.gc)).length };

  const head = band({
    no: eyebrowNo("warm"), label: txt(P.label, ctx, "Warm accounts"), title: txt(P.title, ctx, "Who has already bought the category?"),
    answer: h("span", null, rich(txt(P.answer, ctx, "We started from the vendors, not the buyers. Then asked one question: **are they free to switch?**"))),
    kpis: (P.kpis || [
      { l: "Vendor programs traced", v: "{vendors}", s: "" },
      { l: "Buyers who ran one", v: "{subs}", s: "Each one sourced" },
      { l: "Influencers involved", v: "{influencers}", s: "Used, backed or hosted" },
      { l: "May need a new vendor", v: "{free}", s: "", hot: true }
    ]).map(k => ({ l: k.l, v: txt(k.v, ctx), s: txt(k.s, ctx), hot: k.hot }))
  });

  const how = W.paths && W.paths.length ? sec(txt(P.howTitle, ctx, "How we found them"), null, { cls: "is-white" }) : null;
  if (how) how.body.append(steps(W.paths));

  const svg = s("svg", { class: "graph-svg", "aria-hidden": "true" });
  const vEls = {}, pEls = {};
  const vend = h("div", { class: "gvend" }, W.vendors.map(v => {
    const b = h("button", { class: "gv", type: "button" }, h("h4", null, v.n), h("p", null, v.kind + ". " + v.state + "."), h("p", { class: "gv-r" }, v.read));
    b.addEventListener("mouseenter", () => focus(v.id));
    b.addEventListener("focus", () => focus(v.id));
    b.addEventListener("mouseleave", () => focus(null));
    b.addEventListener("blur", () => focus(null));
    vEls[v.id] = b;
    return b;
  }));
  const row = p => {
    const acct = p.acct ? G.accounts.find(a => a.id === p.acct) : null;
    const e = h(acct ? "a" : "div", { class: "gc", href: acct ? link("prospects", "?tier=" + acct.tier) : null },
      h("span", null, p.n, h("small", null, p.links.map(l => l.role).join(". "))), refs([...new Set(p.links.flatMap(l => l.src))], 1));
    pEls[p.n] = e;
    return e;
  };
  const right = h("div", { class: "gcol" },
    subs.length ? h("p", { class: "card-t", style: "margin:0 0 4px" }, txt(P.subsLabel, ctx, "Buyers")) : null, subs.map(row),
    infl.length ? h("p", { class: "card-t", style: "margin:12px 0 4px" }, txt(P.inflLabel, ctx, "Influencers")) : null, infl.map(row));
  const graph = h("div", { class: "graph rv" }, svg, h("div", { class: "graph-grid" }, vend, right));
  const gSec = W.vendors.length ? sec(txt(P.trailTitle, ctx, "The trail"), txt(P.trailLede, ctx, "Left: the vendor programs. Right: who ran them, with the source. Hover a program to trace it."), { cls: "is-dark" }) : null;
  if (gSec) gSec.body.append(graph);

  let lines = [];
  function draw() {
    if (!gSec || getComputedStyle(svg).display === "none") return;
    const b = graph.getBoundingClientRect();
    const rel = e => { const r = e.getBoundingClientRect(); return { l: r.left - b.left, r: r.right - b.left, m: r.top - b.top + r.height / 2 }; };
    lines = W.links.filter(l => vEls[l.v] && pEls[l.n]).map(l => {
      const a = rel(vEls[l.v]), c = rel(pEls[l.n]), mx = (a.r + c.l) / 2;
      return { l, el: s("path", { class: "gline", d: `M${a.r} ${a.m}C${mx} ${a.m} ${mx} ${c.m} ${c.l} ${c.m}` }) };
    });
    put(svg, lines.map(x => x.el));
  }
  function focus(id) {
    lines.forEach(x => { x.el.classList.toggle("is-on", x.l.v === id); x.el.classList.toggle("is-dim", !!id && x.l.v !== id); });
    Object.keys(vEls).forEach(k => { vEls[k].classList.toggle("is-on", k === id); vEls[k].classList.toggle("is-dim", !!id && k !== id); });
    people.forEach(p => { pEls[p.n].classList.toggle("is-dim", !!id && !p.links.some(l => l.v === id)); });
  }

  const tl = W.timeline && W.timeline.length ? sec(txt(P.timelineTitle, ctx, "Why the timing is now"), txt(P.timelineLede, ctx, "")) : null;
  if (tl) tl.body.append(h("ol", { class: "tl rv", style: "--ntl:" + Math.min(8, W.timeline.length) }, W.timeline.map(t => h("li", { class: t.self || t.origin ? "is-origin" : t.key ? "is-key" : "" }, h("b", null, t.y), h("span", null, t.t, " ", refs([t.src].filter(Boolean)))))));

  const ls = sec(txt(P.lessonsTitle, ctx, "What the last wave taught"), txt(P.lessonsLede, ctx, "Buyers carry these into every conversation."), { cls: "is-white" });
  const infl2 = (G.influencers && G.influencers.items) || G.gcs || [];
  ls.body.append(
    (G.failures || []).length ? h("div", { class: "grid4 rv" }, G.failures.map(f => h("div", { class: "card lesson" }, h("h3", null, f.h), h("p", null, f.t, " ", refs(f.src))))) : null,
    h("div", { style: "margin-top:26px" },
      (G.competitors || []).length ? collapse(txt(P.compareLabel, ctx, "Compare every vendor in the field"),
        table([{ t: "Company" }, { t: "Approach" }, { t: P.tasksLabel || "What it does" }, { t: P.reachLabel || "Reach" }, { t: "Go-to-market" }, { t: "Status" }, { t: "Ref" }],
          G.competitors.map(c => [h("strong", { style: "font-weight:600" }, c.n), [c.how, h("div", { class: "fineprint" }, c.hq)], c.tasks, c.reach, c.gtm, c.status, refs(c.src)]), { cls: "tbl-wide", caption: "Competitors" })) : null,
      infl2.length ? collapse(txt(P.inflTableLabel, ctx, (G.influencers && G.influencers.label) || "Influencers that pull work through"), table([{ t: (G.influencers && G.influencers.short) || "Influencer" }, { t: P.histLabel || "History" }, { t: "Why they matter" }, { t: "Angle" }, { t: "Ref" }],
        infl2.map(g => [[h("strong", { style: "font-weight:600" }, g.n), h("div", { class: "fineprint" }, g.c)], g.hist, g.why, g.ang, refs(g.src)]), { cls: "tbl-wide", caption: "Influencers" })) : null));

  const kinds = P.liveKinds || [];
  const news = L && kinds.length ? L.signals.filter(x => kinds.includes(x.kind)).slice(0, 5) : [];
  const liveSec = news.length ? sec(txt(P.liveTitle, ctx, "Watching the trail daily"), txt(P.liveLede, ctx, "Every vendor case study names a buyer that now knows the category.")) : null;
  if (liveSec) liveSec.body.append(h("div", { class: "feed on-paper rv" }, news.map(x => feedItem(x, L.runDay))));

  root.append(head);
  [how, gSec, tl, ls, liveSec].forEach(x => { if (x) root.append(x); });
  const nx = nextOf("warm");
  if (nx) root.append(nextLink(link(nx.id), txt(P.nextLabel, ctx, nx.label.toLowerCase()), txt(P.take, ctx, "")));
  requestAnimationFrame(draw);
  const ro = new ResizeObserver(draw);
  ro.observe(graph);
  return () => ro.disconnect();
}
