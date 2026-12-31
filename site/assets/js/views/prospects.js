/* Prospects: the outbound tiers, a reason on every name, select and personalise. */
import { h, s, $, put, band, sec, field, store, money, revFmt, enc, copyText, fshort, txt, tpl } from "../ui.js";
import { G, R, S, ORG, SIG, TIER, TIER_SHORT, OUTBOUND_TIERS, SIDE_TIERS, PLAY, STATUS, SEG, FACTORS, LISTS, score, reasonsFor, whySentence, playFor, marketJobs, marketDelays, liveAcct, firstTouch, unresolved, regionName } from "../core.js";
import { refs, reasonChip, nextLink, link, nextOf, NAV, eyebrowNo } from "../shared.js";
import { rich } from "./market.js";

const U = () => G.meta.unit || ["account", "accounts"];
const listLine = a => (a.list && LISTS[a.list] && a.rk && LISTS[a.list].showRank !== false ? (LISTS[a.list].short || LISTS[a.list].n) + " #" + a.rk : null);

function ring(v) {
  const r = 19, c = 2 * Math.PI * r;
  const acc = getComputedStyle(document.documentElement).getPropertyValue("--acc").trim() || "#fd583a";
  return h("div", { class: "ring", role: "img", "aria-label": "Score " + v + " of 100" },
    s("svg", { width: 46, height: 46, viewBox: "0 0 46 46", "aria-hidden": "true" },
      s("circle", { cx: 23, cy: 23, r, fill: "none", stroke: "#ececE6", "stroke-width": 3.5 }),
      s("circle", { cx: 23, cy: 23, r, fill: "none", stroke: acc, "stroke-width": 3.5, "stroke-linecap": "round", "stroke-dasharray": (v / 100 * c) + " " + c })),
    h("b", null, String(v)));
}
const DEFAULT_LINKS = [["Decision makers", "https://www.linkedin.com/search/results/people/?keywords={q}%20founder%20OR%20head"], ["Open jobs", "https://www.linkedin.com/jobs/search/?keywords={q}"], ["News", "https://news.google.com/search?q={q}"], ["Web", "https://www.google.com/search?q={q}%20{city}"]];
function researchLinks(a) {
  const q = enc('"' + a.n + '"'), city = enc((a.c && !/to verify/i.test(a.c) ? a.c : "") + " " + (a.st || ""));
  return (R.researchLinks || DEFAULT_LINKS).map(l => h("a", { href: l[1].replace(/\{q\}/g, q).replace(/\{city\}/g, city), target: "_blank", rel: "noopener noreferrer" }, l[0]));
}

export default function prospects(root, params) {
  const P = (R.pages && R.pages.prospects) || {};
  const L = S.live;
  const all = G.accounts.map(a => { const sc = score(a); return { a, sc, rs: reasonsFor(a, sc) }; });
  let tier = OUTBOUND_TIERS.includes(params.tier) || SIDE_TIERS.includes(params.tier) ? params.tier : OUTBOUND_TIERS[0];
  let reason = params.reason || "all";
  let q = "";
  let open = null;
  const hint = t => (TIER[t].plain && (TIER[t].plain.tab || TIER[t].plain.action)) || "";
  const label = t => (TIER[t].plain && TIER[t].plain.label) || TIER_SHORT[t];
  const ctx = { org: ORG, outbound: all.filter(x => OUTBOUND_TIERS.includes(x.a.tier)).length };

  const head = band({
    no: eyebrowNo("prospects"), label: txt(P.label, ctx, "Prospects"), title: txt(P.title, ctx, "Pick. Personalise. Send."),
    answer: h("span", null, rich(txt(P.answer, ctx, "Every name carries the reason it is here. **Select who to reach and the engine writes the first touch.**"))),
    kpis: OUTBOUND_TIERS.map((t, i) => ({ l: label(t), v: h("span", null, all.filter(x => x.a.tier === t).length, h("small", null, " " + U()[1])), s: (TIER[t].plain && TIER[t].plain.action) || "", hot: i === 0 }))
  });

  const tabsBox = h("div", { class: "ptabs", role: "tablist", "aria-label": "Prospect tiers", style: "--nt:" + Math.min(4, OUTBOUND_TIERS.length) });
  const filters = h("div", { class: "rfil", role: "group", "aria-label": "Filter by reason" });
  const search = h("input", { type: "search", placeholder: "Search name, city, region", "aria-label": "Search prospects" });
  search.addEventListener("input", () => { q = search.value.trim().toLowerCase(); drawList(); });
  const selAll = h("button", { class: "btn", type: "button" }, "Select all");
  const listBox = h("div", { class: "plist" });
  const sideBox = h("div", { class: "side-lanes" });
  const note = h("p", { class: "fineprint", style: "margin-top:12px" }, txt(P.note, ctx, "Built from public sources, so {org}'s own customers are not identified here. Remove them before anything is sent."));

  const main = sec(null, null);
  const key = h("div", { class: "pkey" },
    h("span", { class: "chip is-lead" }, "Main reason"), h("span", { class: "chip" }, "Other reasons"), h("span", { class: "chip is-live" }, "Found by the daily run"), h("span", { class: "chip is-soft" }, "About their market, not them"));
  const listHead = h("div", { class: "plist-h" }, h("span"), h("span", null, "Score", h("small", null, "out of 100")), h("span", null, U()[0].charAt(0).toUpperCase() + U()[0].slice(1)), h("span", null, "Why they are on the list"), h("span"));
  main.body.append(tabsBox, h("div", { class: "pbar" }, filters, h("div", { class: "toolbar" }, search, selAll)), key, listHead, listBox, sideBox, note);

  const barText = h("span", null, "");
  const act = h("button", { class: "pill", type: "button" }, "Personalise →");
  const clear = h("button", { class: "btn", type: "button", style: "color:#fff;border-color:rgba(255,255,255,.3)" }, "Clear");
  const bar = h("div", { class: "actbar", role: "region", "aria-label": "Selection" }, barText, clear, act);
  act.addEventListener("click", () => openComposer([...S.selected]));
  clear.addEventListener("click", () => { S.selected.clear(); drawAll(); });

  const MARKET_REASON = P.marketReason || null;
  const matches = x => (reason === "all" || x.rs.some(r => r.k === reason) || (reason === MARKET_REASON && marketDelays(x.a.st).length > 0)) &&
    (!q || (x.a.n + " " + (x.a.c || "") + " " + (x.a.st || "") + " " + regionName(x.a.st)).toLowerCase().includes(q));

  function drawTabs() {
    put(tabsBox, OUTBOUND_TIERS.map(t => {
      const n = all.filter(x => x.a.tier === t && matches(x)).length;
      const b = h("button", { class: "ptab" + (tier === t ? " is-on" : ""), type: "button", role: "tab", "aria-selected": String(tier === t) },
        h("h3", null, label(t), h("b", null, n)), h("p", null, hint(t)));
      b.addEventListener("click", () => { tier = t; open = null; drawAll(); });
      return b;
    }));
    const keys = ["all"].concat(P.filters || Object.keys(R.reasons || {}).filter(k => !((R.reasons[k].when || {}).fallback)));
    const inTier = all.filter(x => OUTBOUND_TIERS.includes(x.a.tier));
    const chips = keys.filter(k => k === "all" || inTier.some(x => x.rs.some(r => r.k === k) || (k === MARKET_REASON && marketDelays(x.a.st).length > 0))).map(k => {
      const d = k === "all" ? { label: "All reasons", icon: "" } : R.reasons[k];
      const b = h("button", { class: "chip" + (reason === k ? " is-on" : ""), type: "button", "aria-pressed": String(reason === k) }, d.icon ? h("i", { "aria-hidden": "true" }, d.icon) : null, d.label);
      b.addEventListener("click", () => {
        reason = k; open = null;
        if (!all.some(x => x.a.tier === tier && matches(x))) { const t = OUTBOUND_TIERS.find(t2 => all.some(x => x.a.tier === t2 && matches(x))); if (t) tier = t; }
        drawAll();
      });
      return b;
    });
    put(filters, chips);
  }

  function softChips(a) {
    const out = [];
    const j = marketJobs(a.st);
    if (j) out.push(h("span", { class: "chip is-soft", title: txt(P.softJobsTitle, ctx, "Market level: live projects nearby") }, tpl(P.softJobs || "{n} live projects in {where}", { n: j.n, where: j.where })));
    const d = marketDelays(a.st);
    if (d.length) out.push(h("span", { class: "chip is-soft", title: d.map(x => x.title).join(" · ") }, h("i", { "aria-hidden": "true" }, "!"), tpl(d.length === 1 ? (P.softDelay1 || "{n} project lagging in {st}") : (P.softDelay || "{n} projects lagging in {st}"), { n: d.length, st: a.st })));
    return out;
  }

  function row(x) {
    const a = x.a, sel = S.selected.has(a.id), isOpen = open === a.id, canSend = OUTBOUND_TIERS.includes(a.tier) || (TIER[a.tier] && TIER[a.tier].sendable);
    const cb = h("input", { type: "checkbox", checked: sel, disabled: !canSend, "aria-label": "Select " + a.n });
    cb.addEventListener("click", e => e.stopPropagation());
    cb.addEventListener("change", () => { if (cb.checked) S.selected.add(a.id); else S.selected.delete(a.id); drawAll(); });
    const headRow = h("div", { class: "prow-h" },
      cb, ring(x.sc.total),
      h("div", null,
        h("div", { class: "pname" }, a.n),
        h("div", { class: "ploc" }, [a.c && !/to verify/i.test(a.c) ? a.c + ", " + a.st : a.st, a.rev ? revFmt(a.rev) : null, listLine(a)].filter(Boolean).join(" · "))),
      h("div", { class: "prow-r" },
        h("div", { class: "chips" }, x.rs.slice(0, 4).map((r, i) => reasonChip(r, i === 0)), softChips(a)),
        h("p", { class: "pwhy" }, whySentence(a))),
      h("span", { class: "pchev", "aria-hidden": "true" }));
    headRow.addEventListener("click", () => { open = isOpen ? null : a.id; drawList(); });
    return h("div", { class: "prow" + (sel ? " is-sel" : "") + (isOpen ? " is-open" : "") }, headRow, isOpen ? detail(x) : null);
  }

  function detail(x) {
    const a = x.a, sc = x.sc;
    const ev = a.ev.slice();
    if (a.list && LISTS[a.list]) ev.unshift(["ranked", tpl(LISTS[a.list].evidence || (LISTS[a.list].n + (a.rk ? ": #{rk}" : "") + (a.rev ? ", {rev}" : "")), { rk: a.rk, rev: a.rev ? revFmt(a.rev) : "" }), LISTS[a.list].src]);
    const live = liveAcct(a.id);
    const bdRows = FACTORS.map(f => [f.short || f.n, sc.parts[f.k].pts, f.max, sc.parts[f.k].note, f.rule && f.rule.type === "signals"]);
    const status = h("select", { "aria-label": "Status for " + a.n }, STATUS.map(v => h("option", { value: v }, v)));
    status.value = S.status[a.id] || STATUS[0];
    status.addEventListener("change", () => { S.status[a.id] = status.value; store.set("status", S.status); });
    const checks = h("div", { class: "sigchk" }, G.signals.map(g => {
      const i = h("input", { type: "checkbox", checked: sc.sig.has(g.k) });
      i.addEventListener("change", () => {
        S.sigOv[a.id] = S.sigOv[a.id] || {};
        const base = a.sig.includes(g.k) || liveAcct(a.id).some(l => l.k === g.k);
        if (i.checked === base) delete S.sigOv[a.id][g.k]; else S.sigOv[a.id][g.k] = i.checked;
        if (!Object.keys(S.sigOv[a.id]).length) delete S.sigOv[a.id];
        store.set("sigov", S.sigOv);
        x.sc = score(a); x.rs = reasonsFor(a, x.sc);
        drawList();
      });
      return h("label", null, i, g.n, h("span", { class: "fineprint" }, (g.w > 0 ? " +" : " −") + Math.abs(g.w)));
    }));
    const pid = playFor(a);
    const write = h("button", { class: "pill", type: "button" }, pid ? "Write with " + PLAY[pid].n : "Write outreach");
    write.addEventListener("click", e => { e.stopPropagation(); openComposer([a.id]); });
    return h("div", { class: "pdet" },
      h("div", null,
        h("h4", null, "Why this name"),
        h("div", { class: "chips", style: "margin-bottom:10px" }, x.rs.map((r, i) => reasonChip(r, i === 0))),
        h("ul", { class: "ev-l" },
          live.map(e => h("li", null, h("span", { class: "tag is-orange" }, (R.liveTags || {})[e.k] || "Live"), h("span", null, e.title, " ", h("a", { href: e.url, target: "_blank", rel: "noopener noreferrer", class: "ref" }, e.date ? fshort(e.date) : "link")))),
          ev.map(e => h("li", null, e[0] && SIG[e[0]] ? h("span", { class: "tag" }, SIG[e[0]].n) : h("span", { class: "tag" }, e[0] === "ranked" ? "Ranking" : "Note"), h("span", null, e[1], " ", refs(e.slice(2)))))),
        !ev.length && !live.length ? h("p", { class: "fineprint" }, "No public evidence beyond the ranking yet. Start with the research links.") : null,
        h("h4", null, "Research"),
        h("p", { class: "links" }, researchLinks(a)),
        h("div", { class: "toolbar", style: "margin-top:16px" }, write, h("div", { style: "width:170px" }, status))),
      h("div", null,
        h("h4", null, "Score: " + sc.total + " of 100"),
        h("div", { class: "bd" }, bdRows.map(r => [
          h("div", { class: "bd-r" + (r[4] ? " is-sig" : "") }, h("span", null, r[0]), h("span", { class: "bd-t" }, h("i", { style: "width:" + Math.max(0, r[1]) / r[2] * 100 + "%" })), h("span", { style: "text-align:right;font-variant-numeric:tabular-nums" }, r[1] + " of " + r[2])),
          h("div", { class: "bd-r" }, h("span"), h("span", { class: "bd-n" }, r[3]))])),
        h("h4", null, "Signals (tick what you have verified)"), checks));
  }

  function drawList() {
    const rows = all.filter(x => x.a.tier === tier && matches(x)).sort((x, y) => y.sc.total - x.sc.total);
    put(listBox, rows.length ? rows.map(row) : h("p", { class: "fineprint", style: "padding:20px 0" }, "No names match. Clear the search or choose another reason."));
    const allSel = rows.length && rows.every(x => S.selected.has(x.a.id));
    selAll.textContent = allSel ? "Clear tier" : "Select all " + rows.length;
    selAll.onclick = () => { rows.forEach(x => { if (allSel) S.selected.delete(x.a.id); else S.selected.add(x.a.id); }); drawAll(); };
    barText.textContent = S.selected.size + (S.selected.size === 1 ? " prospect selected" : " prospects selected");
    bar.classList.toggle("is-on", S.selected.size > 0);
  }
  function drawSide() {
    const side = SIDE_TIERS.filter(t => all.some(x => x.a.tier === t));
    put(sideBox, side.length ? h("span", { class: "fineprint", style: "align-self:center" }, "Also tracked:") : null,
      side.map(t => {
        const n = all.filter(x => x.a.tier === t).length;
        const b = h("button", { class: "btn" + (tier === t ? " is-on" : ""), type: "button" }, TIER_SHORT[t] + " " + n);
        b.addEventListener("click", () => { tier = t; reason = "all"; open = null; drawAll(); });
        return b;
      }));
  }
  function drawAll() { drawTabs(); drawList(); drawSide(); }

  const disc = L ? (L.discovered || (L.federal && L.federal.discovered) || []) : [];
  const dSec = disc.length ? sec(txt(P.discTitle, ctx, "Names the engine found on its own"), txt(P.discLede, ctx, "Found by the daily run and not on our list. Unscored until someone researches them."), { cls: "is-white" }) : null;
  if (dSec) dSec.body.append(h("div", { class: "disc rv" }, disc.slice(0, 12).map(d => h("a", { href: d.url, target: "_blank", rel: "noopener noreferrer" },
    h("h4", null, d.name), h("p", null, d.total ? h("b", null, money(d.total)) : null, d.prime ? " " + tpl(P.discUnder || "under {prime}", d) : ""), d.desc ? h("p", null, d.desc.charAt(0) + d.desc.slice(1).toLowerCase()) : null))));

  root.append(head, main);
  if (dSec) root.append(dSec);
  const nx = nextOf("prospects");
  if (nx) root.append(nextLink(link(nx.id), txt(P.nextLabel, ctx, nx.label.toLowerCase()), txt(P.take, ctx, "{outbound} " + U()[1] + ", each with a score, a reason and a first message ready to send.")));
  root.append(bar);
  drawAll();
  return () => { closeComposer(); };
}

/* ---------- composer ---------- */
function closeComposer() { const o = $("#overlay"); if (o) o.replaceChildren(); document.body.style.overflow = ""; }

function openComposer(ids) {
  const accts = ids.map(id => G.accounts.find(a => a.id === id)).filter(Boolean);
  if (!accts.length) return;
  let idx = 0, step = 0;
  const edits = {};
  const key = (a, st) => a.id + ":" + st;
  const contact = a => S.contacts[a.id] || { first: "", email: "" };
  const sender = h("input", { type: "text", placeholder: "Your name", value: S.merge.sender || "", autocomplete: "off" });
  const list = h("div", { class: "dr-list" });
  const mainBox = h("div", { class: "dr-main" });
  const scrim = h("div", { class: "scrim" });
  scrim.addEventListener("click", closeComposer);
  const drawer = h("aside", { class: "drawer", role: "dialog", "aria-modal": "true", "aria-label": "Personalise outbound" }, list, mainBox);
  const onKey = e => { if (e.key === "Escape") { closeComposer(); document.removeEventListener("keydown", onKey); } };
  document.addEventListener("keydown", onKey);
  sender.addEventListener("input", () => { S.merge.sender = sender.value; store.set("merge", S.merge); Object.keys(edits).forEach(k => delete edits[k]); drawPreview(); });

  function current() {
    const a = accts[idx], c = contact(a);
    const t = firstTouch(a, c.first, S.merge.sender, step);
    const e = edits[key(a, step)];
    return { a, c, t, subject: e ? e.subject : t.subject, body: e ? e.body : t.body };
  }
  function drawList() {
    put(list, h("h3", null, accts.length + (accts.length === 1 ? " prospect" : " prospects")),
      h("p", null, "Each gets the play for its tier and an opener from its own signal."),
      accts.map((a, i) => {
        const pid = playFor(a) || G.plays[0].id;
        const b = h("button", { class: "dr-i" + (i === idx ? " is-on" : ""), type: "button" }, h("b", null, a.n), h("small", null, TIER_SHORT[a.tier] + " · " + PLAY[pid].n));
        b.addEventListener("click", () => { idx = i; step = 0; drawList(); drawMain(); });
        return b;
      }));
  }
  const preview = h("div", { style: "display:grid;gap:12px" });
  function drawMain() {
    const { a, c, t } = current();
    const sc = score(a), rs = reasonsFor(a, sc);
    const persona = G.icp.committee.find(x => /champion/i.test(x.tag || "")) || G.icp.committee[1] || G.icp.committee[0];
    const first = h("input", { type: "text", placeholder: "First name", value: c.first, autocomplete: "off" });
    const email = h("input", { type: "email", placeholder: "name@company.com", value: c.email, autocomplete: "off" });
    const save = () => { S.contacts[a.id] = { first: first.value, email: email.value }; store.set("contacts", S.contacts); };
    first.addEventListener("input", () => { save(); delete edits[key(a, step)]; drawPreview(); });
    email.addEventListener("input", () => { save(); drawPreview(); });
    const x = h("button", { class: "dr-x", type: "button", "aria-label": "Close" }, "×");
    x.addEventListener("click", closeComposer);
    const touches = h("div", { class: "touches", role: "tablist", "aria-label": "Touches in this sequence" }, t.play.steps.map((st, i) => {
      const b = h("button", { class: "touch" + (i === step ? " is-on" : ""), type: "button" }, (st.d < 0 ? Math.abs(st.d) + "d before" : "Day " + st.d) + " · " + st.ch);
      b.addEventListener("click", () => { step = i; drawMain(); });
      return b;
    }));
    put(mainBox,
      h("div", { class: "dr-top" }, h("div", null, h("h2", null, a.n), h("div", { class: "chips", style: "margin-top:8px" }, rs.slice(0, 3).map((r, i) => reasonChip(r, i === 0)))), x),
      h("div", { class: "dr-why" }, h("small", null, "Why this message"), whySentence(a)),
      h("div", { class: "row3" }, field("Contact first name", first), field("Email", email), field("Sender", sender)),
      persona ? h("p", { class: "fineprint", style: "color:rgba(255,255,255,.6)" }, "Find: " + persona.titles + ". ",
        h("a", { href: "https://www.linkedin.com/search/results/people/?keywords=" + enc('"' + a.n + '" ' + (persona.search || (persona.titles || "").split(",")[0] || "")), target: "_blank", rel: "noopener noreferrer", style: "color:var(--acc)" }, "Search LinkedIn")) : null,
      touches, preview);
    drawPreview();
  }
  function drawPreview() {
    const cur = current();
    const { a, t } = cur;
    const isEmail = t.step.ch === "Email";
    const subj = h("input", { type: "text", value: cur.subject, "aria-label": "Subject" });
    const body = h("textarea", { "aria-label": "Message body" });
    body.value = cur.body;
    const sync = () => { edits[key(a, step)] = { subject: subj.value, body: body.value }; warn(); };
    subj.addEventListener("input", sync); body.addEventListener("input", sync);
    const warnBox = h("div");
    const mail = h("a", { class: "pill", href: "#" }, "Open in email");
    function warn() {
      const left = [...new Set(unresolved(subj.value + " " + body.value))];
      put(warnBox, left.length ? h("div", { class: "warnbox" }, "Fill before sending: " + left.join(", ")) : null);
      const e = edits[key(a, step)] || { subject: subj.value, body: body.value };
      mail.href = "mailto:" + encodeURIComponent(contact(a).email || "") + "?subject=" + enc(e.subject) + "&body=" + enc(e.body);
      mail.toggleAttribute("aria-disabled", left.length > 0);
      mail.style.opacity = left.length ? ".45" : "1";
      mail.style.pointerEvents = left.length ? "none" : "auto";
    }
    const copy = h("button", { class: "btn", type: "button" }, "Copy");
    copy.addEventListener("click", () => copyText((isEmail ? "Subject: " + subj.value + "\n\n" : "") + body.value, copy));
    const nextB = h("button", { class: "btn", type: "button", disabled: idx >= accts.length - 1 }, "Next prospect →");
    nextB.addEventListener("click", () => { idx++; step = 0; drawList(); drawMain(); });
    const csv = h("button", { class: "btn", type: "button" }, "Export all as CSV");
    csv.addEventListener("click", () => exportCsv(accts, edits));
    put(preview,
      isEmail ? field("Subject", subj) : null,
      field(t.step.ch === "Call" ? "Call script" : t.step.ch, body),
      warnBox,
      h("div", { class: "dr-bar" }, h("div", { class: "toolbar" }, isEmail ? mail : null, copy, nextB), csv),
      (t.play.confirm || []).length ? h("div", { class: "fineprint", style: "color:rgba(255,255,255,.6)" }, h("strong", { style: "color:#fff;font-weight:500" }, "Before sending. "), t.play.confirm.filter(c => !/^Replace \{|Replace \$\{/.test(c)).join(" ")) : null,
      h("p", { class: "fineprint", style: "color:rgba(255,255,255,.45)" }, "Nothing sends from this page. Open in email uses your own mail client. Names stay in this browser."));
    warn();
  }
  drawList(); drawMain();
  document.body.style.overflow = "hidden";
  put($("#overlay"), scrim, drawer);
}

function exportCsv(accts, edits) {
  const esc = v => { const t = String(v === null || v === undefined ? "" : v); return /[",\n]/.test(t) ? '"' + t.replace(/"/g, '""') + '"' : t; };
  const lines = [["Company", "City", "Region", "Tier", "Play", "Score", "Lead reason", "First name", "Email", "Subject", "Body"].join(",")];
  accts.forEach(a => {
    const c = S.contacts[a.id] || { first: "", email: "" };
    const t = firstTouch(a, c.first, S.merge.sender, 0);
    const e = edits[a.id + ":0"];
    const sc = score(a), rs = reasonsFor(a, sc);
    lines.push([a.n, a.c, a.st, TIER_SHORT[a.tier], t.play.n, sc.total, rs[0] ? rs[0].label : "", c.first, c.email, e ? e.subject : t.subject, e ? e.body : t.body].map(esc).join(","));
  });
  const text = lines.join("\n");
  try {
    const url = URL.createObjectURL(new Blob([text], { type: "text/csv" }));
    const lnk = h("a", { href: url, download: ((G.meta && G.meta.slug) || "engine") + "-outbound.csv" });
    document.body.append(lnk); lnk.click(); lnk.remove();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
  } catch (e) { copyText(text); }
}
