/* Market: where the product pays for itself. A region metric (wage, spend, density...) against the
   company's own value model. Every label lives in REASON.pages.market; the model lives in GTM.roi. */
import { h, put, sec, steps, collapse, field, table, copyBtn, store, usd2, num, money, txt, tpl, SYM } from "../ui.js";
import { G, R, S, ORG, regionName, GEOV, geo, geoFmt, geoNat, hasRoi, roiNow, roiForRegion, threshold, applyPreset, marketJobs, FACTORS, factorRows, OUTBOUND_TIERS } from "../core.js";
import { refs, nextLink, howto, link, nextOf, NAV, eyebrowNo } from "../shared.js";
import { tileGrid, hasTiles } from "../tiles.js";

/* **bold** in copy becomes strong text. */
export function rich(text) {
  const parts = String(text || "").split(/\*\*(.+?)\*\*/g);
  return parts.map((p, i) => (i % 2 ? h("strong", null, p) : p));
}
const unitSpan = v => h("span", null, v, geo && geo.unit && /\d/.test(String(v)) ? h("small", null, geo.unit) : null);
const UNIT = (G.meta && G.meta.unit) || ["account", "accounts"];
/* Tiles have room for about four characters: $54, ₹22K, 38%. */
const shortV = v => { if (!geo) return String(v); const f = geo.fmt; if (f === "usd2" || f === "usd") return Math.abs(v) >= 1000 ? money(v) : SYM + Math.round(v); if (f === "inr" || f === "money" || Math.abs(v) >= 10000) return money(v).replace(SYM, f === "inr" || f === "money" ? SYM : ""); return geoFmt(v); };

export default function market(root) {
  const P = (R.pages && R.pages.market) || {};
  const L = S.live;
  if (!geo && !hasRoi) {
    root.append(h("section", { class: "band" }, h("div", { class: "wrap" }, h("h1", { tabindex: "-1" }, txt(P.title, {}, "Market")), h("p", { class: "answer" }, "This engine has no market model yet."))));
    return;
  }
  const items = geo ? geo.items : [];
  const ranked = items.slice().sort((a, b) => b[2] - a[2]);
  const top = ranked[0];
  let sel = P.selected || (top ? top[0] : null);
  /* Regions where the product wins: above break-even when the model has one, else above the national figure. */
  const above = () => { const t = threshold(); const bar = t === null ? geoNat() : t; return bar === null || bar === undefined ? null : items.filter(w => w[2] >= bar).length; };
  const ctxFn = () => {
    const r = roiNow(), t = threshold();
    const n = above();
    return { org: ORG, n, rest: n === null ? 0 : items.length - n, total: items.length, top: top ? { name: top[1], value: geoFmt(top[2]), code: top[0] } : {}, national: geoFmt(geoNat()), threshold: t === null || !isFinite(t) ? (P.noThreshold || "None") : geoFmt(t), roi: r, year: (L && L.geo && L.geo.year) || (L && L.wages && L.wages.year) || geo.year || "" };
  };

  const answer = h("p", { class: "answer" });
  const kpiEls = [];
  const head = h("section", { class: "band" }, h("div", { class: "wrap" },
    h("p", { class: "eyebrow" }, eyebrowNo("market") ? h("span", { class: "eyebrow-n" }, eyebrowNo("market")) : null, txt(P.label, {}, "Market")),
    h("h1", { tabindex: "-1" }, txt(P.title, ctxFn(), "Where does {org} pay for itself?")), answer,
    h("dl", { class: "kpis", style: "--nk:" + Math.min(4, Math.max(1, (P.kpis || []).length)) }, (P.kpis || []).map((k, i) => { const dd = h("dd", null, ""); kpiEls.push([k, dd]); return h("div", { class: "kpi" + (k.hot ? " is-hot" : "") }, h("dt", null, k.l), dd, k.s ? h("span", { class: "kpi-s" }, txt(k.s, ctxFn())) : null); }))));

  /* map */
  const side = h("div", { class: "card is-dark" });
  const classFor = st => {
    const w = GEOV[st]; if (w === undefined) return "is-none";
    const t = threshold();
    if (t !== null) { const x = w / t; return x < 1 ? "is-below" : x < 1.2 ? "is-a1" : x < 1.5 ? "is-a2" : "is-a3"; }
    const x = w / (geoNat() || w); return x < 1 ? "is-below" : x < 1.15 ? "is-a1" : x < 1.35 ? "is-a2" : "is-a3";
  };
  const grid = hasTiles() ? tileGrid(st => { sel = st; draw(); }, classFor, st => (GEOV[st] === undefined ? "" : shortV(GEOV[st]))) : null;
  const sliders = h("div", { class: "sliders", style: "--ns:" + Math.min(4, Math.max(1, ((G.roi && G.roi.sliders) || []).length)) });
  ((G.roi && G.roi.sliders) || []).forEach(d => {
    const fmt = typeof d[5] === "function" ? d[5] : v => String(v);
    const out = h("output", null, fmt(S.roi[d[0]]));
    const i = h("input", { type: "range", min: d[2], max: d[3], step: d[4], value: S.roi[d[0]], "aria-label": d[1] });
    i.addEventListener("input", () => { S.roi[d[0]] = parseFloat(i.value); out.textContent = fmt(S.roi[d[0]]); store.set("roi", S.roi); draw(); });
    sliders.append(h("div", { class: "slider" }, h("label", null, d[1], out), i));
  });
  const LG = P.legend || (threshold() !== null
    ? ["50%+ above break-even", "20 to 50% above", "Up to 20% above", "Below break-even", "No data"]
    : ["35%+ over the national figure", "15 to 35% over", "Just over", "Below", "No data"]);
  const legend = h("div", { class: "legend" }, ["is-a3", "is-a2", "is-a1", "is-below", "is-none"].map((c, i) => h("span", null, h("i", { class: c }), LG[i])));
  let mapSec = null;
  if (grid) {
    mapSec = sec(txt(P.mapTitle, ctxFn(), "Move the inputs. Watch the map."), txt(P.mapLede, ctxFn(), "Coloured regions: {org} wins on cost. Grey regions: sell speed and capacity instead."), { cls: "is-dark" });
    mapSec.body.append(h("div", { class: "mapwrap rv" }, h("div", { class: "card is-dark" }, howto(txt(P.mapHowto, ctxFn(), "Each tile is a region and its value. Click one. Drag a slider to see regions flip.")), grid, legend, sliders,
      P.sliderNote ? h("p", { class: "fineprint", style: "margin-top:12px;color:rgba(255,255,255,.55)" }, txt(P.sliderNote, ctxFn())) : null), side));
  }

  /* ranked */
  const barsBox = h("div", { class: "bars bars-pad" });
  const tblBox = h("div", { hidden: true });
  const toggle = h("button", { class: "btn", type: "button", "aria-pressed": "false" }, "Show table");
  toggle.addEventListener("click", () => {
    const t = tblBox.hidden; tblBox.hidden = !t; barsBox.hidden = t;
    toggle.textContent = t ? "Show chart" : "Show table"; toggle.setAttribute("aria-pressed", String(t));
  });
  const rankSec = geo ? sec(txt(P.rankTitle, ctxFn(), "Region by region"), txt(P.rankLede, ctxFn(), (geo.metric || "") + ", by region."), { cls: "is-white" }) : null;
  if (rankSec) rankSec.body.append(h("div", { class: "toolbar spread", style: "margin-bottom:8px" }, howto(txt(P.rankHowto, ctxFn(), "Solid line: break-even. Dashed line: national figure. * Small sample.")), toggle), barsBox, tblBox);

  /* metros and special cases */
  const metros = L && ((L.geo && L.geo.metros) || (L.wages && L.wages.metros)) ? Object.entries((L.geo && L.geo.metros) || L.wages.metros).sort((a, b) => b[1] - a[1]) : [];
  const extra = (geo && geo.extra) || [];
  let metroSec = null;
  if (metros.length || extra.length) {
    const mMax = Math.max(...extra.map(x => x.v), ...metros.map(m => m[1]), 1) * 1.07;
    metroSec = sec(txt(P.metroTitle, ctxFn(), "Averages hide the city"), txt(P.metroLede, ctxFn(), ""));
    metroSec.body.append(h("div", { class: "card rv" }, h("div", { class: "bars" },
      extra.map(x => h("div", { class: "bar-r" }, h("span", { class: "bl" }, x.l), h("span", { class: "bar-t" }, h("span", { class: "bar-f is-above", style: "width:" + (x.v / mMax * 100) + "%" })), h("span", { class: "bar-v" }, geoFmt(x.v)))),
      metros.map(m => h("div", { class: "bar-r" }, h("span", { class: "bl" }, m[0]), h("span", { class: "bar-t" }, h("span", { class: "bar-f", style: "width:" + (m[1] / mMax * 100) + "%" })), h("span", { class: "bar-v" }, geoFmt(m[1]))))),
      P.metroNote ? h("p", { class: "fineprint", style: "margin-top:12px" }, txt(P.metroNote, ctxFn()), " ", refs(P.metroSrc || [])) : null));
  }

  /* method */
  const methodSec = P.method ? sec(txt(P.methodTitle, ctxFn(), "How we benchmarked"), null, { cls: "is-white" }) : null;
  if (methodSec) {
    methodSec.body.append(steps(P.method));
    const gf = FACTORS.find(f => f.rule && f.rule.type === "geo");
    if (gf) {
      const rows = factorRows(gf).filter(r => r[0] !== (gf.rule.elseLabel || "Unknown")).slice().sort((a, b) => a[1] - b[1]);
      methodSec.body.append(h("div", { style: "margin-top:34px" },
        h("p", { class: "card-t" }, txt(P.bandTitle, ctxFn(), "How the metric feeds the score: " + (gf.n || "").toLowerCase() + " points, out of " + gf.max)),
        h("div", { class: "stepband" }, rows.map(b => h("div", null, h("b", null, b[1] + " pts"), b[0])))));
    }
    const ch = L && ((L.geo && L.geo.changed) || (L.wages && L.wages.changed));
    if (ch && ch.length) methodSec.body.append(h("p", { class: "fineprint", style: "margin-top:16px" }, h("span", { class: "tag is-orange" }, "Live check"), " The daily run re-read " + (geo.sourceShort || "the source") + " and corrected: ",
      ch.map(c => c.name + " " + geoFmt(c.research) + " → " + geoFmt(c.live)).join(", "), "."));
  }

  /* facts */
  const facts = G.marketFacts && G.marketFacts.length ? sec(txt(P.factsTitle, ctxFn(), "Why now"), null) : null;
  if (facts) facts.body.append(h("div", { class: "grid4 rv" }, G.marketFacts.slice(0, 4).map(f => h("div", { class: "card" }, h("div", { class: "big", style: "font-size:clamp(30px,3vw,44px)" }, f.v), h("p", { class: "fineprint", style: "margin-top:8px" }, f.t, " ", refs(f.src))))),
    G.marketFacts.length > 4 ? h("div", { class: "grid3", style: "margin-top:16px" }, G.marketFacts.slice(4).map(f => h("div", { class: "card" }, h("div", { class: "big", style: "font-size:clamp(26px,2.4vw,36px)" }, f.v), h("p", { class: "fineprint", style: "margin-top:8px" }, f.t, " ", refs(f.src))))) : null);

  const roiSec = hasRoi ? sec(txt(P.roiTitle, ctxFn(), "The full value model"), txt(P.roiLede, ctxFn(), "Every input is editable. Replace the placeholders with {org}'s own numbers."), { cls: "is-white" }) : null;
  if (roiSec) roiSec.body.append(renderRoi(() => draw()),
    G.roi.notes && G.roi.notes.length ? h("div", { style: "margin-top:20px" }, collapse("Assumptions behind the model", h("ul", { class: "list fineprint" }, G.roi.notes.map(n => h("li", null, n[0], " ", refs(n.slice(1))))))) : null);

  function draw() {
    const ctx = ctxFn();
    put(answer, rich(txt(P.answer, ctx, "")));
    kpiEls.forEach(([k, dd]) => { const v = txt(k.v, ctx); put(dd, k.geoUnit ? unitSpan(v) : v); });
    if (grid) grid.update(sel);

    if (grid && sel) {
      const w = GEOV[sel], name = regionName(sel);
      const inRegion = G.accounts.filter(a => a.st === sel && a.tier !== "excl");
      const jobs = marketJobs(sel);
      const body = [h("p", { class: "card-t" }, txt(P.sideLabel, ctx, "Selected region")), h("h3", { class: "side-h" }, name)];
      if (w === undefined) {
        body.push(h("p", { class: "fineprint", style: "color:rgba(255,255,255,.6);margin-top:10px" }, txt(P.noData, ctx, "No estimate published here. Accounts in this region score the average points.")));
      } else {
        const rr = roiForRegion(sel);
        body.push(h("div", { class: "big", style: "margin-top:10px" }, unitSpan(geoFmt(w))));
        const lw = L && L.geo && L.geo.items && L.geo.items[sel] ? L.geo.items[sel] : L && L.wages && L.wages.states && L.wages.states[sel];
        const kvRows = ((rr && rr.regionRows) || []).slice();
        if (lw && lw.jobs && P.jobsLabel) kvRows.push([P.jobsLabel, num(lw.jobs)]);
        if (rr) body.push(h("div", { class: "verdict" + (rr.good ? " is-cost" : "") }, h("span", null, h("strong", null, (rr.short || rr.verdict).title + " "), (rr.short || rr.verdict).text)));
        if (kvRows.length) body.push(h("dl", { class: "kv" }, kvRows.map(x => h("div", null, h("dt", null, x[0]), h("dd", null, x[1])))));
      }
      if (jobs) body.push(h("p", { class: "fineprint", style: "color:rgba(255,255,255,.75);margin-top:12px" }, h("span", { class: "live-dot", style: "margin-right:7px" }), tpl(P.liveJobs || "{n} live projects, worth {value}", { n: jobs.n, value: money(jobs.value) })));
      if (inRegion.length) body.push(h("p", { class: "card-t", style: "margin:16px 0 8px" }, inRegion.length + " " + (inRegion.length === 1 ? UNIT[0] : UNIT[1]) + " on our list"),
        h("div", { class: "chips" }, inRegion.slice(0, 7).map(a => h("a", { class: "chip is-dark-chip", href: link("prospects", "?tier=" + (OUTBOUND_TIERS.includes(a.tier) ? a.tier : OUTBOUND_TIERS[0])) }, a.n))));
      put(side, body);
    }

    if (geo) {
      const t = threshold(), r = roiNow();
      const xMax = geo.xMax || Math.ceil((ranked[0] ? ranked[0][2] : 1) * 1.1);
      const pct = v => Math.min(100, v / xMax * 100);
      const flip = t !== null && isFinite(t) && geoNat() && t > geoNat();
      const refLine = (v, label, solid) => h("span", { class: "bar-ref" + (solid ? " is-solid" : "") + (flip ? " is-flip" : ""), style: "left:" + pct(v) + "%" }, h("span", null, label));
      put(barsBox,
        h("div", { class: "bars-ref", "aria-hidden": "true" }, geoNat() ? refLine(geoNat(), (geo.natShort || "Avg") + " " + geoFmt(geoNat())) : null, t !== null && isFinite(t) ? refLine(Math.min(t, xMax), ((r && r.thresholdLabel) || "Break-even") + " " + geoFmt(t), true) : null),
        ranked.map(d => h("div", { class: "bar-r", title: d[1] + " " + geoFmt(d[2]) + (d[3] ? ", small sample" : "") },
          h("span", { class: "bl" }, h("span", { class: "bl-full" }, d[1] + (d[3] ? "*" : "")), h("span", { class: "bl-abbr" }, d[0])),
          h("span", { class: "bar-t" }, h("span", { class: "bar-f" + (t !== null && d[2] >= t ? " is-above" : "") , style: "width:" + pct(d[2]) + "%" })),
          h("span", { class: "bar-v" }, geoFmt(d[2])))));
      put(tblBox, table([{ t: geo.regionLabel || "Region" }, { t: geo.short || "Value", cls: "num" }].concat(geo.loaded ? [{ t: geo.loaded.label, cls: "num" }] : []).concat([{ t: geo.sampleLabel || "Sample" }]),
        ranked.map(w2 => [w2[1], geoFmt(w2[2])].concat(geo.loaded ? [geoFmt(w2[2] * geo.loaded.factor)] : []).concat([w2[3] ? "Small" : "Standard"])), { caption: geo.metric || "Values by region" }));
    }
  }

  root.append(head);
  [mapSec, rankSec, metroSec, methodSec, facts, roiSec].forEach(x => { if (x) root.append(x); });
  const nx = nextOf("market");
  if (nx) root.append(nextLink(link(nx.id), txt(P.nextLabel, ctxFn(), nx.label.toLowerCase()), txt(P.take, ctxFn(), "")));
  draw();
}

function renderRoi(onChange) {
  const RO = G.roi;
  const wrap = h("div", { class: "roi on-light" });
  const form = h("div");
  const out = h("div", { "aria-live": "polite" });
  const inputs = {};
  let presetSel = null;
  function numInput(f) {
    const i = h("input", { type: "number", inputmode: "decimal", step: f.step || "1", min: f.min === undefined ? "0" : f.min, value: S.roi[f.k] });
    i.addEventListener("input", () => {
      const v = parseFloat(i.value);
      if (!isNaN(v) && v >= 0) {
        S.roi[f.k] = v;
        if (presetSel && (RO.presetKeys || []).includes(f.k)) { S.roi.preset = "custom"; presetSel.value = "custom"; }
        store.set("roi", S.roi); draw(); onChange();
      }
    });
    inputs[f.k] = i;
    return field(f.l, i, f.hint);
  }
  (RO.inputs || []).forEach(g => {
    const fs = h("fieldset", null, h("legend", null, g.legend));
    if (g.preset && RO.presets && RO.presets.length) {
      presetSel = h("select", null, RO.presets.map(p => h("option", { value: p.id }, p.label + (p.tag ? " (" + p.tag + ")" : ""))), h("option", { value: "custom" }, "Custom"));
      presetSel.value = S.roi.preset || "custom";
      presetSel.addEventListener("change", () => {
        if (presetSel.value === "custom") return;
        applyPreset(presetSel.value);
        Object.keys(inputs).forEach(k => { inputs[k].value = S.roi[k]; });
        draw(); onChange();
      });
      fs.append(h("div", { style: "margin-bottom:10px" }, field("Preset", presetSel)));
    }
    for (let i = 0; i < g.fields.length; i += 2) {
      const pair = g.fields.slice(i, i + 2);
      fs.append(pair.length === 2 ? h("div", { class: "row2" }, pair.map(numInput)) : numInput(pair[0]));
    }
    form.append(fs);
  });
  const reset = h("button", { class: "btn", type: "button" }, "Reset inputs");
  reset.addEventListener("click", () => {
    Object.assign(S.roi, RO.defaults);
    if (RO.presets && RO.presets.length) applyPreset(RO.defaults.preset || RO.presets[0].id); else store.set("roi", S.roi);
    Object.keys(inputs).forEach(k => { inputs[k].value = S.roi[k]; });
    if (presetSel) presetSel.value = S.roi.preset || "custom";
    draw(); onChange();
  });
  form.append(h("div", { class: "toolbar" }, reset, copyBtn(() => (roiNow().summary || ""), "Copy summary")));

  const kv = (k, v, sub) => h("div", null, h("dt", null, k), h("dd", null, h("strong", { style: "font-weight:500" }, v), sub ? h("div", { class: "fineprint" }, sub) : null));
  function draw() {
    const r = roiNow();
    put(out,
      h("div", { class: "big", style: "font-size:clamp(34px,3.6vw,52px)" }, r.headline),
      r.sub ? h("p", { class: "fineprint" }, r.sub) : null,
      r.verdict ? h("div", { class: "verdict" + (r.good ? " is-cost" : "") }, h("span", null, h("strong", null, r.verdict.title + " "), r.verdict.text)) : null,
      h("dl", { class: "kv" }, (r.rows || []).map(x => kv(x[0], x[1], x[2]))));
  }
  wrap.append(form, out);
  draw();
  return wrap;
}
