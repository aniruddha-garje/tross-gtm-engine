/* HN hiring (daily, free). Reads the newest "Ask HN: Who is hiring?" thread through the Algolia API and keeps the
   comments from healthcare companies with an integration role (the same pattern as the job boards). Health words are
   counted after the perks are removed, since most posts offer "health insurance", and two different ones are needed.
   The company is the text before the first "|" of the first line. A known account gets hiring_integ;
   anyone else becomes a New prospect for a person to check. */
import { resolver, prospect, sig, guessTier, domainOf, uniq } from "./shared.mjs";

const API = "https://hn.algolia.com/api/v1";
const PERKS = /[^.;,|]*\b(insurance|benefits?|401\(?k|PTO|dental|vision|coverage|stipend)\b[^.;,|]*/gi;
const HEALTHCARE = /\b(healthcare|health ?tech|digital health|clinics?|clinicians?|clinical|patients?|EHRs?|EMRs?|HIPAA|HL7|FHIR|payers?|hospitals?|medical|revenue cycle|prior auth\w*|physicians?)\b/gi;

export default {
  id: "hn",
  name: "HN Who is hiring",
  async run({ G, C, util, today }) {
    const rep = util.report("hn", "HN Who is hiring (Algolia API)", "api", "https://news.ycombinator.com/submitted?id=whoishiring", "Daily");
    const INTEG = C.jobs.match;
    try {
      const list = await util.getJson(API + "/search_by_date?tags=story,author_whoishiring&hitsPerPage=10");
      const story = (list.hits || []).find(h => /who is hiring/i.test(h.title || ""));
      if (!story) { rep.status = "failed"; rep.note = "No Who is hiring thread found"; return { rep, signals: [], projects: [] }; }
      const thread = await util.getJson(API + "/items/" + story.objectID, { timeout: 40000 });
      const resolve = resolver(G);
      const signals = [], projects = [];
      let kept = 0;
      for (const c of thread.children || []) {
        if (!c.text) continue;
        const first = util.stripHtml(c.text.split(/<p>/i)[0]);
        const text = util.stripHtml(c.text);
        const words = new Set((text.replace(PERKS, " ").match(HEALTHCARE) || []).map(w => w.toLowerCase()));
        const role = [...first.split("|").slice(1), ...text.split(/[.;|\n•]|\s[-–]\s/)].map(s => s.trim()).find(s => s.length < 120 && INTEG.test(s));
        if (words.size < 2 || !role || !first.includes("|") || /^closed/i.test(first)) continue;
        kept++;
        const company = first.split("|")[0].trim().replace(/\s*\(.*?\)\s*$/, "").slice(0, 60);
        const url = "https://news.ycombinator.com/item?id=" + c.id;
        const date = (c.created_at || today).slice(0, 10);
        const site = (c.text.match(/href="(https?:\/\/[^"]+)"/) || [])[1];
        const a = resolve({ name: company, url: site });
        if (a) signals.push(sig("hiring_integ", a, a.n + " is hiring on HN: " + role, url, date, "HN Who is hiring"));
        else projects.push(prospect({ name: company, tier: guessTier(text), desc: "Hiring on HN Who is hiring: " + role.slice(0, 90), url, date, domain: site ? domainOf(site) : "", signal: "hiring_integ" }));
      }
      rep.status = "ok";
      rep.items = signals.length + projects.length;
      rep.note = story.title.replace(/^Ask HN: /, "") + ": " + (thread.children || []).length + " posts, " + kept + " in health with an integration role, " + signals.length + " on tracked accounts";
      return { rep, signals, projects: uniq(projects) };
    } catch (e) {
      rep.status = "failed"; rep.note = String(e.message || e).slice(0, 140);
      return { rep, signals: [], projects: [] };
    }
  }
};
