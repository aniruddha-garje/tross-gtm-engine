/* US labour-cost pack: BLS OEWS, straight from the public API. Use it when the product saves (or prices against)
   labour hours, so the market map can show what one worker costs in every state.
   Series id = OE U {S|N|M} area(7) industry(6) occupation(6) datatype(2); datatype 08 = hourly median, 01 = employment.
   Unregistered keys get 25 requests a day, so the full pull only runs when the cache is a week old.
   Config (pipeline/config.mjs): packs.bls = { primary: "472082", series: { finishing: "472082", ... }, metros: true } */
import { getJson, report, readJson, writeJson, sleep } from "../lib/util.mjs";

const FIPS = { AL: "01", AK: "02", AZ: "04", AR: "05", CA: "06", CO: "08", CT: "09", DE: "10", DC: "11", FL: "12", GA: "13", HI: "15", ID: "16", IL: "17", IN: "18", IA: "19", KS: "20", KY: "21", LA: "22", ME: "23", MD: "24", MA: "25", MI: "26", MN: "27", MS: "28", MO: "29", MT: "30", NE: "31", NV: "32", NH: "33", NJ: "34", NM: "35", NY: "36", NC: "37", ND: "38", OH: "39", OK: "40", OR: "41", PA: "42", RI: "44", SC: "45", SD: "46", TN: "47", TX: "48", UT: "49", VT: "50", VA: "51", WA: "53", WV: "54", WI: "55", WY: "56" };
const METROS = { "New York": "0035620", Chicago: "0016980", Seattle: "0042660", Boston: "0014460", "San Francisco": "0041860", "Los Angeles": "0031080", Dallas: "0019100", Phoenix: "0038060", Honolulu: "0046520", Philadelphia: "0037980", Atlanta: "0012060", Miami: "0033100", Washington: "0047900", Houston: "0026420", Minneapolis: "0033460", Denver: "0019740", Portland: "0038900" };
const CACHE = "data/wages-cache.json";
const API = "https://api.bls.gov/publicAPI/v2/timeseries/data/";

const soc = s => String(s).replace(/\D/g, "");
const stateId = (st, code, dt) => `OEUS${FIPS[st]}${"0".repeat(11)}${code}${dt}`;
const metroId = (m, code, dt) => `OEUM${m}${"0".repeat(6)}${code}${dt}`;
const natId = (code, dt) => `OEUN${"0".repeat(13)}${code}${dt}`;

async function fetchSeries(ids, key) {
  const out = {};
  for (let i = 0; i < ids.length; i += 25) {
    const payload = { seriesid: ids.slice(i, i + 25), startyear: String(new Date().getUTCFullYear() - 2), endyear: String(new Date().getUTCFullYear()) };
    if (key) payload.registrationkey = key;
    const j = await getJson(API, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(payload), timeout: 30000, retries: 2 });
    if (j.status !== "REQUEST_SUCCEEDED") throw new Error("BLS: " + (j.message || []).join(" ").slice(0, 160));
    for (const s of j.Results?.series || []) {
      const d = s.data?.[0];
      if (d && d.value !== "-" && d.value !== "*") out[s.seriesID] = { value: +d.value, year: d.year };
    }
    await sleep(300);
  }
  return out;
}

/* Older caches (the Origin v2 engine) used wage/trades; read either shape. */
function asGeo(c) {
  if (!c) return null;
  if (c.items) return c;
  const items = {};
  Object.entries(c.states || {}).forEach(([k, v]) => { items[k] = { value: v.wage, jobs: v.jobs }; });
  return { pulledAt: c.pulledAt, year: c.year, national: c.national, items, metros: c.metros || {}, series: c.trades || {}, changed: c.changed || [] };
}

export async function collectWages(G, C = {}) {
  const P = (C.packs && C.packs.bls) || {};
  if (!P.primary && !P.series) { const rep0 = report("bls", "BLS wage survey", "api", "https://www.bls.gov/oes/", "Daily check"); rep0.status = "ok"; rep0.note = "Not configured: set packs.bls.primary to an SOC code"; return { rep: rep0, geo: null }; }
  const series = P.series || { main: P.primary };
  const primary = soc(P.primary || Object.values(series)[0]);
  const metros = P.metros === false ? {} : P.metros && typeof P.metros === "object" ? P.metros : METROS;
  const rep = report("bls", P.label || "BLS wage survey", "api", "https://www.bls.gov/oes/", "Daily check");
  const cache = asGeo(readJson(CACHE, null));
  const key = process.env.BLS_API_KEY || "";
  const age = cache ? (Date.now() - Date.parse(cache.pulledAt)) / 86400000 : 999;
  const n = Object.keys(series).length;
  if (cache && age < 7) {
    rep.status = "ok"; rep.items = Object.keys(cache.items).length;
    rep.note = "Survey year " + cache.year + ". Annual data, re-pulled weekly.";
    return { rep, geo: cache };
  }
  try {
    const sentinel = await fetchSeries([natId(primary, "08")], key);
    const nat = sentinel[natId(primary, "08")];
    if (!nat) throw new Error("national series " + primary + " returned no value");
    const states = Object.keys(FIPS);
    const ids = [];
    states.forEach(s => { ids.push(stateId(s, primary, "08")); ids.push(stateId(s, primary, "01")); });
    Object.values(metros).forEach(c => ids.push(metroId(c, primary, "08")));
    Object.values(series).map(soc).forEach(code => { ids.push(natId(code, "08")); ids.push(natId(code, "01")); });
    Object.values(series).map(soc).filter(code => code !== primary).forEach(code => states.forEach(s => ids.push(stateId(s, code, "08"))));
    const r = await fetchSeries([...new Set(ids)], key);

    const out = { pulledAt: new Date().toISOString(), year: nat.year, national: nat.value, items: {}, metros: {}, series: {} };
    states.forEach(s => {
      const w = r[stateId(s, primary, "08")], e = r[stateId(s, primary, "01")];
      if (w) out.items[s] = { value: w.value, jobs: e ? e.value : null };
    });
    Object.entries(metros).forEach(([name, c]) => { const w = r[metroId(c, primary, "08")]; if (w) out.metros[name] = w.value; });
    Object.entries(series).forEach(([k, code]) => {
      code = soc(code);
      const s = {};
      states.forEach(st => { const w = r[stateId(st, code, "08")]; if (w) s[st] = w.value; });
      out.series[k] = { soc: code, national: r[natId(code, "08")]?.value ?? null, jobs: r[natId(code, "01")]?.value ?? null, states: s };
    });
    /* Anything that moved against the researched file is worth showing, not hiding. */
    const items = (G.geo && G.geo.items) || [];
    out.changed = items.filter(w => out.items[w[0]] && Math.abs(out.items[w[0]].value - w[2]) >= 0.005).map(w => ({ st: w[0], name: w[1], research: w[2], live: out.items[w[0]].value }));
    writeJson(CACHE, out);
    rep.status = "ok"; rep.items = Object.keys(out.items).length;
    rep.note = Object.keys(out.items).length + " states, " + Object.keys(out.metros).length + " metros, " + n + (n === 1 ? " occupation" : " occupations") + ". Survey year " + out.year + ".";
    return { rep, geo: out };
  } catch (e) {
    /* OEWS only changes once a year, so a throttled pull with a recent cache is not a real failure. */
    rep.status = cache ? (age < 45 ? "ok" : "stale") : "failed";
    rep.note = cache ? "Survey year " + cache.year + ". Using the last pull; BLS said: " + String(e.message || e).slice(0, 70) : String(e.message || e).slice(0, 160);
    return { rep, geo: cache };
  }
}
