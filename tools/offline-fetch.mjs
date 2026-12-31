/* Replays the daily run without a network: node --import ./tools/offline-fetch.mjs pipeline/run.mjs
   Every Google News search returns the headlines stored in OFFLINE_NEWS (a live.json from an earlier run),
   so the classifier can be checked against a known-good output. Every other request fails, which also
   exercises each collector's fallback to its last good data. */
import fs from "node:fs";

const file = process.env.OFFLINE_NEWS;
const prior = file && fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, "utf8")) : { signals: [] };
const esc = s => String(s || "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const items = (prior.signals || []).map(s => `<item><title>${esc(s.title)} - ${esc(s.source)}</title><link>${esc(s.url)}</link><pubDate>${new Date(s.date + "T12:00:00Z").toUTCString()}</pubDate><source url="https://example.com">${esc(s.source)}</source></item>`).join("");
const rss = `<?xml version="1.0"?><rss><channel>${items}</channel></rss>`;
let calls = 0;

globalThis.fetch = async (url) => {
  calls++;
  const u = String(url);
  if (u.startsWith("https://news.google.com/rss/search")) return new Response(rss, { status: 200, headers: { "content-type": "application/rss+xml" } });
  return new Response("offline", { status: 503 });
};
/* Speed: the collectors pause between requests to be polite; offline there is nothing to be polite to. */
const realTimeout = globalThis.setTimeout;
globalThis.setTimeout = (fn, ms, ...a) => realTimeout(fn, Math.min(ms || 0, 5), ...a);
process.on("exit", () => console.log("offline: " + calls + " requests answered from fixtures"));
