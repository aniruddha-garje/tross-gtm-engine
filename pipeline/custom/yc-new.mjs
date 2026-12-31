/* YC new (daily, free). The yc-oss healthcare list, kept to batches from 2025 on that work inside a provider's or
   payer's systems. An account launched in the last 120 days gets yc_new, dated to its YC launch; a company not on the
   list becomes a New prospect. The id diff against the last read is what makes a name "new today". */
import { resolver, prospect, sig, guessTier, domainOf, uniq } from "./shared.mjs";

const FEED = "https://yc-oss.github.io/api/industries/healthcare.json";
const TOUCH = /\b(EHRs?|EMRs?|electronic (health|medical) records?|prior[ -]auth\w*|medical (claims?|billing|records?)|(insurance|denied|health) claims|billing|revenue cycle|RCM|denials?|(insurance|benefits?|eligibility) verification|credentialing|scribes?|charting|front (desk|office)|back[ -]office|patient (intake|scheduling|access|calls)|referrals?|payer portals?|fax(es)?)\b/i;
const OFF = /\b(clinical trials?|drug|therapeutics?|pharma\w*|biotech|diagnostics?|imaging|x-ray|wearables?|dogs?|cats?|pets?|employers?|translation|peptides?|foundation models?|law firm|med-legal)\b/i;
const START = { winter: "01-01", spring: "04-01", summer: "06-01", fall: "09-01", autumn: "09-01" };
const batchDate = b => { const m = String(b || "").match(/(winter|spring|summer|fall|autumn)\s+(\d{4})/i); return m ? m[2] + "-" + START[m[1].toLowerCase()] : null; };
const launched = c => c.launched_at ? new Date(c.launched_at * 1000).toISOString().slice(0, 10) : batchDate(c.batch);

export default {
  id: "yc",
  name: "YC healthcare batches",
  async run({ G, util, state, today }) {
    const rep = util.report("yc", "YC healthcare batches (yc-oss)", "api", FEED, "Daily");
    try {
      const all = await util.getJson(FEED, { timeout: 30000 });
      const resolve = resolver(G);
      const keep = all.filter(c => { const d = batchDate(c.batch); return d && d >= "2025-01-01" && c.status === "Active" && (resolve({ name: c.name, url: c.website }) || (TOUCH.test((c.one_liner || "") + " " + (c.long_description || "")) && !OFF.test(c.one_liner || ""))); });
      const seen = new Set((state.yc && state.yc.ids) || []);
      const signals = [], projects = [];
      let tracked = 0;
      keep.forEach(c => {
        const text = (c.one_liner || "") + " " + (c.long_description || "");
        const a = resolve({ name: c.name, url: c.website });
        const url = c.url || "https://www.ycombinator.com/companies/" + c.slug;
        if (a) { tracked++; if ((Date.parse(today) - Date.parse(launched(c))) / 864e5 <= 120) signals.push(sig("yc_new", a, a.n + " is in YC " + c.batch + ": " + (c.one_liner || "").slice(0, 90), url, launched(c), "yc-oss")); }
        else projects.push(prospect({ name: c.name, tier: guessTier(text) === "t2" ? "t2" : "t3", desc: "YC " + c.batch + ", team of " + (c.team_size || "n/a") + ": " + (c.one_liner || "").slice(0, 120), url, date: launched(c), domain: domainOf(c.website || ""), signal: "yc_new" }));
      });
      const fresh = keep.filter(c => !seen.has(String(c.id))).length;
      state.yc = { day: today, ids: keep.map(c => String(c.id)) };
      rep.status = "ok";
      rep.items = signals.length + projects.length;
      rep.note = all.length + " healthcare companies, " + keep.length + " from 2025 on that work in provider or payer systems, " + tracked + " already tracked, " + signals.length + " of those launched in the last 120 days" + (seen.size ? ", " + fresh + " new since the last read" : "");
      return { rep, signals, projects: uniq(projects) };
    } catch (e) {
      rep.status = "failed"; rep.note = String(e.message || e).slice(0, 140);
      return { rep, signals: [], projects: [] };
    }
  }
};
