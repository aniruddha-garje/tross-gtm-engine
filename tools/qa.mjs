#!/usr/bin/env node
/* Renders every page at desktop and phone width and fails on anything a reader would notice:
   script errors, unfilled {tokens}, "undefined" or "NaN" on the page, empty numbers, sideways scrolling on a phone,
   and links to pages that do not exist. Screenshots land in qa/.
   node tools/qa.mjs [--offline] [--only market,prospects] [--widths 1440,390]
   Needs Playwright once: npm i -D playwright && npx playwright install chromium */
import fs from "node:fs";
import path from "node:path";
import { loadSite, rel, args, log } from "./lib.mjs";
import { serve } from "./serve.mjs";

const A = args();
let pw;
try { pw = await import("playwright"); } catch {
  try { const { createRequire } = await import("node:module"); pw = createRequire(import.meta.url)("playwright"); } catch {
    console.error("Playwright is not installed. Run: npm i -D playwright && npx playwright install chromium\nThen run node tools/qa.mjs again.");
    process.exit(2);
  }
}
const { chromium } = pw.default || pw;
const { G, R } = loadSite();
const NAV = (R.nav && R.nav.length ? R.nav : [{ id: "market" }, { id: "segments" }, { id: "warm" }, { id: "signals" }, { id: "events" }, { id: "prospects" }, { id: "library" }, { id: "next" }]).filter(n => n.show !== false);
const slugs = new Set(["", ...NAV.map(n => n.slug || n.id)]);
const only = A.only ? String(A.only).split(",") : null;
const routes = ["", ...NAV.map(n => n.slug || n.id)].filter(r => !only || only.includes(r) || (r === "" && only.includes("home")));
const libTabs = ["objections", "pilot", "measure", "brand", "icp", "findings", "sources"];
const libSlug = (NAV.find(n => n.id === "library") || {}).slug || "library";
if (!only || only.includes("library")) libTabs.forEach(t => routes.push(libSlug + "/" + t));
const widths = String(A.widths || "1440,390").split(",").map(Number);
const out = rel("qa");
fs.mkdirSync(out, { recursive: true });

const port = 8800 + Math.floor(Math.random() * 150);
const server = await serve("site", port);
let browser;
for (const opt of [{}, { channel: "chrome" }, { executablePath: "/usr/bin/google-chrome" }]) {
  try { browser = await chromium.launch(Object.assign({ args: ["--no-sandbox"] }, opt)); break; } catch { /* try the next way */ }
}
if (!browser) { console.error("Could not start Chromium. Run: npx playwright install chromium"); server.close(); process.exit(2); }

const problems = [];
const report = [];
for (const w of widths) {
  const ctx = await browser.newContext({ viewport: { width: w, height: w < 600 ? 844 : 900 }, deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  let errs = [];
  page.on("pageerror", e => errs.push("script error: " + e.message));
  page.on("console", m => { if (m.type() === "error" && !/favicon|ERR_|net::|Failed to load resource|fonts\.g/.test(m.text())) errs.push("console: " + m.text().slice(0, 200)); });
  if (A.offline) await page.route(/^https?:\/\/(?!localhost)/, r => r.abort());
  for (const r of routes) {
    errs = [];
    const name = (r || "home").replace(/\//g, "_") + "-" + w;
    await page.goto(`http://localhost:${port}/index.html#/${r}`, { waitUntil: "load" });
    await page.waitForTimeout(1200);
    /* Screenshots show the finished page: no reveal fades caught halfway. */
    await page.addStyleTag({ content: "*,*::before,*::after{transition-duration:0s!important;transition-delay:0s!important}.rv{opacity:1!important;transform:none!important}" });
    await page.evaluate(() => document.querySelectorAll(".rv").forEach(e => e.classList.add("in")));
    await page.waitForTimeout(150);
    const found = await page.evaluate(() => {
      const main = document.getElementById("main");
      /* Read every visible text node, skipping places where braces are meant (merge fields, recipes). */
      const skip = n => n.parentElement && n.parentElement.closest(".ph, pre, code, textarea, script, style, option");
      const walker = document.createTreeWalker(main, NodeFilter.SHOW_TEXT);
      const parts = [];
      for (let n = walker.nextNode(); n; n = walker.nextNode()) if (!skip(n) && n.nodeValue.trim()) parts.push(n.nodeValue.trim());
      const text = parts.join(" ");
      const tokens = [...new Set((text.match(/\{[a-zA-Z_][a-zA-Z0-9_.]*\}/g) || []))];
      const bad = [...new Set(parts.filter(t => /^(null|undefined|NaN|false|true)$/.test(t) || /\b(undefined|NaN)\b|\[object Object\]/.test(t)).map(t => t.slice(0, 40)))];
      const emptyKpis = [...main.querySelectorAll(".kpi dd, .why-k, .sum-v, .big")].filter(e => !e.textContent.trim()).length;
      const sections = main.querySelectorAll("section").length;
      const iw = window.innerWidth;
      const wide = document.documentElement.scrollWidth > iw + 1;
      const culprits = wide ? [...main.querySelectorAll("*")].filter(e => { const b = e.getBoundingClientRect(); return b.width > 0 && b.right > iw + 2 && !e.closest(".tbl-wrap, .scroll-x, pre, .tl, .lb, table"); }).slice(0, 4).map(e => e.tagName.toLowerCase() + (e.className && typeof e.className === "string" ? "." + e.className.split(" ").join(".") : "")) : [];
      const links = [...document.querySelectorAll('a[href^="#/"]')].map(a => a.getAttribute("href").replace(/^#\//, "").split(/[/?]/)[0]);
      const h1 = (main.querySelector("h1") || {}).textContent || "";
      return { tokens, bad, emptyKpis, sections, wide, culprits, links: [...new Set(links)], h1, chars: text.length };
    });
    const bad = found.links.filter(l => !slugs.has(l));
    const issues = [...errs];
    if (found.tokens.length) issues.push("unfilled tokens: " + found.tokens.join(" "));
    if (found.bad.length) issues.push("shows " + found.bad.join(", "));
    if (found.emptyKpis) issues.push(found.emptyKpis + " empty numbers");
    if (found.wide && w < 600) issues.push("scrolls sideways on a phone" + (found.culprits.length ? " (" + found.culprits.join(", ") + ")" : ""));
    if (bad.length) issues.push("links to missing pages: " + bad.join(", "));
    if (found.chars < 200) issues.push("page is nearly empty");
    await page.screenshot({ path: path.join(out, name + ".png"), fullPage: true });
    report.push({ route: r || "home", width: w, h1: found.h1.trim(), sections: found.sections, issues });
    issues.forEach(i => problems.push((r || "home") + " @" + w + ": " + i));
  }
  await ctx.close();
}

/* One interaction pass: select a prospect and open the composer, which exercises scoring, reasons and the first touch. */
try {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await ctx.newPage();
  const errs = [];
  page.on("pageerror", e => errs.push(e.message));
  if (A.offline) await page.route(/^https?:\/\/(?!localhost)/, r => r.abort());
  const pslug = (NAV.find(n => n.id === "prospects") || {}).slug || "prospects";
  await page.goto(`http://localhost:${port}/index.html#/${pslug}`, { waitUntil: "load" });
  await page.waitForTimeout(900);
  const row = await page.$(".prow-h");
  if (row) {
    await row.click();
    await page.waitForTimeout(300);
    const box = await page.$(".prow-h input[type=checkbox]:not([disabled])");
    if (box) { await box.click().catch(() => {}); await page.waitForTimeout(300); }   /* the list re-renders on select */
    const act = await page.$(".actbar .pill");
    if (act) { await act.click(); await page.waitForTimeout(600); }
    const draft = await page.evaluate(() => { const d = document.querySelector("#overlay"); return d ? d.innerText : ""; });
    if (act && draft.length < 80) problems.push("composer: opened but showed no draft");
    if (/undefined|NaN/.test(draft)) problems.push("composer: draft shows undefined or NaN");
    await page.screenshot({ path: path.join(out, "composer-1440.png") });
  } else problems.push("prospects: no rows to open");
  errs.forEach(e => problems.push("interaction script error: " + e));
  await ctx.close();
} catch (e) { problems.push("interaction pass failed: " + e.message); }

await browser.close();
server.close();
fs.writeFileSync(path.join(out, "report.json"), JSON.stringify({ at: new Date().toISOString(), org: G.meta && G.meta.org, report, problems }, null, 1));
log("QA for " + (G.meta && G.meta.org) + ": " + report.length + " renders, " + problems.length + " problems. Screenshots in qa/.");
problems.slice(0, 60).forEach(p => log("  x " + p));
process.exit(problems.length ? 1 : 0);
