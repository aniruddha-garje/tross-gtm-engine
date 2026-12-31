/* Warm trail and EHR marketplaces (monthly, free first; Apify only for pages that need JavaScript).
   Both read a list of public pages from config and do the same thing: a tracked account named on the page gets the
   signal (warm_trail on a competitor's customer page, marketplace on an EHR partner directory), and a company name
   that was not on the page last month becomes a New prospect. Names come from logo alt text and headings. */
import { resolver, prospect, sig, due, keep, carry } from "./shared.mjs";
import { runActor } from "../lib/apify.mjs";
import { nameRe } from "../lib/util.mjs";

const NOISE = /\b(logo|image|icon|hero|banner|photo|background|arrow|menu|close|search|read more|learn more|case stud(y|ies)|customers?|partners?|marketplace|blog|resources?|contact|pricing|careers|about|login|sign in|get started|request|demo|webinar|podcast|ebook|newsletter|privacy|terms|cookie)\b/i;
function names(html) {
  const out = new Set();
  for (const m of html.matchAll(/<img[^>]+alt="([^"]{2,60})"/gi)) out.add(m[1].replace(/\s*logo\s*$/i, "").trim());
  for (const m of html.matchAll(/<h[2-4][^>]*>([\s\S]{2,120}?)<\/h[2-4]>/gi)) out.add(m[1].replace(/<[^>]+>/g, "").trim());
  return [...out].filter(n => n.length >= 2 && n.length <= 40 && /^[A-Z0-9]/.test(n) && !NOISE.test(n) && n.split(" ").length <= 5);
}

function trail({ id, name, kind, days, pages, tier }) {
  return {
    id, name,
    async run({ G, C, util, state, today }) {
      const rep = util.report(id, name, "page read", "", days >= 28 ? "Monthly" : "Weekly");
      if (!due(state, id, days, today)) return carry(state, id, rep, "ok", "Monthly.");
      const list = C[pages] || [], got = {}, needJs = [];
      let fail = 0;
      for (const p of list) {
        try {
          const res = await util.get(p.url, { timeout: 25000, retries: 0 });
          if (!res.ok) { fail++; continue; }
          const html = await res.text(), text = util.stripHtml(html);
          if (text.length < 500) needJs.push(p); else got[p.url] = { p, html, text };
        } catch { fail++; }
        await util.sleep(400);
      }
      let jsNote = "";
      if (needJs.length) {
        const r = await runActor("apify/website-content-crawler", { startUrls: needJs.map(p => ({ url: p.url })), crawlerType: "playwright:adaptive", maxCrawlDepth: 0, maxCrawlPages: needJs.length, saveHtml: true, saveMarkdown: false, proxyConfiguration: { useApifyProxy: true } },
          { maxItems: needJs.length, maxTotalChargeUsd: 0.3, state, capUsd: C.apify.monthlyCapUsd });
        (r.items || []).forEach(x => { const p = needJs.find(q => (x.url || "").replace(/\/$/, "") === q.url.replace(/\/$/, "")); if (p && x.text) got[p.url] = { p, html: x.html || "", text: x.text }; });
        jsNote = r.skipped ? ", " + needJs.length + " pages need JavaScript (Apify skipped: " + r.skipped + ")" : ", " + (r.items || []).length + " of " + needJs.length + " JavaScript pages read through Apify";
      }
      const resolve = resolver(G), prev = (state.trail = state.trail || {}), signals = [], projects = [];
      Object.values(got).forEach(({ p, html, text }) => {
        G.accounts.filter(a => [a.n, ...(a.aliases || [])].some(n => n.length > 3 && nameRe(n).test(text))).forEach(a =>
          signals.push(sig(kind, a, a.n + " is named on " + p.label, p.url, today, p.label)));
        const now = names(html), before = prev[p.url];
        if (before) now.filter(n => !before.includes(n) && !resolve({ name: n })).slice(0, 10).forEach(n =>
          projects.push(prospect({ name: n, tier, desc: "Newly named on " + p.label, url: p.url, date: today, signal: kind })));
        prev[p.url] = now;
      });
      const read = Object.keys(got).length;
      rep.items = signals.length + projects.length;
      rep.status = read === 0 ? "failed" : read < list.length ? "partial" : "ok";
      rep.note = read + " of " + list.length + " pages read" + (fail ? ", " + fail + " blocked or down" : "") + jsNote + ", " + signals.length + " tracked accounts named, " + projects.length + " new names";
      if (rep.status === "failed") return carry(state, id, rep, "failed", rep.note + ".");
      return keep(state, id, today, { rep, signals, projects });
    }
  };
}

export const warmTrail = trail({ id: "warmtrail", name: "Competitors' customer pages", kind: "warm_trail", days: 30, pages: "warmPages", tier: "t1" });
export const marketplaces = trail({ id: "marketplaces", name: "EHR marketplaces and partner directories", kind: "marketplace", days: 30, pages: "marketplacePages", tier: "t1" });
