/* Shell: nav, footer, hash routing and the daily data load. Everything named here comes from data. */
import { $, $$, h, put, revealAll, tpl } from "./ui.js";
import { G, R, S, applyLive, ORG } from "./core.js";
import { runStamp, NAV, SLUG, link } from "./shared.js";
import home from "./views/home.js";
import market from "./views/market.js";
import segments from "./views/segments.js";
import warm from "./views/warm.js";
import signals from "./views/signals.js";
import events from "./views/events.js";
import prospects from "./views/prospects.js";
import library from "./views/library.js";
import next from "./views/next.js";

const VIEWS = { "": home, market, segments, warm, signals, events, prospects, library, next };
const BY_SLUG = { "": "" };
NAV.forEach(n => { BY_SLUG[n.slug || n.id] = n.id; });
Object.keys(VIEWS).forEach(id => { if (id && !BY_SLUG[SLUG[id]]) BY_SLUG[SLUG[id]] = id; });
const TITLE = (G.meta && G.meta.title) || "GTM Engine, prepared for " + ORG;
const BRAND = R.brand || {};
let cleanup = null;

function renderNav() {
  const plain = NAV.filter(n => !n.cta), cta = NAV.find(n => n.cta);
  const links = h("nav", { class: "nav-links", id: "navlinks", "aria-label": "Engine sections" },
    plain.map(n => h("a", { href: link(n.id) }, n.label)),
    cta ? h("a", { class: "pill", href: link(cta.id) }, cta.label) : null);
  const toggle = h("button", { class: "nav-toggle", type: "button", "aria-expanded": "false", "aria-controls": "navlinks" }, "Menu");
  toggle.addEventListener("click", () => {
    const open = links.classList.toggle("is-open");
    toggle.setAttribute("aria-expanded", String(open));
    toggle.textContent = open ? "Close" : "Menu";
  });
  links.addEventListener("click", e => { if (e.target.closest("a")) { links.classList.remove("is-open"); toggle.setAttribute("aria-expanded", "false"); toggle.textContent = "Menu"; } });
  put($("#nav"), h("div", { class: "nav-in" },
    h("a", { class: "brand", href: "#/", "aria-label": "GTM Engine home" }, h("span", { class: "brand-word" }, BRAND.word || ORG.toUpperCase()), h("span", { class: "brand-tag" }, BRAND.tag || "GTM Engine · Proposal")),
    links, toggle));
}

function renderFoot() {
  const m = G.meta || {};
  const line = tpl(m.footer || "Prepared by {preparedBy} for {preparedFor}. Independent work sample, not affiliated with or endorsed by {org}. Built from public sources.", { preparedBy: m.preparedBy || m.drawnBy || "the author", preparedFor: m.preparedFor || m.client || ORG + "'s founders", org: ORG });
  put($("#foot"), h("div", { class: "wrap" },
    h("p", { class: "foot-big", "aria-hidden": "true" }, "GTM ", h("em", null, "Engine")),
    h("div", { class: "foot-row" },
      h("span", null, line),
      h("span", null, "Last run ", runStamp(), " · ", h("a", { href: link("library", "/sources") }, "All sources")))));
}

function parse() {
  const raw = (location.hash || "#/").replace(/^#\/?/, "");
  const [path, query] = raw.split("?");
  const seg = path.split("/");
  const params = {};
  new URLSearchParams(query || "").forEach((v, k) => { params[k] = v; });
  const id = BY_SLUG[seg[0]] !== undefined ? BY_SLUG[seg[0]] : "";
  return { id, sub: seg[1] || "", params };
}

function route() {
  const { id, sub, params } = parse();
  if (cleanup) { try { cleanup(); } catch (e) { console.error(e); } cleanup = null; }
  const main = $("#main");
  main.replaceChildren();
  $("#overlay").replaceChildren();
  const navItem = NAV.find(n => n.id === id);
  document.title = id && navItem ? (navItem.title || navItem.label) + ", GTM Engine" : TITLE;
  $$("#navlinks a").forEach(a => {
    if (id && a.getAttribute("href") === link(id)) a.setAttribute("aria-current", "page");
    else a.removeAttribute("aria-current");
  });
  window.scrollTo(0, 0);
  try {
    cleanup = VIEWS[id](main, Object.assign({ sub }, params)) || null;
  } catch (err) {
    console.error(err);
    main.append(h("div", { class: "wrap", style: "padding:140px 5vw" }, h("p", null, "This page failed to render: " + err.message)));
  }
  revealAll(main);
  const head = $("h1", main);
  if (head && id) head.focus({ preventScroll: true });
}

/* The published feed first, so a stale copy of the page still shows today's run; the bundled snapshot second. */
async function loadLive() {
  const tries = [];
  if (G.meta && G.meta.feed) tries.push([G.meta.feed, "feed"]);
  tries.push(["data/live.json", "snapshot"]);
  for (const [url, from] of tries) {
    const ctl = new AbortController();
    const t = setTimeout(() => ctl.abort(), 6000);
    try {
      const r = await fetch(url, { cache: "no-cache", signal: ctl.signal });
      clearTimeout(t);
      if (!r.ok) continue;
      const j = await r.json();
      if (j && j.generatedAt) { S.liveFrom = from; return j; }
    } catch (e) { clearTimeout(t); /* try the next source */ }
  }
  return null;
}

async function boot() {
  renderNav();
  const live = await loadLive();
  if (live) applyLive(live);
  renderFoot();
  const onScroll = () => $("#nav").classList.toggle("is-solid", window.scrollY > 40);
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();
  window.addEventListener("hashchange", route);
  route();
}
boot();
