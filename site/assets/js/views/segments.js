/* Segments: who buys, how the list narrows, and exactly how a score is built. */
import { h, put, band, sec, collapse, store, txt } from "../ui.js";
import { G, R, S, ORG, SIG, TIER, TIER_SHORT, OUTBOUND_TIERS, PRESETS, FACTORS, score, factorRows } from "../core.js";
import { refs, nextLink, howto, link, nextOf, NAV, eyebrowNo } from "../shared.js";
import { rich } from "./market.js";

const n = (v, u) => h("span", null, v, h("small", null, " " + u));

/* The score always adds up in plain sight: one set of points per factor, out of 100. */
function explain(a) {
  const base = Object.keys(PRESETS)[0];
  const sc = score(a, PRESETS[base].w);
  return {
    total: sc.total,
    parts: FACTORS.map(f => {
      const p = sc.parts[f.k];
      let note = p.note;
      if (f.rule && f.rule.type === "signals") {
        const pos = (p.list || []).filter(x => x.w !== 0);
        note = pos.slice(0, 3).map(x => x.n + " " + (x.w > 0 ? "+" : "−") + Math.abs(x.w)).join(", ") + (pos.length > 3 ? ", and " + (pos.length - 3) + " more" : "") || "None yet";
      }
      return [f.n, p.pts, f.max, note, f.rule && f.rule.type === "signals"];
    })
  };
}

export default function segments(root) {
  const P = (R.pages && R.pages.segments) || {};
  const U = G.meta.unit || ["account", "accounts"];
  const count = t => G.accounts.filter(a => a.tier === t).length;
  const outbound = G.accounts.filter(a => OUTBOUND_TIERS.includes(a.tier));
  const excl = G.icp.tiers.filter(t => t.excluded).map(t => t.id);
  const inScope = G.accounts.filter(a => !excl.includes(a.tier)).length;
  const ctx = { org: ORG, accounts: G.accounts.length, inScope, outbound: outbound.length, committee: G.icp.committee.length, count, tiers: OUTBOUND_TIERS.length };

  const head = band({
    no: eyebrowNo("segments"), label: txt(P.label, ctx, "Segments"), title: txt(P.title, ctx, "Who buys, and who do we call first?"),
    answer: h("span", null, rich(txt(P.answer, ctx, "A score out of 100 decides who we call first."))),
    kpis: (P.kpis || [
      { l: U[1].charAt(0).toUpperCase() + U[1].slice(1) + " researched", v: "{accounts}", s: "From rankings and trade press" },
      { l: "Ready for outbound", v: "{outbound}", s: "Sorted into {tiers} tiers" },
      { l: "People in each decision", v: "{committee}", s: "Roles that can say yes or no" }
    ]).map(k => ({ l: k.l, v: txt(k.v, ctx), s: txt(k.s, ctx), hot: k.hot }))
  });

  const chainData = G.icp.chain || [];
  const chain = chainData.length ? sec(txt(P.chainTitle, ctx, "Why we sell to this buyer"), txt(P.chainLede, ctx, "")) : null;
  if (chain) chain.body.append(h("div", { class: "chain rv", style: "--chain-cols:" + chainData.map(c => (c.buyer ? "1.5fr" : "1fr")).join(" ") }, chainData.map(c => h("div", { class: "link" + (c.buyer ? " is-buyer" : "") },
    c.buyer ? h("span", { class: "tag is-orange" }, c.tag || "Our buyer") : null, h("h4", null, c.n), h("p", null, c.p, " ", refs(c.src))))));

  const fun = txt(P.funnel, ctx, null);
  const nar = fun ? sec(txt(P.funnelTitle, ctx, "From the market to {outbound} " + U[1]), txt(P.funnelLede, ctx, "Each step removes anyone who cannot buy from {org} yet."), { cls: "is-dark" }) : null;
  if (nar) nar.body.append(h("div", { class: "rv" },
    h("div", { class: "funnel" }, fun.map(f => h("div", { class: "fun", style: "width:" + f[3] + "%" }, h("span", null, f[2]), h("b", null, n(f[0], f[1]))))),
    h("p", { class: "fineprint", style: "margin-top:12px;color:rgba(255,255,255,.6)" }, "Bars are not to scale. ", refs(P.funnelSrc || []))));

  const tierSec = sec(txt(P.tiersTitle, ctx, "The tiers"), txt(P.tiersLede, ctx, "A tier sets the order we call and the pitch we use."), { cls: "is-white" });
  tierSec.body.append(
    h("div", { class: "grid4 rv", style: OUTBOUND_TIERS.length !== 4 ? "grid-template-columns:repeat(" + Math.min(OUTBOUND_TIERS.length, 4) + ",minmax(0,1fr))" : null }, OUTBOUND_TIERS.map(t => {
      const p = TIER[t].plain || {};
      return h("a", { class: "tcard", href: link("prospects", "?tier=" + t) },
        h("span", { class: "tcard-n" }, n(count(t), U[count(t) === 1 ? 0 : 1])),
        h("h3", null, p.label || TIER[t].short || TIER[t].name), h("small", null, p.tag || ""),
        h("p", null, p.why || TIER[t].def),
        p.action ? h("p", { class: "tcard-a" }, "→ " + p.action) : null);
    })));
  const Q = G.icp.questions || [];
  if (Q.length) tierSec.body.append(
    h("h3", { class: "sub-h" }, txt(P.treeTitle, ctx, "How an account lands in a tier")),
    howto(txt(P.treeHowto, ctx, "Ask these questions in order. An account stops at the first yes.")),
    h("div", { class: "tree rv" },
      h("div", { class: "tree-r is-head" }, h("i"), h("span", null, "Question"), h("span", null, "If yes, goes to"), h("span", { style: "text-align:right" }, U[1].charAt(0).toUpperCase() + U[1].slice(1))),
      Q.map((r, i) => h("div", { class: "tree-r is-" + (r[3] || (OUTBOUND_TIERS.includes(r[2]) ? "tier" : "out")) }, h("i", null, String(i + 1)), h("b", null, r[0]), h("em", null, r[1]), h("strong", null, count(r[2]))))));
  if (G.icp.disq && G.icp.disq.length) tierSec.body.append(h("div", { style: "margin-top:22px" }, collapse(txt(P.disqLabel, ctx, "Who we say no to, early"), h("ul", { class: "list" }, G.icp.disq.map(d => h("li", null, d))))));

  /* the score */
  const labSec = sec(txt(P.scoreTitle, ctx, "How an account earns a score out of 100"), txt(P.scoreLede, ctx, "We ask " + FACTORS.length + " questions and add up the points. Higher score, sooner the call."));
  const pos = G.signals.filter(x => x.w > 0).sort((a, b) => b.w - a.w);
  const negs = G.signals.filter(x => x.w < 0);
  labSec.body.append(h("div", { class: "factors rv", style: "--nf1:" + Math.max(1, FACTORS.length - 1) }, FACTORS.map(f => {
    const isSig = f.rule && f.rule.type === "signals";
    const rows = isSig ? [...pos.slice(0, 5).map(x => [x.n, "+" + x.w]), pos.length > 5 ? ["…and " + (pos.length - 5) + " more", ""] : null, ...negs.map(x => [x.n, "−" + Math.abs(x.w)])].filter(Boolean) : factorRows(f);
    return h("div", { class: "fac" + (isSig ? " is-sig" : "") },
      h("div", { class: "fac-top" }, h("h3", null, f.n), h("span", { class: "fac-max" }, f.max, h("small", null, " pts max"))),
      h("p", { class: "fac-q" }, f.q || ""),
      h("ul", null, rows.map(r => h("li", null, h("span", null, r[0]), h("b", null, r[1])))));
  })));

  const ex = h("div", { class: "sum rv", "aria-live": "polite", style: "--nf:" + FACTORS.length });
  const exTitle = h("h3", { class: "sub-h" }, "");
  let picked = null;
  function drawExample(a) {
    picked = a;
    const e = explain(a);
    exTitle.textContent = "Example: how " + a.n + " scored " + e.total;
    put(ex, e.parts.map((p, i) => [
      h("div", { class: "sum-p" + (p[4] ? " is-sig" : "") }, h("span", { class: "sum-v" }, p[1], h("small", null, " of " + p[2])), h("b", null, p[0]), h("p", null, p[3])),
      h("span", { class: "sum-op", "aria-hidden": "true" }, i < e.parts.length - 1 ? "+" : "=")
    ]), h("div", { class: "sum-t" }, h("span", { class: "sum-v" }, e.total), h("b", null, "out of 100")));
  }

  const ROW = 46, TOP = Math.min(10, outbound.length);
  const rows = {};
  const body = h("div", { class: "lb-body", style: "height:" + ROW * TOP + "px" });
  outbound.forEach(a => {
    const rk = h("span", { class: "lb-rk" }, "");
    const cells = FACTORS.map(() => h("span", { class: "lb-n" }, ""));
    const sc = h("b", { class: "lb-sc" }, "");
    const fill = h("i");
    const row = h("button", { class: "lb-r", type: "button", style: "height:" + ROW + "px" },
      rk, h("span", { class: "lb-name" }, a.n, h("small", null, TIER_SHORT[a.tier])), cells,
      h("span", { class: "lb-total" }, sc, h("span", { class: "lb-bar" }, fill)));
    row.addEventListener("click", () => { drawExample(a); syncRows(); exTitle.scrollIntoView({ behavior: "smooth", block: "center" }); });
    rows[a.id] = { a, row, rk, cells, sc, fill };
    body.append(row);
  });

  const prioBtns = {};
  const prioNote = h("p", { class: "fineprint", style: "margin-top:10px" });
  const prio = h("div", { class: "prio", style: "--np:" + Math.min(4, Object.keys(PRESETS).length) }, Object.keys(PRESETS).map(k => {
    const p = PRESETS[k];
    const b = h("button", { class: "prio-b", type: "button" }, h("b", null, p.n), h("span", null, p.d || ""));
    b.addEventListener("click", () => { S.weights = Object.assign({}, p.w); store.set("weights", S.weights); sync(); });
    prioBtns[k] = b;
    return b;
  }));
  const sliders = {};
  const sl = h("div", { class: "row5 on-light", style: "--nf:" + FACTORS.length }, FACTORS.map(f => {
    const out = h("output", null, "");
    const i = h("input", { type: "range", min: "0", max: "3", step: "0.5", value: S.weights[f.k], "aria-label": f.n + " weight" });
    i.addEventListener("input", () => { S.weights[f.k] = parseFloat(i.value); store.set("weights", S.weights); sync(); });
    sliders[f.k] = [i, out];
    return h("div", { class: "slider" }, h("label", null, f.n, out), i);
  }));

  function syncRows() { Object.values(rows).forEach(r => r.row.classList.toggle("is-pick", picked && r.a.id === picked.id)); }
  function sync() {
    Object.keys(sliders).forEach(k => { sliders[k][0].value = S.weights[k]; sliders[k][1].textContent = S.weights[k] + " times"; });
    let active = null;
    Object.keys(prioBtns).forEach(k => {
      const on = Object.keys(PRESETS[k].w).every(x => PRESETS[k].w[x] === S.weights[x]);
      prioBtns[k].classList.toggle("is-on", on);
      if (on && !active) active = k;
    });
    prioNote.textContent = active === Object.keys(PRESETS)[0] ? "Points in each row add up to the score." : "Points show the base score. The total applies the priority you picked.";
    const ranked = outbound.map(a => ({ a, s: score(a) })).sort((x, y) => y.s.total - x.s.total || (y.a.rev || 0) - (x.a.rev || 0));
    ranked.forEach((r, i) => {
      const e = rows[r.a.id];
      e.row.style.transform = "translateY(" + Math.min(i, TOP) * ROW + "px)";
      e.row.style.opacity = i < TOP ? 1 : 0;
      e.row.tabIndex = i < TOP ? 0 : -1;
      e.rk.textContent = i + 1;
      FACTORS.forEach((f, j) => { e.cells[j].textContent = r.s.parts[f.k].pts; });
      e.sc.textContent = r.s.total;
      e.fill.style.width = r.s.total + "%";
    });
    if (!picked && ranked.length) drawExample(ranked[0].a);
    syncRows();
  }

  labSec.body.append(exTitle, ex,
    h("h3", { class: "sub-h" }, txt(P.topTitle, ctx, "The top " + TOP + " today")),
    howto(txt(P.topHowto, ctx, "Each row is one account. Click a row to see its score worked out above.")),
    h("div", { class: "lb card rv", style: "--nf:" + FACTORS.length },
      h("div", { class: "lb-h" }, h("span", null, "Rank"), h("span", null, U[0].charAt(0).toUpperCase() + U[0].slice(1)), FACTORS.map(f => h("span", { class: "lb-n" }, f.short || f.n, h("small", null, "out of " + f.max))), h("span", null, "Score", h("small", null, "out of 100"))),
      body),
    h("h3", { class: "sub-h" }, txt(P.prioTitle, ctx, "What if {org}'s priority changes?")),
    howto(txt(P.prioHowto, ctx, "Pick a priority and the ranking above re-sorts itself.")),
    prio, prioNote,
    h("div", { style: "margin-top:12px" }, collapse(txt(P.fineLabel, ctx, "Fine-tune the weights yourself"), sl)));

  const cm = sec(txt(P.committeeTitle, ctx, "Who is in the room"), txt(P.committeeLede, ctx, G.icp.committee.length + " roles touch the decision."), { cls: "is-white" });
  cm.body.append(h("div", { class: "roles rv" }, G.icp.committee.map(c => h("div", { class: "role" + (c.tag ? " is-key" : "") },
    h("h4", null, c.r, c.tag ? h("span", { class: "tag is-orange" }, c.tag) : null),
    h("p", null, h("b", null, "Cares about: "), c.care),
    h("p", null, h("b", null, "Worries about: "), c.fear),
    h("p", null, h("b", null, "How to win them: "), c.win)))));

  root.append(head);
  [chain, nar, tierSec, labSec, cm].forEach(x => { if (x) root.append(x); });
  const nx = nextOf("segments");
  if (nx) root.append(nextLink(link(nx.id), txt(P.nextLabel, ctx, nx.label.toLowerCase()), txt(P.take, ctx, "")));
  sync();
}
