/* Connector watch (daily, free). Reads Tross's own integrations page, records each system and its operation count,
   and diffs against the last read. A newly listed system is a market signal, connector_launch, naming every account
   whose customers use that system: that is the Connector launch play. */
import { sig } from "./shared.mjs";

const URL_ = "https://ontross.com/integrations";

export function parse(text) {
  const total = text.match(/(\d+)\s+integrations\s*·\s*(\d+)\s+operations/i);
  const body = text.split(/across EHRs and payer portals/i).slice(1).join(" ") || text;
  const systems = {};
  /* Each card reads "<Name> <n> operations ... View all <n> operations →" or "<Name> 1 operation ... View operation →". */
  body.split("→").forEach(chunk => {
    const m = chunk.match(/^\s*([A-Za-z][A-Za-z0-9.&' ]{1,40}?)\s+(\d+)\s+operations?\b/);
    if (m && !/^view/i.test(m[1])) systems[m[1].trim()] = +m[2];
  });
  return { integrations: total ? +total[1] : null, operations: total ? +total[2] : null, systems };
}

export default {
  id: "connectors",
  name: "Tross connector watch",
  async run({ G, util, state, today }) {
    const rep = util.report("connectors", "Tross connector watch (integrations page)", "page read", URL_, "Daily");
    const res = await util.get(URL_, { timeout: 20000, retries: 1 }).catch(e => ({ ok: false, status: e.name }));
    if (!res.ok) { rep.status = "failed"; rep.note = "Integrations page did not answer (" + res.status + ")"; return { rep, signals: [] }; }
    const now = parse(util.stripHtml(await res.text()));
    const names = Object.keys(now.systems);
    if (names.length < 5) { rep.status = "failed"; rep.note = "Could not read the integration cards; the page layout may have changed"; return { rep, signals: [] }; }
    const before = state.connectors;
    const key = G.sysKey;
    const signals = [];
    if (before && before.systems) {
      names.filter(n => before.systems[n] === undefined).forEach(n => {
        const who = G.accounts.filter(a => (a.systems || []).some(s => key(s) === key(n)));
        const s = sig("connector_launch", null, "Tross now lists " + n + " (" + now.systems[n] + " operations)" + (who.length ? ": " + who.length + " tracked accounts use it" : ""), URL_, today, "Tross integrations page");
        s.entities = who.map(a => a.id);
        signals.push(s);
      });
      Object.keys(before.systems).filter(n => now.systems[n] === undefined).forEach(n =>
        signals.push(sig("connector_change", null, n + " is no longer listed on Tross's integrations page", URL_, today, "Tross integrations page")));
    }
    /* A launch stays in the feed for 90 days, not just the morning it was seen. */
    const recent = [...signals, ...((before && before.recent) || [])].filter(s => (Date.parse(today) - Date.parse(s.date)) / 864e5 <= 90);
    state.connectors = { day: today, ...now, recent, firstSeen: Object.fromEntries(names.map(n => [n, (before && before.firstSeen && before.firstSeen[n]) || (before ? today : null)])) };
    const shown = now.integrations !== null ? now.integrations + " integrations and " + now.operations + " operations listed" : names.length + " systems read";
    const opsSum = Object.values(now.systems).reduce((t, x) => t + x, 0);
    rep.status = now.integrations !== null && (names.length !== now.integrations || opsSum !== now.operations) ? "partial" : "ok";
    rep.items = names.length;
    rep.note = shown + (rep.status === "partial" ? " (cards add up to " + names.length + " and " + opsSum + ")" : "") + (before ? ", " + signals.length + " changes since the last read" : ", first read stored");
    return { rep, signals: recent };
  }
};
