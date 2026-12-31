/* Home: the engine at a glance. Copy comes from REASON.pages.home; counts come from the data and the daily run. */
import { h, s, $$, put, money, usd2, txt, tpl } from "../ui.js";
import { G, R, S, ORG, OUTBOUND_TIERS, TIER, TIER_SHORT, FACTORS, reasonsFor, roiNow, evTotals, score, countOf, geo, geoFmt, threshold } from "../core.js";
import { feedItem, runStamp, link, NAV } from "../shared.js";

const css = (name, fb) => (getComputedStyle(document.documentElement).getPropertyValue(name) || "").trim() || fb;

/* Every bright dot is one real account. Grey dots are the wider market that the filters drop. */
function heroCanvas(cv, accts, lanesOrder) {
  const ctx = cv.getContext("2d");
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const n = lanesOrder.length;
  const LANE = {};
  lanesOrder.forEach((id, i) => { LANE[id] = (i - (n - 1) / 2) * (n > 4 ? 0.8 : 1); });
  const NEAR = 0.86, FAR = 13, GATE = 4.4;
  let W = 0, H = 0, D = 1, cx = 0, hz = 0, c = 0, k = 0, raf = 0, last = 0, on = true;
  const ACC = css("--acc-rgb", "253,88,58"), LINE = css("--hero-line", "255,190,170"), BG = css("--hero-bg", "#050505");

  const rnd = (a, b) => a + Math.random() * (b - a);
  const nodes = accts.filter(a => LANE[a.tier] !== undefined).map(a => ({ lane: LANE[a.tier], x0: rnd(-4.2, 4.2), z: rnd(NEAR, FAR), sp: rnd(0.34, 0.46), r: 0.8 + Math.min(1.3, Math.sqrt(a.rev || 30) / 18) }));
  const noise = Array.from({ length: 130 }, () => ({ x0: rnd(-5.5, 5.5), z: rnd(GATE, FAR + 4), sp: rnd(0.3, 0.5) }));

  function sprite(rgb) {
    const c2 = document.createElement("canvas"); c2.width = c2.height = 64;
    const g = c2.getContext("2d"), r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    r.addColorStop(0, `rgba(${rgb},1)`); r.addColorStop(0.18, `rgba(${rgb},.9)`); r.addColorStop(0.42, `rgba(${rgb},.22)`); r.addColorStop(1, `rgba(${rgb},0)`);
    g.fillStyle = r; g.fillRect(0, 0, 64, 64);
    return c2;
  }
  const hot = sprite(ACC), cold = sprite("236,232,226");
  const sm = t => t * t * (3 - 2 * t);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const X = (x, z) => cx + x * k / z;
  const Y = z => hz + c / z;

  function size() {
    const r = cv.getBoundingClientRect();
    D = Math.min(window.devicePixelRatio || 1, 2);
    W = r.width; H = r.height;
    cv.width = Math.round(W * D); cv.height = Math.round(H * D);
    ctx.setTransform(D, 0, 0, D, 0, 0);
    const narrow = W < 760;
    cx = narrow ? W * 0.5 : W * 0.71;
    hz = H * (narrow ? 0.2 : 0.3);
    c = (H - hz) * NEAR * 1.02;
    k = W * (narrow ? 0.3 : 0.152);
  }

  function frame(t) {
    const dt = Math.min(0.05, (t - last) / 1000 || 0.016); last = t;
    ctx.fillStyle = BG; ctx.fillRect(0, 0, W, H);
    const g = ctx.createRadialGradient(W * 0.1, -H * 0.08, 0, W * 0.1, -H * 0.08, Math.max(W, H) * 0.86);
    g.addColorStop(0, `rgba(${ACC},.42)`); g.addColorStop(0.45, `rgba(${ACC},.12)`); g.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);

    ctx.lineWidth = 1;
    const shift = (t / 1000 * 0.42) % 0.7;
    for (let z = NEAR + 0.7 - shift; z < FAR; z += 0.7) {
      ctx.strokeStyle = `rgba(${LINE},${clamp(0.16 - z * 0.011, 0.015, 0.16)})`;
      ctx.beginPath(); ctx.moveTo(0, Y(z)); ctx.lineTo(W, Y(z)); ctx.stroke();
    }
    for (let x = -9; x <= 9; x += 0.5) {
      ctx.strokeStyle = `rgba(${LINE},.06)`;
      ctx.beginPath(); ctx.moveTo(X(x, FAR), Y(FAR)); ctx.lineTo(X(x, 0.42), Y(0.42)); ctx.stroke();
    }
    Object.values(LANE).forEach(l => {
      const lg = ctx.createLinearGradient(0, Y(GATE), 0, H);
      lg.addColorStop(0, `rgba(${ACC},.04)`); lg.addColorStop(1, `rgba(${ACC},.3)`);
      ctx.strokeStyle = lg; ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.moveTo(X(l, GATE), Y(GATE)); ctx.lineTo(X(l, 0.6), Y(0.6)); ctx.stroke();
    });
    const gy = Y(GATE), gx0 = X(-2.6, GATE), gx1 = X(2.6, GATE);
    const gg = ctx.createLinearGradient(gx0, 0, gx1, 0);
    gg.addColorStop(0, `rgba(${ACC},0)`); gg.addColorStop(0.5, `rgba(${ACC},.95)`); gg.addColorStop(1, `rgba(${ACC},0)`);
    ctx.strokeStyle = gg; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(gx0, gy); ctx.lineTo(gx1, gy); ctx.stroke();
    ctx.font = "500 10.5px " + css("--mono", "monospace"); ctx.textAlign = "center";
    ctx.fillStyle = "rgba(255,255,255,.62)"; ctx.fillText("SCORE", X(0, GATE), gy - 9);

    noise.forEach(p => {
      if (!reduce) { p.z -= p.sp * dt * Math.max(0.6, p.z * 0.42); if (p.z < GATE - 0.4) { p.z = FAR + rnd(0, 4); p.x0 = rnd(-5.5, 5.5); } }
      const a = clamp((p.z - GATE) / 1.1, 0, 1) * clamp((FAR + 2 - p.z) / 3, 0, 1);
      if (a <= 0) return;
      const r = 6 / p.z + 1.4;
      ctx.globalAlpha = a * 0.34;
      ctx.drawImage(cold, X(p.x0, p.z) - r, Y(p.z) - r, r * 2, r * 2);
    });
    nodes.forEach(p => {
      if (!reduce) { p.z -= p.sp * dt * Math.max(0.55, p.z * 0.42); if (p.z < NEAR * 0.86) { p.z = FAR; p.x0 = rnd(-4.2, 4.2); } }
      const m = sm(clamp((GATE + 1.3 - p.z) / 2.4, 0, 1));
      const x = p.x0 + (p.lane - p.x0) * m;
      const a = clamp((FAR - p.z) / 2, 0, 1);
      const r = (13 / p.z + 2) * p.r;
      ctx.globalAlpha = a * (0.55 + 0.45 * m);
      ctx.drawImage(m > 0.35 ? hot : cold, X(x, p.z) - r, Y(p.z) - r, r * 2, r * 2);
    });
    ctx.globalAlpha = 1;
    if (W >= 760) {
      const counts = {}; accts.forEach(a => { counts[a.tier] = (counts[a.tier] || 0) + 1; });
      ctx.textAlign = "center"; ctx.font = "500 11px " + css("--mono", "monospace");
      Object.keys(LANE).forEach(id => {
        const x = X(LANE[id], 1.24), y = Y(1.24);
        ctx.fillStyle = "rgba(255,255,255,.9)"; ctx.fillText(String(TIER_SHORT[id]).toUpperCase(), x, y);
        ctx.fillStyle = `rgba(${ACC},1)`; ctx.fillText(String(counts[id] || 0), x, y + 15);
      });
    }
    const fade = ctx.createLinearGradient(0, H * 0.55, 0, H);
    fade.addColorStop(0, "rgba(5,5,5,0)"); fade.addColorStop(1, "rgba(5,5,5,.68)");
    ctx.fillStyle = fade; ctx.fillRect(0, 0, W * 0.6, H);
    if (on && !reduce) raf = requestAnimationFrame(frame);
  }

  size();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { if (reduce) frame(0); });
  const io = new IntersectionObserver(es => {
    const vis = es[0].isIntersecting;
    if (vis && !on) { on = true; last = performance.now(); raf = requestAnimationFrame(frame); }
    if (!vis) { on = false; cancelAnimationFrame(raf); }
  });
  io.observe(cv);
  const onR = () => { size(); if (reduce) frame(0); };
  window.addEventListener("resize", onR);
  raf = requestAnimationFrame(frame);
  return () => { on = false; cancelAnimationFrame(raf); io.disconnect(); window.removeEventListener("resize", onR); };
}

/* Connectors are measured from the cards, so the drawing survives any screen size. */
function connectors(model, svg) {
  const left = $$(".m-in", model), core = model.querySelector(".mcore"), right = $$(".m-out", model);
  function draw() {
    if (getComputedStyle(svg).display === "none") return;
    const b = model.getBoundingClientRect();
    const rel = e => { const r = e.getBoundingClientRect(); return { l: r.left - b.left, r: r.right - b.left, t: r.top - b.top, m: r.top - b.top + r.height / 2, b: r.bottom - b.top }; };
    const c = rel(core);
    const paths = [];
    left.forEach((e, i) => {
      const a = rel(e), y = c.t + 30 + i * ((c.b - c.t - 60) / Math.max(1, left.length - 1)), mx = (a.r + c.l) / 2;
      paths.push(`M${a.r} ${a.m}C${mx} ${a.m} ${mx} ${y} ${c.l} ${y}`);
    });
    right.forEach((e, i) => {
      const a = rel(e), y = c.t + 40 + i * ((c.b - c.t - 80) / Math.max(1, right.length - 1)), mx = (c.r + a.l) / 2;
      paths.push(`M${c.r} ${y}C${mx} ${y} ${mx} ${a.m} ${a.l} ${a.m}`);
    });
    const acc = css("--acc", "#fd583a");
    put(svg, paths.map(d => s("path", { d, fill: "none", stroke: "#bcb9ae", "stroke-width": 1.2 })),
      paths.map((d, i) => s("path", { d, fill: "none", stroke: acc, "stroke-width": 2.2, "stroke-linecap": "round", class: "flow", style: "animation-delay:-" + (i * 0.47).toFixed(2) + "s" })));
  }
  draw();
  const ro = new ResizeObserver(draw);
  ro.observe(model);
  return () => ro.disconnect();
}

export default function home(root) {
  const P = (R.pages && R.pages.home) || {};
  const L = S.live, C = (L && L.counts) || {};
  const accts = G.accounts.filter(a => OUTBOUND_TIERS.includes(a.tier));
  const ev = evTotals(), r = roiNow(), th = threshold();
  const bar = th !== null ? th : geo ? geo.national : null;
  const above = geo && bar !== null && bar !== undefined ? geo.items.filter(w => w[2] >= bar).length : null;
  const ctx = { org: ORG, accounts: accts.length, all: G.accounts.length, plan: money(ev.committed), events: G.events.length, above, geoCount: geo ? geo.items.length : 0, national: geo ? geoFmt(geo.national) : "", run: runStamp(), counts: C, roi: r, live: L };
  const cv = h("canvas", { "aria-hidden": "true" });

  const cta = P.cta || ["market", "See how it works →"];
  const hero = h("section", { class: "hero" }, cv,
    h("div", { class: "wrap hero-in" },
      h("h1", null, txt(P.title, ctx, "A go-to-market engine for " + ORG)),
      h("p", { class: "hero-sub" }, txt(P.sub, ctx, "Every morning it reads public data and tells {org} who to call, and why.")),
      h("div", { class: "hero-row" },
        h("a", { class: "pill", href: link(cta[0]) }, cta[1]),
        h("p", { class: "hero-note" }, txt(P.heroNote, ctx, "Each bright dot is a real account, sorted into a tier")))));

  const statusItems = (P.status || []).map(x => {
    const v = countOf(x.k);
    const shown = x.fmt === "money" ? money(v) : String(v);
    return h("span", null, h("b", null, shown), " " + x.l);
  });
  const status = h("div", { class: "status", role: "status" }, h("div", { class: "status-in" },
    h("span", null, h("i", { class: "live-dot" }), " Last updated ", h("b", null, runStamp())),
    L ? h("span", null, h("b", null, (C.sourcesOk || 0) + " of " + (C.sources || 0)), " data sources updated") : h("span", null, "The daily run has not reported yet"),
    statusItems));

  /* the model */
  const inputs = (P.inputs || []).map(i => [link(i.href), i.n, i.s, txt(i.v, ctx, String(countOf(i.count)) + (i.unit || ""))]);
  const counts = {}; accts.forEach(a => { counts[a.tier] = (counts[a.tier] || 0) + 1; });
  const outputs = OUTBOUND_TIERS.map(t => [t, TIER[t].short || TIER[t].name, (TIER[t].plain && TIER[t].plain.tag) || ""]);
  const bars = h("div", null,
    h("div", { class: "mbars", "aria-hidden": "true" }, FACTORS.map((f, i) => h("span", { class: f.rule && f.rule.type === "signals" ? "is-o" : "", style: "flex:" + f.max }))),
    h("div", { class: "mlegend" }, h("span", null, FACTORS.map(f => (f.short || f.n) + " " + f.max).join(" + ") + " = 100 points")));
  const stages = (P.stages || []).map(st => h("a", { class: "mstage", href: link(st.href) }, h("div", null, h("h4", null, st.h), h("p", null, st.p)),
    st.bars ? bars : h("ul", null, (st.li || []).map(x => h("li", null, txt(x, ctx))))));
  const svg = s("svg", { class: "model-svg", "aria-hidden": "true" });
  const outCard = P.outCard || ["Personalised outbound", "One reason per name"];
  const model = h("div", { class: "model rv" }, svg,
    h("div", { class: "model-grid" },
      h("div", { class: "model-col" }, h("h3", null, txt(P.inLabel, ctx, "1. What it reads every morning")),
        h("div", { class: "mcards" }, inputs.map(i => h("a", { class: "mcard m-in", href: i[0] }, h("span", null, h("b", null, i[1]), h("small", null, i[2])), h("em", null, i[3]))))),
      h("div", { class: "model-col" }, h("h3", null, txt(P.coreLabel, ctx, "2. How it reasons")), h("div", { class: "mcore" }, stages)),
      h("div", { class: "model-col" }, h("h3", null, txt(P.outLabel, ctx, "3. Who to call")),
        h("div", { class: "mcards" }, outputs.map(o => h("a", { class: "mcard m-out", href: link("prospects", "?tier=" + o[0]) }, h("span", null, h("b", null, o[1]), h("small", null, o[2])), h("em", null, counts[o[0]] || 0))),
          h("a", { class: "mcard is-ink-card", href: link("prospects") }, h("span", null, h("b", null, outCard[0]), h("small", null, outCard[1])), h("em", null, "→"))))),
    h("div", { class: "mloop" }, h("h3", null, txt(P.loopLabel, ctx, "4. Gets smarter")),
      h("div", { class: "mloop-track", style: "--nl:" + (P.loop || [1, 2, 3, 4]).length }, (P.loop || [["Replies", "Which reason opened the door"], ["Meetings", "Which tier converts"], ["Pilots", "Real results replace assumptions"], ["Reweight", "Scores and plays update"]]).map(x => h("div", null, h("b", null, x[0]), x[1])))));

  const sec1 = h("section", { class: "sec" }, h("div", { class: "wrap" },
    h("p", { class: "sec-eye" }, txt(P.modelEye, ctx, "How it works")),
    h("header", { class: "sec-head" }, h("h2", null, txt(P.modelTitle, ctx, "Reads. Reasons. Recommends.")), h("p", { class: "sec-lede" }, txt(P.modelLede, ctx, "The same steps run automatically every morning. Click any box for the detail."))),
    model));

  const whys = (P.whys || []).map(w => ({ k: countOf(w.count, accts), u: w.u, t: w.t, b: txt(w.b, ctx), href: link(w.href, w.q || ""), s: w.s }));
  const sec2 = whys.length ? h("section", { class: "sec is-white" }, h("div", { class: "wrap" },
    h("p", { class: "sec-eye" }, txt(P.whysEye, ctx, "The reason test")),
    h("header", { class: "sec-head" }, h("h2", null, txt(P.whysTitle, ctx, "No name without a reason")), h("p", { class: "sec-lede" }, txt(P.whysLede, ctx, "An account only makes the list for a reason we can show. These are the big ones."))),
    h("div", { class: "whys rv", style: "--nw:" + Math.min(4, whys.length) }, whys.map(w => h("a", { class: "why", href: w.href },
      h("span", { class: "why-k" }, w.k, h("small", null, w.u)),
      h("span", null, h("span", { class: "why-t" }, w.t), h("p", { class: "why-b" }, w.b), h("small", null, w.s + " →"))))))) : null;

  const kinds = P.feedKinds || null;
  const items = L ? L.signals.filter(x => (kinds ? kinds.includes(x.kind) : x.kind !== "mention")).slice(0, 7) : [];
  const sec3 = items.length ? h("section", { class: "sec is-dark" }, h("div", { class: "wrap" },
    h("p", { class: "sec-eye" }, "Latest run"),
    h("header", { class: "sec-head" }, h("h2", null, txt(P.feedTitle, ctx, "What the engine saw")), h("p", { class: "sec-lede" }, txt(P.feedLede, ctx, "Pulled from public sources on the last run. The label on the left says why it matters. A dot means new since the last run."))),
    h("div", { class: "feed rv" }, items.map(x => feedItem(x, L.runDay))),
    h("p", { style: "margin-top:22px" }, h("a", { class: "pill", href: link("signals") }, "All signals →")))) : null;

  const asked = NAV.filter(n => ((R.pages || {})[n.id] || {}).q);
  const path = (asked.length ? asked : NAV).map(n => [n.id, n.label, txt(((R.pages || {})[n.id] || {}).q, ctx, "")]);
  const sec4 = h("section", { class: "sec" }, h("div", { class: "wrap" },
    h("header", { class: "sec-head" }, h("h2", null, txt(P.pathTitle, ctx, ["", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine"][path.length] + " questions, in order")), h("p", { class: "sec-lede" }, txt(P.pathLede, ctx, "Read the site in this order. It ends with {accounts} accounts ready to contact and a {plan} event plan."))),
    h("ol", { class: "method rv", style: "grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:18px 20px" }, path.map((p, i) => h("li", null,
      h("span", { class: "method-n" }, String(i + 1).padStart(2, "0")),
      h("h3", null, h("a", { href: link(p[0]), style: "text-decoration:none" }, p[1] + " →")),
      h("p", null, p[2]))))));

  root.append(hero, status, sec1);
  if (sec2) root.append(sec2);
  if (sec3) root.append(sec3);
  root.append(sec4);
  const stop = heroCanvas(cv, accts, OUTBOUND_TIERS);
  const stop2 = connectors(model, svg);
  return () => { stop(); stop2(); };
}
