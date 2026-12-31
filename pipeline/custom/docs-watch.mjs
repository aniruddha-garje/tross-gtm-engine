/* Docs watch (weekly, free, Apify only for pages that need JavaScript). Re-reads each account's own integrations,
   docs and FAQ pages (its `check` list) and looks for system names. A name followed directly by "coming soon", "upon
   request" or similar is ehr_gap, quoted: the phrase anywhere else on the page is usually a footer or a product
   feature. Systems Tross has live come first. A system the page did not list last week is launch_exec ("now lists X"). */
import { sig, due, keep, carry } from "./shared.mjs";
import { runActor } from "../lib/apify.mjs";

const SYS = [
  ["athenahealth", /\bathena(health|One)?\b/i], ["eClinicalWorks", /\beClinicalWorks\b|\beCW\b/], ["Elation", /\bElation\b/i], ["ModMed", /\bModMed\b|Modernizing Medicine/i],
  ["NextGen", /\bNextGen\b/i], ["AdvancedMD", /\bAdvancedMD\b/i], ["Tebra", /\bTebra\b|\bKareo\b/i], ["DrChrono", /\bDrChrono\b/i], ["Practice Fusion", /Practice Fusion/i],
  ["Greenway", /\bGreenway\b/i], ["Nextech", /\bNextech\b/i], ["Compulink", /\bCompulink\b/i], ["Dentrix Ascend", /Dentrix Ascend/i], ["Dentrix", /\bDentrix\b(?! Ascend)/i],
  ["Eaglesoft", /\bEaglesoft\b/i], ["Open Dental", /Open Dental/i], ["Denticon", /\bDenticon\b/i], ["Curve Dental", /Curve Dental/i], ["SimplePractice", /\bSimplePractice\b/i],
  ["TherapyNotes", /\bTherapyNotes\b/i], ["Kipu", /\bKipu\b/i], ["Ritten", /\bRitten\b/i], ["Valant", /\bValant\b/i], ["Netsmart", /\bNetsmart\b|\bmyAvatar\b/i], ["WebPT", /\bWebPT\b/i],
  ["OncoEMR", /\bOncoEMR\b/i], ["MOSAIQ", /\bMOSAIQ\b/i], ["ARIA", /\bARIA\b/], ["Healthie", /\bHealthie\b/i], ["Canvas", /Canvas Medical/i], ["Office Ally", /Office Ally/i],
  ["EZDerm", /\bEZ ?Derm\b/i], ["Glace", /\bGlace(EMR)?\b/i], ["Zedmed", /\bZedmed\b/i], ["DSN Atlas", /DSN Atlas/i], ["Epic", /\bEpic\b(?! games)/], ["Oracle Health", /Oracle Health|\bCerner\b/i],
  ["MEDITECH", /\bMEDITECH\b/i], ["Availity", /\bAvaility\b/i], ["NaviNet", /\bNaviNet\b/i], ["Waystar", /\bWaystar\b/i], ["CoverMyMeds", /\bCoverMyMeds\b/i], ["UnitedHealthcare", /UnitedHealthcare|\bUHC\b/i]
];
const GAP = /^[\s:(–-]*(?:EMR\/EHR|EHR|EMR|integration)?[\s:(–-]*(coming soon|(?:up)?on request|by request|in development|in beta|planned|on (?:the|our) roadmap)\b/i;

function read(text) {
  const found = {}, gaps = [];
  for (const [name, re] of SYS) {
    const g = new RegExp(re.source, re.flags.includes("g") ? re.flags : re.flags + "g");
    let m, hit = false;
    while ((m = g.exec(text))) {
      hit = true;
      const p = text.slice(m.index + m[0].length, m.index + m[0].length + 50).match(GAP);
      if (p && !gaps.some(x => x.name === name)) gaps.push({ name, phrase: p[1].toLowerCase() });
      if (m.index > 400000) break;
    }
    if (hit) found[name] = true;
  }
  return { names: Object.keys(found), gaps };
}

export default {
  id: "docs",
  name: "Docs watch",
  async run({ G, C, util, state, today }) {
    const rep = util.report("docs", "Docs watch (accounts' own integration pages)", "page read", "", "Weekly");
    if (!due(state, "docs", 7, today)) return carry(state, "docs", rep, "ok", "Weekly.");
    const accts = G.accounts.filter(a => (a.check || []).length);
    const pages = accts.flatMap(a => a.check.slice(0, 3).map(url => ({ a, url })));
    const text = {}, needJs = [];
    let ok = 0, fail = 0;
    const queue = [...pages];
    await Promise.all(Array.from({ length: 5 }, async () => {
      while (queue.length) {
        const p = queue.shift();
        try {
          const res = await util.get(p.url, { timeout: 20000, retries: 0, headers: { accept: "text/html,*/*;q=0.8" } });
          if (!res.ok) { fail++; continue; }
          const t = util.stripHtml(await res.text());
          if (t.length < 500) needJs.push(p); else { text[p.url] = t; ok++; }
        } catch { fail++; }
        await util.sleep(250);
      }
    }));
    let jsNote = "";
    if (needJs.length) {
      const r = await runActor("apify/website-content-crawler", { startUrls: needJs.map(p => ({ url: p.url })), crawlerType: "playwright:adaptive", maxCrawlDepth: 0, maxCrawlPages: needJs.length, saveMarkdown: false, proxyConfiguration: { useApifyProxy: true } },
        { maxItems: needJs.length, maxTotalChargeUsd: 0.5, timeoutSecs: 600, state, capUsd: C.apify.monthlyCapUsd });
      (r.items || []).forEach(x => { if (x.url && x.text) { const p = needJs.find(q => x.url.replace(/\/$/, "") === q.url.replace(/\/$/, "")) || {}; text[p.url || x.url] = x.text; ok++; } });
      jsNote = r.skipped ? ", " + needJs.length + " pages need JavaScript (Apify skipped: " + r.skipped + ")" : r.error ? ", JavaScript pages failed: " + r.error : ", " + (r.items || []).length + " of " + needJs.length + " JavaScript pages read through Apify ($" + (r.costUsd || 0).toFixed(2) + (r.estimated ? ", estimated" : "") + ")";
    }
    const prev = state.docs || {}, now = {}, signals = [], live = new Set(G.trossSystems.map(G.sysKey));
    accts.forEach(a => {
      const urls = a.check.slice(0, 3).filter(u => text[u]);
      if (!urls.length) { if (prev[a.id]) now[a.id] = prev[a.id]; return; }
      const names = new Set(), gaps = [];
      urls.forEach(u => { const r = read(text[u]); r.names.forEach(n => names.add(n)); r.gaps.forEach(g => gaps.push({ ...g, url: u })); });
      const has = g => live.has(G.sysKey(g.name));
      gaps.sort((x, y) => has(y) - has(x)).slice(0, 3).forEach(g => signals.push(sig("ehr_gap", a, a.n + " lists " + g.name + " as \"" + g.phrase + "\"" + (has(g) ? ". Tross has it live" : ""), g.url, today, "Docs watch")));
      if (prev[a.id]) [...names].filter(n => !prev[a.id].includes(n)).forEach(n => signals.push(sig("launch_exec", a, a.n + " now lists " + n + " on its own pages", urls[0], today, "Docs watch")));
      now[a.id] = [...names];
    });
    state.docs = now;
    rep.items = signals.length;
    rep.status = ok === 0 ? "failed" : fail || needJs.length ? "partial" : "ok";
    rep.note = ok + " of " + pages.length + " pages read for " + accts.length + " accounts" + (fail ? ", " + fail + " blocked or down" : "") + jsNote + ", " + signals.length + " gaps or new listings";
    if (rep.status === "failed") return carry(state, "docs", rep, "failed", rep.note + ".");
    return keep(state, "docs", today, { rep, signals, projects: [] });
  }
};
