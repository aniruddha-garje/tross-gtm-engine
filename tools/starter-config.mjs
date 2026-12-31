/* What the daily run reads for the __ORG__ engine, and how it reads it. Start from these defaults and make them
   specific: the queries should be the searches a sharp SDR would run every morning for this market, and the rules
   should turn headlines into the same signal keys the site's signal library uses (GTM.signals).

   news.queries   Google News searches for the market; lens says what each search is for
   news.rules     how a headline becomes a signal kind; first match wins (see collectors/news.mjs)
   accountKinds   which kinds count as a signal on an account when its name is in the headline
   claims         phrases to re-check on the company's own site every day
   jobs           public job boards for accounts (Greenhouse, Lever, Ashby, SmartRecruiters, Workable)
   packs          optional source packs: bls (US wages by state), permits (US city permits), usaspending (US federal)
   custom         extra collectors written here, for a source no pack covers */

const FUNDING = /\b(raises?|raised|funding|series [a-e]|seed round|investment|invests?|backed by)\b/i;
const EXPAND = /\b(expands?|expansion|opens? (a |its )?(new )?(office|plant|facility|hub|centre|center|branch)|enters?|launch(es|ed)? in|new market)\b/i;
const LEADER = /\b(appoints?|appointed|names?|named|hires?|joins? as|new) (a |its |as )?(chief|head|vp|vice president|director|cxo|ceo|cto|cio|cfo|coo|cro)\b/i;
const LAUNCH = /\b(launch(es|ed)?|unveils?|rolls? out|introduces?|debuts?)\b/i;
const PARTNER = /\b(partners? with|partnership|ties? up|tie-up|alliance|collaborat\w+)\b/i;
const WIN = /\b(wins?|won|awarded|bags?|secures?|contract|deal|order)\b/i;
const CUTS = /\b(layoffs?|lays? off|job cuts|downsiz\w+|shuts? down|insolven\w+|bankrupt\w*)\b/i;
const FINANCE_NOISE = /\b(shares?|stock|nifty|sensex|nasdaq|price target|quarterly results|q[1-4] results)\b/i;

export default {
  locale: { hl: "en-US", gl: "US", ceid: "US:en" },   /* India: { hl: "en-IN", gl: "IN", ceid: "IN:en" } */

  news: {
    windowDays: 120,
    queries: [
      /* Market searches. Replace with the category, the problem, the competitors and the buyer's world. Examples:
         { q: '"category keyword" OR "problem keyword" when:30d', lens: "market" },
         { q: '"Competitor A" OR "Competitor B"', lens: "competitor" } */
    ],
    exclude: null,            /* a regex of places outside the target market, e.g. /\b(UK|London|Australia)\b/i */
    excludeExempt: ["competitor"],
    rules: [
      { kind: "skip", all: [/\b__ORG_RE__\b/i] },   /* the founders know their own press */
      { kind: "funding", all: [FUNDING], not: [FINANCE_NOISE], needs: "named", fallthrough: true },
      { kind: "leader", all: [LEADER], needs: "named", fallthrough: true },
      { kind: "expansion", all: [EXPAND], not: [FINANCE_NOISE], needs: "named", fallthrough: true },
      { kind: "partner", all: [PARTNER], needs: "named", fallthrough: true },
      { kind: "launch", all: [LAUNCH], needs: "named", fallthrough: true },
      { kind: "win", all: [WIN], not: [FINANCE_NOISE], needs: "named", fallthrough: true },
      { kind: "cuts", all: [CUTS], needs: "named", fallthrough: true }
    ],
    fallbackKind: "mention",
    perAccount: true,          /* also search each account by name, so its own news is found */
    skipTiers: ["excl"],
    ambiguous: [],             /* account names that are common words; they need context to count */
    context: /\b(company|firm|business|customers?|platform|contract|deal|launch|clients?)\b/i,
    aliases: {}                /* { accountId: ["Other name", "Ticker"] } */
  },

  accountKinds: ["funding", "leader", "expansion", "partner", "launch", "win", "cuts"],
  delayKinds: [],

  claims: { url: "", checks: [] },   /* { url: "https://company.com/", checks: [["Claim label", /phrase on the page/i]] } */

  jobs: { kind: "hiring", match: null, min: 2, boards: [] },

  packs: {},

  custom: []
};
