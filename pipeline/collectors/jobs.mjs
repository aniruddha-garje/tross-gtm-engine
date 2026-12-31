/* Hiring signals from public job boards (Greenhouse, Lever, Ashby, SmartRecruiters, Workable). No keys needed.
   An account that is hiring for the roles the product helps (or replaces) is telling you about a budget and a pain.
   Config (pipeline/config.mjs):
     jobs: { kind: "hiring", match: /data engineer|analytics/i, min: 2,
             boards: [{ acct: "acme", ats: "greenhouse", token: "acme" }, ...] }
   Find a token from the company's careers page: boards.greenhouse.io/<token>, jobs.lever.co/<token>,
   jobs.ashbyhq.com/<token>, careers.smartrecruiters.com/<token>, apply.workable.com/<token>. */
import { getJson, report, sleep, isoDay } from "../lib/util.mjs";

const ATS = {
  greenhouse: t => ({ api: `https://boards-api.greenhouse.io/v1/boards/${t}/jobs`, url: `https://boards.greenhouse.io/${t}`, list: j => (j.jobs || []).map(x => ({ title: x.title, loc: x.location && x.location.name, at: x.updated_at })) }),
  lever: t => ({ api: `https://api.lever.co/v0/postings/${t}?mode=json`, url: `https://jobs.lever.co/${t}`, list: j => (Array.isArray(j) ? j : []).map(x => ({ title: x.text, loc: x.categories && x.categories.location, at: x.createdAt ? new Date(x.createdAt).toISOString() : null })) }),
  ashby: t => ({ api: `https://api.ashbyhq.com/posting-api/job-board/${t}`, url: `https://jobs.ashbyhq.com/${t}`, list: j => (j.jobs || []).map(x => ({ title: x.title, loc: x.location, at: x.publishedAt })) }),
  smartrecruiters: t => ({ api: `https://api.smartrecruiters.com/v1/companies/${t}/postings?limit=100`, url: `https://careers.smartrecruiters.com/${t}`, list: j => (j.content || []).map(x => ({ title: x.name, loc: x.location && x.location.city, at: x.releasedDate })) }),
  workable: t => ({ api: `https://apply.workable.com/api/v1/widget/accounts/${t}`, url: `https://apply.workable.com/${t}`, list: j => (j.jobs || []).map(x => ({ title: x.title, loc: x.city, at: x.published_on })) })
};

export async function collectJobs(G, C = {}) {
  const J = C.jobs || {};
  const rep = report("jobs", J.label || "Hiring signals", "api", "", "Daily");
  const boards = (J.boards || []).filter(b => ATS[b.ats] && b.token);
  if (!boards.length) { rep.status = "ok"; rep.note = "No job boards configured"; return { rep, hits: {}, boards: {} }; }
  const match = J.match ? (J.match instanceof RegExp ? J.match : new RegExp(J.match, "i")) : null;
  const min = J.min || 1;
  const hits = {}, seen = {};
  let ok = 0, fail = 0;
  for (const b of boards) {
    const A = ATS[b.ats](b.token);
    try {
      const all = A.list(await getJson(A.api, { timeout: 20000, retries: 1 }));
      const rel = match ? all.filter(x => match.test(x.title || "")) : all;
      seen[b.acct] = { open: all.length, matching: rel.length, url: A.url };
      if (rel.length >= min) hits[b.acct] = { n: rel.length, open: all.length, titles: rel.slice(0, 5).map(x => x.title), url: A.url, source: b.ats, date: isoDay() };
      ok++;
    } catch { fail++; }
    await sleep(250);
  }
  rep.items = Object.keys(hits).length;
  rep.status = ok === 0 ? "failed" : fail ? "partial" : "ok";
  rep.note = ok + " of " + boards.length + " boards read, " + Object.keys(hits).length + " accounts hiring for the roles that matter";
  return { rep, hits, boards: seen };
}
