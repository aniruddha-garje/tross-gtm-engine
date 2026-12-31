/* What next: the proposal. The same engine, pointed at the next market, product line or segment. */
import { h, put, band, sec, list, num, txt, SYM } from "../ui.js";
import { G, R, S, ORG, geo, geoFmt } from "../core.js";
import { hasTiles, tileGrid } from "../tiles.js";
import { refs, link, eyebrowNo } from "../shared.js";
import { rich } from "./market.js";

export default function next(root) {
  const N = R.next || {};
  const items = N.items || [];
  const L = S.live;
  const SER = (L && ((L.geo && L.geo.series) || (L.wages && L.wages.trades))) || {};
  const ctx = { org: ORG, live: L, series: SER, items };
  let cur = N.default && items.some(i => i.id === N.default) ? N.default : (items[0] && items[0].id);

  const kpis = (N.kpis || []).map(k => ({ l: k.l, v: txt(k.v, ctx, "n/a"), s: txt(k.s, ctx), hot: k.hot }));
  const no = eyebrowNo("next");
  const head = band({ no, label: N.label || "What next", title: N.title || "One engine. The next market.", answer: N.answer ? rich(txt(N.answer, ctx)) : null, kpis: kpis.length ? kpis : null });
  root.append(head);

  /* The picker. A tile map when the daily run has a regional series for the item, cards otherwise. */
  if (items.length) {
    const useMap = hasTiles() && items.some(i => SER[i.id] && SER[i.id].states);
    const tabs = h("div", { class: "tradeg", role: "tablist", "aria-label": N.pickLabel || "Options", style: "--nx:" + Math.min(items.length, 5) });
    const detail = h("div", { class: (useMap ? "mapwrap" : "nextcard") + " rv", style: "margin-top:14px" });
    const tSec = sec(N.pickTitle || "Pick one", txt(N.pickLede, ctx), { cls: "is-dark" });
    tSec.body.append(tabs, detail);

    const side = h("div", { class: "card is-dark" });
    let grid = null;
    if (useMap) {
      const classFor = st => {
        const t = SER[cur]; const w = t && t.states && t.states[st];
        if (!w) return "is-none";
        const x = w / (t.national || w);
        return x < 1 ? "is-below" : x < 1.15 ? "is-a1" : x < 1.35 ? "is-a2" : "is-a3";
      };
      const fmt = v => N.tileFmt === "round" || (geo && geo.fmt === "usd2") ? SYM + Math.round(v) : geoFmt(v);
      grid = tileGrid(() => {}, classFor, st => { const t = SER[cur]; const w = t && t.states && t.states[st]; return w ? fmt(w) : ""; });
      const lg = N.legend || ["35%+ over the national figure", "15 to 35% over", "Just over", "Below", "No estimate"];
      detail.append(h("div", { class: "card is-dark" }, grid,
        h("div", { class: "legend" }, ["is-a3", "is-a2", "is-a1", "is-below", "is-none"].map((c, i) => h("span", null, h("i", { class: c }), lg[i])))), side);
    } else detail.append(side);

    const draw = () => {
      put(tabs, items.map(t => {
        const b = h("button", { class: "trade" + (t.id === cur ? " is-on" : ""), type: "button", role: "tab", "aria-selected": String(t.id === cur) }, h("small", null, t.status || ""), h("h4", null, t.n));
        b.addEventListener("click", () => { cur = t.id; draw(); });
        return b;
      }));
      if (grid) grid.update(null);
      const d = items.find(t => t.id === cur), w = SER[cur] || {};
      const top = Object.entries(w.states || {}).sort((a, b) => b[1] - a[1]).slice(0, 3);
      const rows = (d.rows || []).slice();
      if (top.length) rows.unshift([N.topLabel || "Highest regions", top.map(x => x[0] + " " + geoFmt(x[1])).join(", ")]);
      put(side,
        d.occ || d.code ? h("p", { class: "card-t" }, [d.occ, d.code].filter(Boolean).join(" · ")) : null,
        w.national ? h("div", { class: "big" }, h("span", null, geoFmt(w.national), h("small", null, geo && geo.unit ? geo.unit : ""))) : (d.big ? h("div", { class: "big" }, d.big) : null),
        w.national || d.bigNote ? h("p", { class: "fineprint", style: "color:rgba(255,255,255,.6)" }, w.national ? (N.seriesNote || "National figure") + (w.jobs ? ". " + num(w.jobs) + " " + (N.jobsWord || "workers") + " nationwide." : "") : d.bigNote) : null,
        h("dl", { class: "kv" }, rows.map(r => h("div", null, h("dt", null, r[0]), h("dd", null, r[1])))),
        d.note ? h("p", { class: "fineprint", style: "color:rgba(255,255,255,.75);margin-top:12px" }, d.note, " ", refs(d.src)) : null);
    };
    root.append(tSec);
    draw();
  }

  const knobs = N.knobs || [];
  if (knobs.length) {
    const kSec = sec(N.knobsTitle || "What changes, what carries over", txt(N.knobsLede, ctx, "Adding the next one is a config change, not a rebuild."), { cls: "is-white" });
    const swap = knobs.filter(k => k[2] === "swap"), keep = knobs.filter(k => k[2] !== "swap");
    kSec.body.append(h("div", { class: "knobs rv" },
      h("div", null, h("div", { class: "knob-h" }, N.swapLabel || "Changes each time"), swap.map(k => h("div", { class: "knob" }, h("b", null, k[0]), h("span", null, k[1])))),
      h("div", null, h("div", { class: "knob-h is-keep" }, N.keepLabel || "Carries over"), keep.map(k => h("div", { class: "knob" }, h("b", null, k[0]), h("span", null, k[1]))))),
      N.knobsNote ? h("p", { class: "fineprint", style: "margin-top:14px" }, txt(N.knobsNote, ctx), " ", refs(N.knobsSrc), N.knobsNote2 ? " " + txt(N.knobsNote2, ctx) : null) : null);
    root.append(kSec);
  }

  if ((G.plan30 || []).length) {
    const plan = sec(N.planTitle || "The first 30 days", txt(N.planLede, ctx, "If we start now."));
    plan.body.append(h("div", { class: "weeks rv", style: "--nw:" + Math.min(G.plan30.length, 4) }, G.plan30.map(w => h("div", { class: "week" }, h("h4", null, w.w), h("small", null, w.d), list(w.items)))));
    root.append(plan);
  }

  const A = N.ask || {};
  const ctas = A.ctas || [{ label: "Work the list", to: "prospects" }, { label: "Open the playbook", to: "library", ghost: true }];
  root.append(h("section", { class: "sec is-dark" }, h("div", { class: "wrap" },
    h("p", { class: "sec-eye" }, A.eyebrow || "The proposal"),
    h("header", { class: "sec-head" }, h("h2", null, txt(A.title, ctx, "Run this for every market " + ORG + " enters")), h("p", { class: "sec-lede" }, txt(A.lede, ctx, "Same daily engine, same reasoning, one more market each time."))),
    h("div", { class: "toolbar" }, ctas.map(c => h("a", { class: "pill" + (c.ghost ? " is-ghost" : ""), href: c.href || link(c.to) }, c.ghost ? c.label : c.label + " →"))))));
}
