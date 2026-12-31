/* Chatter (weekly). Public LinkedIn posts and Reddit threads through Apify's Google SERP proxy, HN comments free
   through Algolia. pain_post is ticked only when a tracked company's own page wrote the post. Everything else is a
   market-only chatter item. Only the link, the company and the date are kept, never the author's name. */
import { resolver, sig, due, keep, carry, searchAll } from "./shared.mjs";

const TOPICS = ["EHR integration", "eClinicalWorks API", "athenahealth API", "payer portal automation", "Availity API", "EHR write back"];
const PAIN = /\b(pain|nightmare|stuck|blocked|breaks?|broke|brittle|struggl\w*|slow|waiting|backlog|no api|manual\w*|workaround|scrap\w*|rpa|bots?|integrat\w*)\b/i;

export default {
  id: "chatter",
  name: "Chatter",
  async run({ G, C, util, state, today }) {
    const rep = util.report("chatter", "Public talk on LinkedIn, Reddit and HN (weekly)", "search and api", "", "Weekly");
    if (!due(state, "chatter", 7, today)) return carry(state, "chatter", rep, "ok", "Weekly.");
    const resolve = resolver(G), pain = [], talk = [];
    const r = await searchAll([...TOPICS.map(t => 'site:linkedin.com/posts "' + t + '"'), ...TOPICS.map(t => '(site:reddit.com/r/healthIT OR site:reddit.com/r/medicalbilling) "' + t + '"')], { when: "w", state, C });
    r.items.forEach(x => {
      const [, who, text] = x.title.match(/^(.{2,60}?) on LinkedIn:\s*(.*)$/i) || [];
      const a = who ? resolve({ name: who }) : null;
      const gist = (text || (who ? "" : x.title)).slice(0, 120);
      if (a && PAIN.test(gist)) pain.push(sig("pain_post", a, a.n + " posted: \"" + gist + "\"", x.url, today, "LinkedIn"));
      else if (gist) talk.push(sig("chatter", null, "\"" + gist + "\"", x.url, today, /reddit/.test(x.url) ? "Reddit" : "LinkedIn"));
    });
    const since = Math.floor((Date.parse(today) - 60 * 864e5) / 1000);
    let hnFailed = 0;
    for (const q of TOPICS) {
      try {
        const j = await util.getJson("https://hn.algolia.com/api/v1/search_by_date?" + new URLSearchParams({ query: '"' + q + '"', tags: "comment", numericFilters: "created_at_i>" + since, hitsPerPage: "10" }));
        (j.hits || []).forEach(h => talk.push(sig("chatter", null, "\"" + util.stripHtml(h.comment_text || "").slice(0, 120) + "\"", "https://news.ycombinator.com/item?id=" + h.objectID, (h.created_at || today).slice(0, 10), "HN")));
      } catch { hnFailed++; }
      await util.sleep(300);
    }
    const signals = [...pain, ...new Map(talk.map(s => [s.url, s])).values()].slice(0, 40);
    rep.items = signals.length;
    rep.status = r.skipped || r.failed || hnFailed ? "partial" : "ok";
    rep.note = (r.skipped ? "LinkedIn and Reddit skipped: " + r.skipped : r.items.length + " LinkedIn and Reddit results, Apify $" + r.spent.toFixed(2) + " (estimated)") + ". HN read free" + (hnFailed ? ", " + hnFailed + " searches failed" : "") + ". " + pain.length + " posts from tracked companies.";
    const out = keep(state, "chatter", today, { rep, signals, projects: [] });
    if (r.skipped) delete state.gate.chatter;   /* only half ran, so try again tomorrow */
    return out;
  }
};
