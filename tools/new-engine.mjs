#!/usr/bin/env node
/* Start a new engine from this template.
   node tools/new-engine.mjs --org "Acme Robotics" [--slug acme] [--url https://acme.com] [--by "Your name"]
                             [--out ../acme-gtm-engine] [--example demo|origin] [--accent "#0f62fe"]
   Copies the engine code (site, pipeline, tools, workflow) and writes the files that are the company's own:
   site/data/*.js (research and reasoning), site/data/theme.json, pipeline/config.mjs and README.md.
   With --example the data of an example engine is copied too, so the site renders at once (for testing). */
import fs from "node:fs";
import path from "node:path";
import { ROOT, rel, args, slugify, log, fail } from "./lib.mjs";

const A = args();
if (!A.org && !A.example) fail("Give the company: --org \"Company name\"");
const ex = A.example ? String(A.example) : null;
if (ex && !fs.existsSync(rel("examples/" + ex))) fail("No example called " + ex + " (have: " + fs.readdirSync(rel("examples")).join(", ") + ")");
const org = A.org || null;
const slug = A.slug || (org ? slugify(org.replace(/\b(inc|ltd|llc|pvt|private|limited|technologies|technology|labs)\b\.?/gi, "")) : ex);
const out = path.resolve(A.out || path.join(ROOT, "..", slug + "-gtm-engine"));
if (fs.existsSync(out) && fs.readdirSync(out).filter(f => f !== ".git").length && !A.force) fail(out + " is not empty. Pick another --out, or add --force.");

const copy = (from, to, filter = () => true) => {
  const src = path.join(ROOT, from), dst = path.join(out, to || from);
  if (!fs.existsSync(src)) return;
  if (fs.statSync(src).isDirectory()) { fs.mkdirSync(dst, { recursive: true }); fs.readdirSync(src).forEach(f => { if (filter(path.join(from, f))) copy(path.join(from, f), path.join(to || from, f), filter); }); }
  else { fs.mkdirSync(path.dirname(dst), { recursive: true }); fs.copyFileSync(src, dst); }
};
const put = (to, text) => { const f = path.join(out, to); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, text); };

/* engine code */
copy("site/assets");
copy("pipeline", "pipeline", f => !/config\.mjs$/.test(f));
copy("tools");
copy(".github");
["package.json", ".gitignore", "ENGINE.md", "RESEARCH.md"].forEach(f => copy(f));
fs.readdirSync(rel("examples")).forEach(e => { if (e !== ex && fs.existsSync(rel("examples/" + e + "/leak.txt"))) copy("examples/" + e + "/leak.txt", "tools/leaks/" + e + ".txt"); });
fs.mkdirSync(path.join(out, "data"), { recursive: true });

if (ex) {
  copy("examples/" + ex + "/site/data", "site/data");
  copy("examples/" + ex + "/theme.json", "site/data/theme.json");
  if (fs.existsSync(rel("examples/" + ex + "/config.mjs"))) copy("examples/" + ex + "/config.mjs", "pipeline/config.mjs");
  if (fs.existsSync(rel("examples/" + ex + "/live.json"))) copy("examples/" + ex + "/live.json", "site/data/live.json");
  if (fs.existsSync(rel("examples/" + ex + "/wages-cache.json"))) copy("examples/" + ex + "/wages-cache.json", "data/wages-cache.json");
} else {
  const M = { org, orgShort: A.short || org.split(/\s+/)[0], slug, orgUrl: A.url || "", title: "GTM Engine, prepared for " + (A.short || org), description: "A daily go-to-market engine for " + org + ". Shows who to call, why, and where to meet them. Independent work sample, not affiliated with " + org + ".", preparedBy: A.by || "the author", preparedFor: (A.short || org) + "'s founders", unit: ["account", "accounts"] };
  put("site/data/research.js", "/* " + org + " engine: the facts. Write the rest of window.GTM here (see ENGINE.md), or in more files beside it\n   (accounts.js, events.js, playbook.js), each adding keys with Object.assign. */\nwindow.GTM = Object.assign(window.GTM || {}, {\n  meta: " + JSON.stringify(M, null, 2).replace(/\n/g, "\n  ") + "\n});\n");
  put("site/data/reasoning.js", "/* " + org + " engine: the framing (see ENGINE.md). */\nwindow.REASON = Object.assign(window.REASON || {}, {\n});\n");
  put("site/data/theme.json", JSON.stringify({ why: "Replace with the brand's own colour and type, and say where they came from.", accent: A.accent || "#3d7cff", fonts: { sans: { family: "Inter Tight", weights: [300, 400, 500, 600, 700] }, mono: { family: "IBM Plex Mono", weights: [400, 500, 600] } } }, null, 2) + "\n");
}
const starter = () => fs.readFileSync(rel("tools/starter-config.mjs"), "utf8").replace(/__ORG_RE__/g, String((A.short || org || ex).split(/\s+/)[0]).replace(/[.*+?^${}()|[\]\\/]/g, "\\$&")).replace(/__ORG__/g, org || ex);
if (!fs.existsSync(path.join(out, "pipeline/config.mjs"))) put("pipeline/config.mjs", starter());
put("data/state.json", "{}\n");
const name = org || ex;
put("README.md", `# GTM Engine, prepared for ${name}

An independent work sample for ${name}'s founders. Not affiliated with or endorsed by ${name}. Built from public sources.

The site shows the reasoning behind a go-to-market plan: where the product pays for itself, who buys, why each account is on the list, which signals say "call now", and which events are worth the money. A daily GitHub Action refreshes the signals.

## How it runs

\`\`\`
GitHub Actions, daily at 04:17 UTC
  pipeline/run.mjs        reads every public source in pipeline/config.mjs, each isolated so one failure cannot stop the rest
  site/data/live.json     the day's output, committed to this repo
  GitHub Pages            republishes site/
\`\`\`

No secrets are needed. \`BLS_API_KEY\` is an optional repo secret that raises the US wage API's limit.

## Layout

- \`site/data/research.js\` (and any other \`site/data/*.js\`): the facts, each with a source
- \`site/data/reasoning.js\`: the framing on top of the facts: page copy, reasons, openers
- \`site/data/theme.json\`: brand colour and type; \`node tools/build.mjs\` turns it into theme.css and index.html
- \`pipeline/config.mjs\`: what the daily run reads and how it classifies headlines
- \`ENGINE.md\`: the data contract

## Commands

\`\`\`
node tools/validate.mjs      check the data
node tools/build.mjs         rebuild theme.css and index.html
node tools/qa.mjs            render every page at desktop and phone width (needs Playwright)
node tools/serve.mjs         preview at http://localhost:8080
node pipeline/run.mjs        run the daily engine locally
\`\`\`
`);
log("New engine for " + name + " in " + out);
log(ex ? "Copied the " + ex + " example's data." : "Next: write site/data/research.js and reasoning.js (see ENGINE.md), set the brand in site/data/theme.json, then\n  node tools/validate.mjs && node tools/build.mjs && node tools/qa.mjs");
