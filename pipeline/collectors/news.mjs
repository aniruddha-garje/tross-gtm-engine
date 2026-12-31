/* News scan over Google News RSS. Headlines only, classified by the rules in pipeline/config.mjs.
   An account is only tied to a headline when its name is in the headline. Anything looser stays a market item,
   so nobody is labelled with a signal because of a keyword match. */
import { get, report, decode, sleep, hash, isoDay, rx, nameRe } from "../lib/util.mjs";
import { placeFinder } from "../lib/places.mjs";

function feedUrl(q, loc) {
  return "https://news.google.com/rss/search?" + new URLSearchParams({ q, hl: loc.hl || "en-US", gl: loc.gl || "US", ceid: loc.ceid || "US:en" });
}

async function fetchFeed(q, loc) {
  const res = await get(feedUrl(q, loc), { timeout: 20000, retries: 1 });
  if (!res.ok) throw new Error("HTTP " + res.status);
  const xml = await res.text();
  return [...xml.matchAll(/<item>([\s\S]*?)<\/item>/g)].map(m => {
    const pick = tag => (m[1].match(new RegExp("<" + tag + "[^>]*>([\\s\\S]*?)</" + tag + ">")) || [])[1] || "";
    const raw = decode(pick("title").replace(/<!\[CDATA\[|\]\]>/g, ""));
    const source = decode(pick("source"));
    const title = raw.replace(new RegExp("\\s[-–|]\\s" + source.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "\\s*$"), "").trim()
      .replace(/^(News Releases?|News)\s*\|\s*/i, "").replace(/\s\|\s.{3,70}$/, "");
    const d = new Date(pick("pubDate"));
    return { title, source, url: decode(pick("link")), date: isNaN(d) ? null : isoDay(d) };
  }).filter(x => x.title && x.date);
}

/* A rule fires when every `all` pattern matches, at least one `any` pattern matches (if given),
   no `not` pattern matches, the lens fits, and the headline has the anchor it `needs`:
   "named" (a tracked company is in the headline), "place" (a region can be read from it), "place_or_named".
   A rule that matches but lacks its anchor drops the headline, unless it says fallthrough: true. */
function compileRules(rules) {
  return (rules || []).map(r => ({
    kind: r.kind, all: (r.all || []).map(p => rx(p)), any: (r.any || []).map(p => rx(p)), not: (r.not || []).map(p => rx(p)),
    lens: r.lens ? [].concat(r.lens) : null, needs: r.needs || "none", fallthrough: !!r.fallthrough
  }));
}
function classify(rules, title, lens, st, named, fallback) {
  for (const r of rules) {
    if (r.lens && !r.lens.includes(lens)) continue;
    if (!r.all.every(re => re.test(title))) continue;
    if (r.any.length && !r.any.some(re => re.test(title))) continue;
    if (r.not.some(re => re.test(title))) continue;
    const anchored = r.needs === "none" || (r.needs === "named" ? named : r.needs === "place" ? !!st : (!!st || named));
    if (r.kind === "skip") return null;
    if (!anchored) { if (r.fallthrough) continue; return null; }
    return r.kind;
  }
  return lens === "account" ? fallback : null;
}

/* Every account and influencer the engine tracks, with the names a headline might use for it. */
function entitiesOf(G, N) {
  const strip = rx(N.shortName || "\\b(Inc\\.?|LLC|Ltd\\.?|Limited|Pvt\\.?|Private|Corp\\.?|Co\\.?|Company|Group|Holdings)\\b\\.?", "gi");
  const ambiguous = new Set((N.ambiguous || []).map(s => s.toLowerCase()));
  const aliases = N.aliases || {};
  const ents = [];
  G.accounts.forEach(a => {
    const names = [a.n];
    const short = a.n.replace(strip, "").replace(/\s+/g, " ").trim();
    if (short && short !== a.n && short.split(" ").length >= 2 && !ambiguous.has(short.toLowerCase())) names.push(short);
    (aliases[a.id] || []).forEach(x => names.push(x));
    ents.push({ id: a.id, name: a.n, kind: "account", tier: a.tier, query: a.n, res: [...new Set(names)].map(x => (x instanceof RegExp ? x : nameRe(x))) });
  });
  const infl = (G.influencers && G.influencers.items) || G.gcs || [];
  infl.forEach((g, i) => {
    const custom = (N.influencerAliases || {})[g.n];
    ents.push({ id: "inf" + i, name: g.n, kind: "influencer", query: (N.influencerQuery || {})[g.n] || g.n, res: custom ? custom.map(x => rx(x)) : [nameRe(g.n)] });
  });
  return { ents, ambiguous };
}

export async function collectNews(G, C) {
  const N = C.news || {};
  const rep = report("news", N.label || "News scan", "rss", "https://news.google.com/", "Daily");
  const loc = C.locale || {};
  const rules = compileRules(N.rules);
  const fallback = N.fallbackKind || "mention";
  const { ents, ambiguous } = entitiesOf(G, N);
  const context = rx(N.context || "\\b(company|business|firm|customer|contract|deal|launch|project)\\b");
  const exclude = rx(N.exclude), exempt = new Set(N.excludeExempt || []);
  const placeOf = placeFinder((G.geo && G.geo.type) || "list", C.places || {});
  const cutoff = Date.now() - (N.windowDays || 120) * 86400000;
  const items = new Map();
  let ok = 0, fail = 0;

  const match = title => ents.filter(e => e.res.some(r => r.test(title)) && !(ambiguous.has(e.name.toLowerCase()) && !context.test(title))).map(e => e.id);
  const add = (x, lens, forced) => {
    if (Date.parse(x.date) < cutoff) return;
    if (exclude && exclude.test(x.title) && !exempt.has(lens)) return;
    const hits = match(x.title);
    if (forced && !hits.includes(forced)) return;   /* per-company search: the name must be in the headline */
    const st = placeOf(x.title + " " + x.source);
    const kind = classify(rules, x.title, lens, st, hits.length > 0, fallback);
    if (!kind) return;
    if (kind === fallback && !hits.some(h => !h.startsWith("inf"))) return;   /* an influencer's routine PR is not a signal */
    const id = hash(x.title.toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 70));
    const prev = items.get(id);
    if (prev) { prev.entities = [...new Set([...prev.entities, ...hits])]; return; }
    items.set(id, { id, kind, title: x.title, source: x.source, url: x.url, date: x.date, entities: hits, st });
  };

  for (const { q, lens } of N.queries || []) {
    try { (await fetchFeed(q, loc)).forEach(x => add(x, lens)); ok++; } catch { fail++; }
    await sleep(700);
  }
  if (N.perAccount !== false) {
    const skip = new Set(N.skipTiers || ["excl"]);
    const win = N.accountWindow || "120d";
    for (const e of ents.filter(x => x.kind === "influencer" || !skip.has(x.tier))) {
      try { (await fetchFeed(`"${e.query}" when:${win}`, loc)).forEach(x => add(x, "account", e.id)); ok++; } catch { fail++; }
      await sleep(650);
    }
  }

  /* Two outlets on one story is one signal: keep the newest headline. */
  const words = t => new Set(t.toLowerCase().replace(/[^a-z0-9 ]/g, " ").split(" ").filter(w => w.length > 3));
  const out = [];
  [...items.values()].sort((a, b) => b.date.localeCompare(a.date)).forEach(i => {
    const w = words(i.title);
    const dupe = out.find(o => o.kind === i.kind && o.st === i.st && [...words(o.title)].filter(x => w.has(x)).length >= 3);
    if (!dupe) out.push(i);
  });
  rep.items = out.length;
  rep.status = ok + fail === 0 ? "failed" : fail === 0 ? "ok" : ok > 0 ? "partial" : "failed";
  rep.note = ok + " searches run" + (fail ? ", " + fail + " failed" : "") + ", " + out.filter(i => i.entities.length).length + " headlines name a tracked company";
  return { rep, items: out };
}
