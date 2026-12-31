/* Events: why every show is on the calendar, and what it costs. */
import { h, s, put, band, sec, steps, collapse, field, table, store, usd, frange, fdate, fshort, daysTo, dueText, pd, MONTHS, txt, SYM } from "../ui.js";
import { G, R, S, ORG, evCost, evState, evTotals, allDeadlines, topEvent, lensOf, isBooth } from "../core.js";
import { refs, nextLink, link, nextOf, NAV, eyebrowNo } from "../shared.js";
import { rich } from "./market.js";

const small = d => { d.classList.add("is-sm"); return d; };
const COST_INPUTS = [
  ["travel.us", "Travel per person, US (" + SYM.trim() + ")"], ["travel.intl", "Travel, Europe or Asia (" + SYM.trim() + ")"], ["travel.gulf", "Travel, Gulf (" + SYM.trim() + ")"], ["travel.india", "Travel, India (" + SYM.trim() + ")"], ["travel.local", "Local travel per person (" + SYM.trim() + ")"],
  ["build", "Booth build (" + SYM.trim() + ")"], ["services", "Show services (" + SYM.trim() + ")"], ["freightUS", "Demo freight, home (" + SYM.trim() + ")"], ["freightIntl", "Demo freight, abroad (" + SYM.trim() + ")"],
  ["drayage", "Drayage and handling (" + SYM.trim() + ")"], ["collateral", "Collateral (" + SYM.trim() + ")"], ["lightBuild", "Light booth build (" + SYM.trim() + ")"], ["lightServices", "Light booth services (" + SYM.trim() + ")"]
];

export default function events(root) {
  const P = (R.pages && R.pages.events) || {};
  const L = S.live;
  const head0 = evTotals();
  const top = topEvent();
  const dated = G.events.filter(e => e.start).map(e => pd(e.start)).sort((a, b) => a - b);
  const first = dated[0] || new Date(), last = dated[dated.length - 1] || new Date();
  const period = MONTHS[first.getMonth()] + " " + first.getFullYear() + " to " + MONTHS[last.getMonth()] + " " + last.getFullYear();
  const upcoming = allDeadlines().filter(d => d.date && daysTo(d.date) >= 0);
  const ctx = () => { const t = evTotals(); return { org: ORG, n: G.events.length, period, committed: usd(t.committed), cond: usd(t.cond), plannedN: t.n, top: top ? top.n : "", topShort: top ? (top.short || top.n) : "", topCity: top ? top.city : "", topDays: top && top.start ? daysTo(top.start) : "", topShare: top && t.committed ? Math.round(evCost(top).total / t.committed * 100) : 0 }; };
  const kCommitted = h("dd", null, usd(head0.committed));
  const kCond = h("dd", null, usd(head0.cond));
  const c0 = ctx();
  const kpi = (l, dd, sub, hot) => h("div", { class: "kpi" + (hot ? " is-hot" : "") }, h("dt", null, l), dd, h("span", { class: "kpi-s" }, sub));
  const head = h("section", { class: "band" }, h("div", { class: "wrap" },
    h("p", { class: "eyebrow" }, eyebrowNo("events") ? h("span", { class: "eyebrow-n" }, eyebrowNo("events")) : null, txt(P.label, c0, "Events")),
    h("h1", { tabindex: "-1" }, txt(P.title, c0, "Where do we show up, and why?")),
    h("p", { class: "answer" }, rich(txt(P.answer, c0, "**One booth matters.** Everywhere else, walk, speak or apply."))),
    h("dl", { class: "kpis" },
      kpi(txt(P.kReviewed, c0, "Shows reviewed"), h("dd", null, String(G.events.length)), period),
      kpi(txt(P.kCommitted, c0, "Committed plan"), kCommitted, head0.n + " events"),
      kpi(txt(P.kCond, c0, "Conditional"), kCond, txt(P.condNote, c0, "Only if a condition is met")),
      top ? kpi(txt(P.kTop, c0, "Until the one booth"), h("dd", null, top.start ? daysTo(top.start) + " days" : "TBD"), txt(P.kTopSub, c0, (top.short || top.n) + ", " + top.city), true) : null)));

  const how = (R.eventPaths || []).length ? sec(txt(P.howTitle, c0, "How we found them"), null, { cls: "is-white" }) : null;
  if (how) how.body.append(steps(R.eventPaths));

  const tip = h("div", { class: "tip", role: "status" });
  const tlBox = h("div", { class: "evtl" });
  const tlSec = sec(txt(P.timelineTitle, c0, "The year on one line"), txt(P.timelineLede, c0, "Each dot is one show. The row says why we go. A bigger dot means more money."), { cls: "is-dark" });
  const ACC = getComputedStyle(document.documentElement).getPropertyValue("--acc").trim() || "#fd583a";
  tlSec.body.append(h("div", { class: "card is-dark rv" }, tlBox,
    h("div", { class: "legend" },
      h("span", null, h("i", { style: "background:var(--acc);border-radius:50%" }), "Booth"),
      h("span", null, h("i", { style: "background:#fff;border-radius:50%" }), "Walk or speak"),
      h("span", null, h("i", { style: "background:transparent;border:1.5px solid rgba(255,255,255,.6);border-radius:50%" }), "Monitor or submit"),
      h("span", null, "× Skip"))));
  function drawTimeline() {
    const lanes = R.lenses || [{ id: "other", n: "Events" }];
    const start = new Date(first.getFullYear(), first.getMonth(), 1);
    const end = new Date(last.getFullYear(), last.getMonth() + 1, 1);
    const months = Math.max(1, (end.getFullYear() - start.getFullYear()) * 12 + end.getMonth() - start.getMonth());
    const W = Math.max(860, tlBox.clientWidth), left = 190, right = 20, top0 = 30, rowH = 44;
    const H = top0 + lanes.length * rowH + 10;
    const x = d => left + (d - start) / (end - start) * (W - left - right);
    const out = s("svg", { viewBox: "0 0 " + W + " " + H, width: W, height: H, role: "img", "aria-label": "Timeline of events from " + period + ", grouped by the reason each is on the calendar." });
    for (let m = 0; m < months; m++) {
      const d = new Date(start.getFullYear(), start.getMonth() + m, 1);
      out.append(s("line", { x1: x(d), x2: x(d), y1: top0 - 8, y2: H - 8, class: "evt-row", "stroke-dasharray": "2 4" }));
      out.append(s("text", { x: x(d) + 4, y: 14, class: "evt-mon" }, MONTHS[d.getMonth()] + (d.getMonth() === 0 ? " " + String(d.getFullYear()).slice(2) : "")));
    }
    lanes.forEach((l, i) => {
      const y = top0 + i * rowH + rowH / 2;
      out.append(s("line", { x1: left, x2: W - right, y1: y, y2: y, class: "evt-row" }));
      out.append(s("text", { x: 0, y: y + 4, class: "evt-lab" }, l.n));
    });
    const now = new Date();
    if (now > start && now < end) out.append(s("line", { x1: x(now), x2: x(now), y1: top0 - 8, y2: H - 8, stroke: ACC, "stroke-width": 1.5 }));
    G.events.filter(e => e.start).forEach(e => {
      const st = evState(e), c = evCost(e);
      const i = lanes.findIndex(l => l.id === lensOf(e).id);
      const y = top0 + Math.max(0, i) * rowH + rowH / 2, cx = x(pd(e.start));
      const r = c.total ? Math.min(17, 5 + Math.sqrt(c.total) / 12) : 5;
      const booth = isBooth(st.mode);
      const go = st.mode === "walk" || st.mode === "speak";
      let m;
      if (st.mode === "skip") m = s("text", { x: cx, y: y + 5, "text-anchor": "middle", fill: "rgba(255,255,255,.6)", "font-size": "15", class: "evt-mark" }, "×");
      else m = s("circle", { cx, cy: y, r, class: "evt-mark", fill: booth ? ACC : go ? "#fff" : "transparent", stroke: booth ? ACC : "rgba(255,255,255,.7)", "stroke-width": 1.5 });
      m.setAttribute("tabindex", "0");
      m.setAttribute("aria-label", e.n);
      const show = ev => {
        put(tip, h("b", null, e.n), h("span", null, frange(e.start, e.end)), h("span", null, G.modes[st.mode] + (c.total ? ", " + usd(c.total) : "")), h("span", null, e.why));
        tip.style.display = "block";
        const b = ev.target.getBoundingClientRect();
        tip.style.left = Math.min(window.innerWidth - 296, Math.max(8, b.left - 120)) + "px";
        tip.style.top = (b.top > 200 ? b.top - tip.offsetHeight - 10 : b.bottom + 10) + "px";
      };
      m.addEventListener("mouseenter", show); m.addEventListener("focus", show);
      m.addEventListener("mouseleave", () => { tip.style.display = "none"; }); m.addEventListener("blur", () => { tip.style.display = "none"; });
      m.addEventListener("click", () => { const c2 = document.getElementById("ev-" + e.id); if (c2) c2.scrollIntoView({ behavior: "smooth", block: "center" }); });
      out.append(m);
      if (e.top) out.append(s("text", { x: cx + r + 6, y: y + 4, class: "evt-name" }, e.label || e.short || e.n));
    });
    put(tlBox, out);
  }

  const ladSec = (R.fitLadder || []).length ? sec(txt(P.ladderTitle, c0, "Buyer fit decides the spend"), txt(P.ladderLede, c0, "We rate each show from 1 to 5 on how many buyers attend. More buyers, more we bring.")) : null;
  if (ladSec) ladSec.body.append(h("div", { class: "ladder rv" }, h("div", { class: "lad is-head" }, h("span", null, "Buyer fit"), h("span", null, "What we do"), h("span", null, "Shows")), R.fitLadder.map(l => {
    const names = G.events.filter(e => e.fit === l.fit).map(e => e.short || e.n);
    return h("div", { class: "lad" },
      h("div", { class: "lad-f", role: "img", "aria-label": "Fit " + l.fit + " of 5" }, [1, 2, 3, 4, 5].map(i => h("i", { class: i <= l.fit ? "is-on" : "" }))),
      h("b", null, l.rule),
      h("span", null, names.length ? names.join(", ") : "None"));
  })));

  const spend = h("div", { class: "qbars" });
  const dlSec = sec(txt(P.clocksTitle, c0, "Money and clocks"), null, { cls: "is-dark" });
  dlSec.body.append(h("div", { class: "grid2 rv" },
    h("div", { class: "card is-dark" }, h("p", { class: "card-t" }, "Next deadlines"),
      upcoming.length ? upcoming.slice(0, 6).map(d => h("div", { class: "dl" }, h("b", null, dueText(d.date)), h("span", null, d.what), h("small", null, fdate(d.date)))) : h("p", { class: "fineprint", style: "color:rgba(255,255,255,.6)" }, "No dated deadlines ahead.")),
    h("div", { class: "card is-dark" }, h("p", { class: "card-t" }, "Spend by quarter"), spend,
      h("p", { class: "fineprint", style: "color:rgba(255,255,255,.6);margin-top:14px" }, "Solid: committed. Striped: only if a condition is met. Planning numbers, not quotes."))));
  function drawSpend() {
    const t = evTotals();
    const qs = Object.keys(t.q).filter(k => k !== "TBD").sort((a, b) => { const x2 = a.split(" "), y2 = b.split(" "); return (+x2[1] - +y2[1]) || (x2[0] < y2[0] ? -1 : 1); });
    const max = Math.max(...qs.map(q => t.q[q].c + t.q[q].k), 1);
    put(spend, qs.map(q => h("div", { class: "qb" }, h("span", null, q),
      h("span", { class: "qb-t" }, t.q[q].c ? h("i", { style: "width:" + t.q[q].c / max * 100 + "%" }) : null, t.q[q].k ? h("i", { class: "is-c", style: "width:" + t.q[q].k / max * 100 + "%" }) : null),
      h("span", { style: "text-align:right;font-variant-numeric:tabular-nums" }, usd(t.q[q].c + t.q[q].k)))));
    kCommitted.textContent = usd(t.committed);
    kCond.textContent = usd(t.cond);
  }

  const cardsSec = sec(txt(P.cardsTitle, c0, "Every show, with its reason"), txt(P.cardsLede, c0, "Change a plan or headcount. Totals recalculate."));
  let lens = "all";
  const filter = h("div", { class: "seg", style: "margin-bottom:14px" });
  const list = h("div", { class: "evcards" });
  const resetPlan = h("button", { class: "btn", type: "button" }, "Reset plan");
  resetPlan.addEventListener("click", () => { S.ev = {}; store.del("ev"); drawCards(); drawSpend(); drawTimeline(); });
  cardsSec.body.append(h("div", { class: "toolbar spread" }, filter, resetPlan), list);
  function card(e) {
    const st = evState(e), l = lensOf(e), w = L && L.events && L.events[e.id];
    const sel = h("select", { "aria-label": "Plan for " + e.n }, Object.keys(G.modes).filter(m => m !== "apply").map(m => h("option", { value: m }, G.modes[m])));
    sel.value = st.mode;
    const ppl = h("input", { type: "number", min: "0", max: "12", step: "1", value: st.people, "aria-label": "People going to " + e.n });
    const cost = h("div", { class: "evc-cost" });
    function save() {
      const o = {};
      if (sel.value !== e.mode) o.mode = sel.value;
      const p = parseInt(ppl.value, 10);
      if (!isNaN(p) && p !== e.people) o.people = Math.max(0, p);
      if (Object.keys(o).length) S.ev[e.id] = o; else delete S.ev[e.id];
      store.set("ev", S.ev);
      drawCost(); drawSpend(); drawTimeline();
    }
    sel.addEventListener("change", save); ppl.addEventListener("input", save);
    function drawCost() {
      const c = evCost(e);
      put(cost, c.total ? usd(c.total) : "No spend", h("small", null, e.cond ? "Conditional" : c.total ? c.people + (c.people === 1 ? " person" : " people") : c.mode === "skip" ? "Skip" : "Track only"));
    }
    drawCost();
    const watch = w ? (w.changedAt ? h("span", { class: "tag is-warn" }, "Page changed " + fshort(w.changedAt)) : w.ok ? h("span", { class: "tag is-ok" }, "Page checked today") : w.blocked ? h("span", { class: "tag" }, "Page blocks readers") : null) : null;
    return h("article", { class: "evc" + (e.top ? " is-top" : "") + (st.mode === "skip" ? " is-skip" : ""), id: "ev-" + e.id },
      h("div", { class: "evc-d" }, h("b", null, frange(e.start, e.end)), h("span", null, e.city), e.start && daysTo(e.start) >= 0 ? h("span", null, "In " + daysTo(e.start) + " days") : null, e.dateNote ? h("span", null, e.dateNote) : null),
      h("div", null,
        h("h4", null, e.n, e.top ? h("span", { class: "tag is-orange" }, "Top priority") : null),
        h("p", { class: "evc-why" }, e.why),
        h("div", { class: "evc-m" },
          h("span", { class: "chip is-lead" }, l.n),
          h("span", { class: "evc-fit" }, h("span", { class: "lad-f", "aria-hidden": "true" }, [1, 2, 3, 4, 5].map(i => h("i", { class: i <= e.fit ? "is-on" : "" }))), "Buyer fit " + e.fit + " of 5"),
          watch),
        small(collapse("Audience and cost basis", h("div", { class: "fineprint" }, h("p", null, e.aud), h("p", { style: "margin-top:4px" }, e.cost, " ", refs(e.src)), (e.dl || []).map(d => h("p", { style: "margin-top:4px" }, h("strong", null, d[0] ? fdate(d[0]) : "Now"), ": " + d[1])))))),
      h("div", { class: "evc-plan" }, cost, h("div", { class: "row2", style: "margin:0;grid-template-columns:1fr 66px" }, field("Plan", sel), field("People", ppl))));
  }
  function drawCards() {
    put(filter, [["all", "All"], ...(R.lenses || []).filter(l => G.events.some(e => lensOf(e).id === l.id)).map(l => [l.id, l.n])].map(o => {
      const b = h("button", { class: "btn" + (lens === o[0] ? " is-on" : ""), type: "button" }, o[1]);
      b.addEventListener("click", () => { lens = o[0]; drawCards(); });
      return b;
    }));
    put(list, G.events.filter(e => lens === "all" || lensOf(e).id === lens).map(card));
  }

  const rest = sec(txt(P.restTitle, c0, "Awards and later"), null, { cls: "is-white" });
  const C = S.costs;
  const getK = k => k.split(".").reduce((o, p) => (o ? o[p] : undefined), C);
  const setK = (k, v) => { const ps = k.split("."); const last2 = ps.pop(); ps.reduce((o, p) => o[p], C)[last2] = v; };
  const inputs = (G.costInputs || COST_INPUTS).filter(x => getK(x[0]) !== undefined);
  function costInput(label, key) {
    const i = h("input", { type: "number", min: "0", step: "50", value: getK(key) });
    i.addEventListener("input", () => { const v = parseFloat(i.value); if (!isNaN(v) && v >= 0) { setK(key, v); store.set("costs", S.costs); drawCards(); drawSpend(); drawTimeline(); } });
    return field(label, i);
  }
  rest.body.append(
    (G.awards || []).length ? collapse(txt(P.awardsLabel, c0, "Awards: cheap credibility"), table([{ t: "Award" }, { t: "Deadline" }, { t: "When" }, { t: "Plan" }, { t: "Why" }, { t: "Ref" }],
      G.awards.map(a => [h("strong", { style: "font-weight:600" }, a.n), a.deadline ? fdate(a.deadline) + (a.deadlineNote ? "*" : "") : "To confirm", a.deadline ? dueText(a.deadline) : "", G.modes[a.mode], [a.why, a.deadlineNote ? h("div", { class: "fineprint" }, "* " + a.deadlineNote) : null], refs(a.src)]), { cls: "tbl-wide", caption: "Awards" }), true) : null,
    (G.later || []).length ? collapse(txt(P.laterLabel, c0, "On the radar for later"), table([{ t: "Event" }, { t: "When and why" }, { t: "Ref" }], G.later.map(l => [h("strong", { style: "font-weight:600" }, l[0]), l[1], refs([l[2]])]), { caption: "Later events" })) : null,
    inputs.length ? collapse("Cost assumptions", h("div", null, h("div", { class: "grid4" }, inputs.map(x => costInput(x[1], x[0]))),
      G.costNote ? h("p", { class: "fineprint", style: "margin-top:10px" }, G.costNote) : null)) : null);

  root.append(head);
  [how, tlSec, ladSec, dlSec, cardsSec, rest].forEach(x => { if (x) root.append(x); });
  const nx = nextOf("events");
  if (nx) root.append(nextLink(link(nx.id), txt(P.nextLabel, ctx(), nx.label.toLowerCase()), txt(P.take, ctx(), "")));
  root.append(tip);
  drawCards(); drawSpend();
  requestAnimationFrame(drawTimeline);
  const onR = () => drawTimeline();
  window.addEventListener("resize", onR);
  return () => window.removeEventListener("resize", onR);
}
