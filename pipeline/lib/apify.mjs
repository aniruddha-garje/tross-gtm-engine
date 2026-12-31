/* One Apify actor run, with a month-to-date spend ledger kept in data/state.json (state.apify).
   Only public, no-login actors are used. The token comes from APIFY_TOKEN and is never logged.
   runActor(actorId, input, { maxItems, maxTotalChargeUsd = 1, timeoutSecs = 600, state, capUsd = 15, pricePerItemUsd })
   returns { items, costUsd, estimated, status } or { skipped: reason }. It never throws.
   serp(query, { when, country, state, capUsd }) is one Google search through Apify's Google SERP proxy, which works
   on plans that cannot run public actors. Same return shape; items are { title, url }. */
import http from "node:http";
import { get, sleep, stripHtml } from "./util.mjs";

const API = "https://api.apify.com/v2";
const FINAL = ["SUCCEEDED", "FAILED", "TIMED-OUT", "ABORTED"];
const month = () => new Date().toISOString().slice(0, 7);

export function ledger(state) {
  const L = (state.apify = state.apify || {});
  if (L.month !== month()) Object.assign(L, { month: month(), spentUsd: 0, runs: [] });
  return L;
}

async function call(path, token, opts = {}) {
  const res = await get(API + path, { ...opts, timeout: 90000, retries: opts.method === "POST" ? 0 : 1, headers: { authorization: "Bearer " + token, "content-type": "application/json" } });
  if (!res.ok) {
    const msg = ((await res.json().catch(() => ({}))).error || {}).message || "";
    throw new Error("Apify HTTP " + res.status + (msg ? ": " + msg : " on " + path.split("?")[0]));
  }
  const j = await res.json();
  return Array.isArray(j) ? j : j.data;   /* dataset items come back as a bare array */
}

export async function runActor(actorId, input, { maxItems, maxTotalChargeUsd = 1, timeoutSecs = 600, state = {}, capUsd = 15, pricePerItemUsd } = {}) {
  const token = process.env.APIFY_TOKEN;
  if (!token) return { skipped: "no APIFY_TOKEN" };
  const L = ledger(state);
  if (L.spentUsd >= capUsd) return { skipped: "monthly Apify cap of $" + capUsd + " reached ($" + L.spentUsd.toFixed(2) + " spent)" };
  const id = actorId.replace("/", "~");
  try {
    const q = new URLSearchParams({ maxTotalChargeUsd: String(maxTotalChargeUsd), timeout: String(timeoutSecs) });
    if (maxItems) q.set("maxItems", String(maxItems));
    let run = await call("/actors/" + id + "/runs?" + q, token, { method: "POST", body: JSON.stringify(input || {}) });
    const until = Date.now() + (timeoutSecs + 120) * 1000;
    while (!FINAL.includes(run.status) && Date.now() < until) run = await call("/actor-runs/" + run.id + "?waitForFinish=60", token);
    const items = run.defaultDatasetId
      ? await call("/datasets/" + run.defaultDatasetId + "/items?clean=true" + (maxItems ? "&limit=" + maxItems : ""), token).catch(() => [])
      : [];
    /* The first read after a run can show preliminary costs, so read the run again a little later. */
    await sleep(10000);
    const fresh = await call("/actor-runs/" + run.id, token).catch(() => run);
    let costUsd = typeof fresh.usageTotalUsd === "number" ? fresh.usageTotalUsd : null, estimated = false;
    if (costUsd === null) { costUsd = (Array.isArray(items) ? items.length : 0) * (pricePerItemUsd || 0); estimated = true; }
    L.spentUsd = +(L.spentUsd + costUsd).toFixed(4);
    L.runs.push({ actor: actorId, day: new Date().toISOString().slice(0, 10), status: fresh.status || run.status, items: Array.isArray(items) ? items.length : 0, costUsd: +costUsd.toFixed(4), estimated });
    return { items: Array.isArray(items) ? items : [], costUsd, estimated, status: fresh.status || run.status };
  } catch (e) {
    const msg = String(e && e.message || e);
    /* An account whose plan cannot run public actors is a setting to change, not a broken source. */
    if (/public Actor/i.test(msg)) return { skipped: "the Apify plan on this token cannot run public actors" };
    return { error: msg.slice(0, 140), items: [] };
  }
}

/* ---------- Google results ---------- */
const SERP_USD = 0.0025;   /* list price of one search; Apify bills it monthly, so the ledger entry is an estimate */
let password = null;       /* the account's own proxy password, read once per run and kept in memory only */

const viaProxy = (url, pw) => new Promise((resolve, reject) => {
  const req = http.request({ host: "proxy.apify.com", port: 8000, path: url, timeout: 60000, headers: { host: "www.google.com", "proxy-authorization": "Basic " + Buffer.from("groups-GOOGLE_SERP:" + pw).toString("base64") } }, res => {
    let body = "";
    res.setEncoding("utf8");
    res.on("data", d => { body += d; });
    res.on("end", () => resolve({ status: res.statusCode, body }));
  });
  req.on("timeout", () => req.destroy(new Error("search timed out")));
  req.on("error", reject);
  req.end();
});

/* A result is a link that wraps an h3. Google writes the address either plainly or as /url?q=... */
export function parseSerp(html) {
  const out = new Map();
  for (const m of html.matchAll(/<a\b[^>]*?href="([^"]+)"[^>]*>((?:(?!<\/a>)[\s\S])*?)<h3[^>]*>([\s\S]*?)<\/h3>/gi)) {
    let url = m[1].replace(/&amp;/g, "&");
    if (url.startsWith("/url?")) url = new URLSearchParams(url.slice(5)).get("q") || "";
    if (/^https?:/.test(url) && !/^https?:\/\/([a-z]+\.)*google\./.test(url)) out.set(url, { url, title: stripHtml(m[3]) });
  }
  return [...out.values()];
}

export async function serp(query, { when, country = "us", state = {}, capUsd = 15 } = {}) {
  const token = process.env.APIFY_TOKEN;
  if (!token) return { skipped: "no APIFY_TOKEN" };
  const L = ledger(state);
  if (L.spentUsd >= capUsd) return { skipped: "monthly Apify cap of $" + capUsd + " reached ($" + L.spentUsd.toFixed(2) + " spent)" };
  try {
    if (!password) password = (await call("/users/me", token)).proxy.password;
    const q = new URLSearchParams({ q: query, num: "20", hl: "en", gl: country });
    if (when) q.set("tbs", "qdr:" + when);
    const { status, body } = await viaProxy("http://www.google.com/search?" + q, password);
    if (status === 402) return { skipped: "the Google search quota on this Apify plan is used up for the month" };
    if (status !== 200) throw new Error("Google search HTTP " + status);
    L.spentUsd = +(L.spentUsd + SERP_USD).toFixed(4);
    L.searches = (L.searches || 0) + 1;
    const items = parseSerp(body);
    if (!items.length && !/did not match any documents/i.test(body)) throw new Error("no results could be read from the Google page");
    return { items, costUsd: SERP_USD, estimated: true, status: "SUCCEEDED" };
  } catch (e) { return { error: String(e && e.message || e).slice(0, 140), items: [] }; }
}
