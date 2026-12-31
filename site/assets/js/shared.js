/* Pieces reused across views. */
import { h, fshort, money } from "./ui.js";
import { G, R, S, ORG } from "./core.js";

/* Pages and their URL slugs come from reasoning.js, so an engine can keep the URLs it shipped with. */
export const NAV = (R.nav && R.nav.length ? R.nav : [
  { id: "market", slug: "market", label: "Market" }, { id: "segments", slug: "segments", label: "Segments" },
  { id: "warm", slug: "warm", label: "Warm accounts" }, { id: "signals", slug: "signals", label: "Signals" },
  { id: "events", slug: "events", label: "Events" }, { id: "prospects", slug: "prospects", label: "Prospects" },
  { id: "library", slug: "library", label: "Library" }, { id: "next", slug: "next", label: "What next", cta: true }
]).filter(n => n.show !== false);
export const SLUG = {};
NAV.forEach(n => { SLUG[n.id] = n.slug || n.id; });
["market", "segments", "warm", "signals", "events", "prospects", "library", "next"].forEach(id => { if (!SLUG[id]) SLUG[id] = id; });
export const link = (id, rest) => "#/" + (id ? SLUG[id] || id : "") + (rest || "");
export const hasPage = id => NAV.some(n => n.id === id);
/* Page numbers follow the reading path: the pages that answer a question, in nav order. */
const PATH = NAV.filter(n => ((R.pages || {})[n.id] || {}).q);
export const eyebrowNo = id => { const seq = PATH.length ? PATH : NAV; const i = seq.findIndex(n => n.id === id); return i === -1 ? "" : String(i + 1).padStart(2, "0"); };

/* Source chips show the publisher, not a code, so a reader can see where a fact came from. */
const ABBR = Object.assign({}, R.sourceNames || {});
const shortSrc = t => {
  let x = t.split(":")[0].replace(/\s*\(.*$/, "").trim();
  if (ABBR[x]) x = ABBR[x];
  return x.length > 26 ? x.slice(0, 24).trim() + "…" : x;
};
export function refs(ids, max) {
  if (!ids || !ids.length) return null;
  const ok = ids.filter(id => G.sources[id]);
  if (!ok.length) return null;
  const lim = max || 2;
  return h("span", { class: "refs" }, ok.slice(0, lim).map(id => {
    const x = G.sources[id];
    return h("a", { class: "ref", href: x[1], target: "_blank", rel: "noopener noreferrer", title: x[0], "aria-label": "Source: " + x[0] }, shortSrc(x[0]) + " ↗");
  }), ok.length > lim ? h("a", { class: "ref", href: link("library", "/sources"), title: ok.slice(lim).map(id => G.sources[id][0]).join(" · ") }, "+" + (ok.length - lim)) : null);
}

export function howto(text) {
  return h("p", { class: "howto" }, h("b", null, "How to read this"), h("span", null, text));
}

export function reasonChip(r, lead) {
  const cls = "chip" + (lead ? " is-lead" : r.live ? " is-live" : "");
  return h("span", { class: cls, title: r.detail || "" }, h("i", { "aria-hidden": "true" }, r.icon), r.label);
}

export const KIND = Object.assign({ mention: "Mention" }, R.feedKinds || {});

export function feedItem(x, runDay) {
  const fresh = runDay && x.firstSeen === runDay && S.live && !S.live.firstRun;
  return h("a", { class: "feed-i", href: x.url, target: "_blank", rel: "noopener noreferrer" },
    h("span", { class: "feed-k" }, KIND[x.kind] || x.kind),
    h("span", { class: "feed-t" }, x.title, h("small", null, [x.source, x.st].filter(Boolean).join(" · "))),
    h("span", { class: "feed-d" }, fresh ? h("span", { class: "live-dot", title: "New today" }) : null, " ", x.date ? fshort(x.date) : ""));
}

export function runStamp() {
  const L = S.live;
  if (!L) return "Snapshot";
  const d = new Date(L.generatedAt);
  return d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }) + ", " + d.toISOString().slice(11, 16) + " UTC";
}

export function nextLink(href, label, take) {
  return h("section", { class: "sowhat" }, h("div", { class: "wrap" },
    take ? h("div", null, h("p", { class: "sowhat-k" }, "What this means for " + ORG), h("p", { class: "sowhat-t" }, take)) : null,
    h("a", { class: "pill is-ink", href }, "Next: " + label, h("span", { "aria-hidden": "true" }, " →"))));
}

/* The next page in the reading order, for the band at the foot of each page. */
/* The next page on the reading path (pages with a question), so reference pages like the library are skipped. */
export function nextOf(id) {
  const seq = PATH.length ? PATH : NAV;
  const i = seq.findIndex(n => n.id === id);
  return i >= 0 && i < seq.length - 1 ? seq[i + 1] : null;
}

export { money };
