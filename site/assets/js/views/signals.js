/* Signals: what fired on the last run, and what each signal is worth. Tabs and labels come from REASON.pages.signals. */
import { h, put, band, sec, copyBtn, money, fshort, num, txt } from "../ui.js";
import { G, R, S, ORG, OUTBOUND_TIERS, score, activeSig, countOf, regionName } from "../core.js";
import { refs, nextLink, feedItem, KIND, runStamp, link, nextOf, NAV, eyebrowNo } from "../shared.js";
import { rich } from "./market.js";


export default function signals(root, params) {
  const P = (R.pages && R.pages.signals) || {};
  const L = S.live, C = (L && L.counts) || {};
  const ctx = { org: ORG, run: runStamp(), counts: C };
  const head = band({
    no: eyebrowNo("signals"), label: txt(P.label, ctx, "Signals"), title: txt(P.title, ctx, "What tells us the moment is now?"),
    answer: h("span", null, rich(txt(P.answer, ctx, "Every morning we scan public records and news for a reason to call. **Last run: {run}.**"))),
    kpis: (P.kpis || [{ l: "Signals found", k: "counts:signals", s: "On the last run" }, { l: "New since the last run", k: "counts:newSignals", s: "", hot: true }]).map(k => {
      const v = k.v !== undefined ? txt(k.v, ctx) : countOf(k.k);
      return { l: k.l, v: k.fmt === "money" ? money(v) : String(v), s: txt(k.s, ctx), hot: k.hot };
    })
  });

  const tabsDef = P.tabs || [{ k: "all", label: "All" }];
  let kind = params.kind && tabsDef.some(t => t.k === params.kind) ? params.kind : tabsDef[0].k;
  const tabs = h("div", { class: "seg", role: "group", "aria-label": "Filter signals" });
  const box = h("div");
  const feedSec = sec(txt(P.feedTitle, ctx, "What the scan found"), txt(P.feedLede, ctx, "The label on the left says why each item matters. A dot means new since the last run."));
  feedSec.body.append(tabs, h("div", { style: "height:14px" }), box);

  const PK = P.projectKinds || {};
  const inRegion = st => G.accounts.filter(a => a.st === st && OUTBOUND_TIERS.includes(a.tier)).map(a => ({ a, s: score(a).total })).sort((x, y) => y.s - x.s).slice(0, 3).map(x => x.a);
  function projectCard(p) {
    const size = p.area ? num(p.area) + " sq ft" : null;
    const near = inRegion(p.st);
    return h("a", { class: "pc", href: p.url, target: "_blank", rel: "noopener noreferrer" },
      h("div", { class: "pc-top" }, h("span", { class: "tag" + ((P.hotProjectKinds || []).includes(p.kind) ? " is-orange" : "") }, [p.market, PK[p.kind] || p.kind].filter(Boolean).join(" · ")), h("span", { class: "pc-v" }, p.cost ? money(p.cost) : "")),
      h("h4", null, p.name || p.address || p.title),
      p.desc ? h("p", null, p.desc) : null,
      h("p", { class: "fineprint" }, [p.holder, size, p.city, p.end ? "To " + fshort(p.end) : null].filter(Boolean).join(" · ")),
      near.length ? h("p", { class: "fineprint" }, txt(P.nearLabel, ctx, "In this market:") + " " + near.map(a => a.n).join(", ")) : null);
  }
  function itemCard(x, t) {
    const near = x.st ? inRegion(x.st) : [];
    return h("a", { class: "pc", href: x.url, target: "_blank", rel: "noopener noreferrer" },
      h("div", { class: "pc-top" }, h("span", { class: "tag is-dark" }, (x.st || (P.noRegion || "All")) + " · " + ((t && t.tag) || KIND[x.kind] || x.kind)), h("span", { class: "fineprint" }, x.date ? fshort(x.date) : "")),
      h("h4", null, x.title),
      h("p", { class: "fineprint" }, x.source),
      near.length ? h("p", { class: "fineprint" }, txt(P.helpLabel, ctx, "Could help:") + " " + near.map(a => a.n).join(", ")) : h("p", { class: "fineprint" }, txt(P.noTracked, ctx, "No tracked account in this region yet")));
  }
  function draw() {
    put(tabs, tabsDef.map(t => {
      const b = h("button", { class: "btn" + (t.k === kind ? " is-on" : ""), type: "button" }, t.label);
      b.addEventListener("click", () => { kind = t.k; draw(); });
      return b;
    }));
    if (!L) { put(box, h("p", { class: "fineprint" }, "No data from the latest run.")); return; }
    const t = tabsDef.find(x => x.k === kind) || tabsDef[0];
    const sigs = L.signals || [], projs = L.projects || [];
    if (t.view === "cards") {
      put(box, t.note ? h("p", { class: "fineprint", style: "margin-bottom:12px" }, t.note) : null,
        h("div", { class: "pcards" }, sigs.filter(x => (t.kinds || [t.k]).includes(x.kind)).map(x => itemCard(x, t))));
    } else if (t.view === "projects") {
      const list = projs.filter(p => !t.projectKind || p.kind === t.projectKind);
      const m = {}; list.forEach(p => { (m[p.market] = m[p.market] || []).push(p); });
      put(box, !t.projectKind ? h("div", { class: "toolbar", style: "margin-bottom:12px" }, Object.keys(m).map(k => h("span", { class: "tag" }, k + " " + m[k].length + " · " + money(m[k].reduce((s2, p) => s2 + (p.cost || 0), 0))))) : null,
        h("div", { class: "pcards" }, list.slice(0, t.limit || 16).map(projectCard)),
        t.kinds ? h("div", { class: "feed on-paper", style: "margin-top:14px" }, sigs.filter(x => t.kinds.includes(x.kind)).map(x => feedItem(x, L.runDay))) : null);
    } else {
      const f = t.kinds ? x => t.kinds.includes(x.kind) : x => x.kind !== "mention";
      const list = sigs.filter(f).slice(0, 30);
      put(box, list.length ? h("div", { class: "feed on-paper" }, list.map(x => feedItem(x, L.runDay))) : h("p", { class: "fineprint" }, "Nothing in this group on the last run."));
    }
  }

  const lib = sec(txt(P.libTitle, ctx, "What each signal is worth"), txt(P.libLede, ctx, "Each signal adds points to an account's score, up to the cap."), { cls: "is-white" });
  const fired = k => G.accounts.filter(a => a.tier !== "excl" && activeSig(a).has(k)).length;
  const maxW = Math.max(...G.signals.map(x => Math.abs(x.w)), 1);
  lib.body.append(h("div", { class: "sigw rv" }, h("div", { class: "sigw-r is-head" }, h("span", null, "Signal"), h("span", { class: "hide-s" }, "Effect on score"), h("span", { style: "text-align:right" }, "Points"), h("span", { class: "hide-s", style: "text-align:right" }, P.countLabel || "Accounts"), h("span", { class: "hide-s" }, "We check")), G.signals.map(x => h("div", { class: "sigw-r" },
    h("div", null, x.n, h("small", null, x.why, " ", refs(x.src))),
    h("div", { class: "sigbar", "aria-hidden": "true" }, h("i", { class: x.w < 0 ? "is-neg" : "", style: "width:" + Math.abs(x.w) / maxW * (x.w < 0 ? 40 : 60) + "%" })),
    h("strong", { style: "font-weight:600;text-align:right" }, (x.w > 0 ? "+" : "−") + Math.abs(x.w)),
    h("span", { class: "hide-s fineprint", style: "text-align:right", title: "Accounts where this signal fires" }, String(fired(x.k))),
    h("span", { class: "hide-s" }, h("span", { class: "tag" }, x.freq || ""))))));

  const srcSec = L && L.sources && L.sources.length ? sec(txt(P.sourcesTitle, ctx, "Where the data comes from"), txt(P.sourcesLede, ctx, "Green means the source updated on the last run. A source that fails keeps its last good data."), { cls: "is-dark" }) : null;
  if (srcSec) srcSec.body.append(h("div", { class: "srcs rv" }, L.sources.map(x => h(x.url ? "a" : "div", { class: "src", href: x.url || null, target: x.url ? "_blank" : null, rel: x.url ? "noopener noreferrer" : null },
    h("h4", null, h("i", { class: "dot is-" + x.status, title: x.status }), x.name), h("p", null, x.note)))));

  const sw = (G.sweeps || []).length ? sec(txt(P.sweepsTitle, ctx, "What runs itself, and what needs a person"), txt(P.sweepsLede, ctx, "Tagged sweeps run automatically. The rest are recipes for the team.")) : null;
  if (sw) sw.body.append(h("div", { class: "sweeps rv" }, G.sweeps.map(x => {
    const auto = x.auto !== undefined ? x.auto : (R.sweepStatus || {})[x.n] === "auto";
    return h("div", { class: "card sweep" },
      h("h4", null, x.n, h("span", { class: "tag " + (auto ? "is-orange" : "") }, auto ? "Automated" : x.freq)),
      h("p", null, x.what, " ", refs(x.src)),
      x.links && x.links.length ? h("div", { class: "links" }, x.links.map(l => h("a", { href: l[1], target: "_blank", rel: "noopener noreferrer" }, l[0]))) : null,
      x.example ? h("p", null, h("strong", { style: "font-weight:600" }, "Example. "), x.example[0], " ", refs(x.example.slice(1))) : null,
      x.recipe ? h("div", null, h("pre", null, x.recipe), copyBtn(x.recipe, "Copy recipe")) : null);
  })), G.sweepNote ? h("p", { class: "fineprint", style: "margin-top:12px" }, G.sweepNote) : null);

  root.append(head, feedSec, lib);
  [srcSec, sw].forEach(x => { if (x) root.append(x); });
  const nx = nextOf("signals");
  if (nx) root.append(nextLink(link(nx.id), txt(P.nextLabel, ctx, nx.label.toLowerCase()), txt(P.take, ctx, "")));
  draw();
}
