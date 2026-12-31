#!/usr/bin/env node
/* Put the engine on GitHub and switch on GitHub Pages, so it is public and refreshes itself every day.
   node tools/publish.mjs [--owner you] [--repo acme-gtm-engine] [--private] [--dry-run] [--prepare-only] [--no-wait] [--force]
   --prepare-only sets the site's own URL and rebuilds, for when you push some other way.
   Auth, in order: the GitHub CLI (gh auth login), then a GITHUB_TOKEN / GH_TOKEN with repo, workflow and pages
   rights, then an existing git remote you can push to (Pages may then need switching on by hand: Settings, Pages,
   Source: GitHub Actions). Nothing is pushed until validate passes. */
import { execSync, spawnSync } from "node:child_process";
import { loadSite, read, write, rel, args, log, fail, exists } from "./lib.mjs";

const A = args();
const sh = (cmd, opt = {}) => execSync(cmd, { cwd: rel("."), stdio: opt.quiet ? "pipe" : ["ignore", "pipe", "pipe"], encoding: "utf8", env: Object.assign({}, process.env, opt.env || {}) }).trim();
const can = cmd => { try { sh(cmd, { quiet: true }); return true; } catch { return false; } };
const sleep = ms => new Promise(r => setTimeout(r, ms));

/* 1. The data has to pass before anything goes public. */
const v = spawnSync(process.execPath, [rel("tools/validate.mjs")], { stdio: "inherit" });
if (v.status !== 0) fail("Fix the validation errors above, then publish again.");
const { G } = loadSite();
const M = G.meta || {};
if (M.demo) fail("This is demo data (meta.demo is true). Demo engines are never published.");

/* 2. Who is pushing, and where. */
const token = process.env.GITHUB_TOKEN || process.env.GH_TOKEN || "";
const hasGh = can("gh --version") && can("gh auth status");
const remote = can("git remote get-url origin") ? sh("git remote get-url origin", { quiet: true }) : "";
const fromRemote = (remote.match(/github\.com[:/]([^/]+)\/([^/.]+)(\.git)?$/) || []).slice(1, 3);
async function api(method, path, body) {
  if (hasGh) {
    const r = spawnSync("gh", ["api", "-X", method, path, "-H", "Accept: application/vnd.github+json", ...(body ? ["--input", "-"] : [])], { input: body ? JSON.stringify(body) : undefined, encoding: "utf8", cwd: rel(".") });
    let j = null; try { j = JSON.parse(r.stdout || "null"); } catch { /* not json */ }
    const status = r.status === 0 ? 200 : (/HTTP (\d{3})/.exec(r.stderr || "") || [0, 500])[1] * 1;
    return { status, json: j, text: r.stderr };
  }
  if (!token) return { status: 401, json: null, text: "no token" };
  const res = await fetch("https://api.github.com" + path, { method, headers: { authorization: "Bearer " + token, accept: "application/vnd.github+json", "content-type": "application/json", "user-agent": "gtm-engine-publish" }, body: body ? JSON.stringify(body) : undefined });
  let j = null; try { j = await res.json(); } catch { /* empty */ }
  return { status: res.status, json: j, text: j && j.message };
}
let owner = A.owner || fromRemote[0] || "";
if (!owner && (hasGh || token)) { const me = await api("GET", "/user"); owner = me.json && me.json.login; }
if (!owner) fail("Could not tell which GitHub account to use. Sign in with `gh auth login`, or set GITHUB_TOKEN, or pass --owner.");
const repo = A.repo || fromRemote[1] || (M.slug + "-gtm-engine");
const siteUrl = "https://" + owner.toLowerCase() + ".github.io/" + repo + "/";
log("Publishing " + (M.org || "the engine") + " to github.com/" + owner + "/" + repo + " (" + (A.private ? "private" : "public") + ")");
log("  auth: " + (hasGh ? "GitHub CLI" : token ? "token" : remote ? "existing git remote" : "none"));

/* 3. Point the site at its own address, so link previews and the live feed resolve. */
let rj = read("site/data/research.js");
const setMeta = (key, val) => {
  const re = new RegExp("(\\n\\s*" + key + ":\\s*)\"[^\"]*\"");
  if (re.test(rj)) rj = rj.replace(re, "$1" + JSON.stringify(val));
  else rj = rj.replace(/(\n(\s*)slug:\s*"[^"]*",?)/, (m, a, ind) => a.replace(/,?$/, ",") + "\n" + ind + key + ": " + JSON.stringify(val) + ",");
};
setMeta("siteUrl", siteUrl);
setMeta("feed", siteUrl + "data/live.json");
if (A["dry-run"]) { log("  dry run: would set meta.siteUrl to " + siteUrl + " and push. Stopping here."); process.exit(0); }
write("site/data/research.js", rj);
spawnSync(process.execPath, [rel("tools/build.mjs")], { stdio: "inherit" });
if (A["prepare-only"]) { log("  prepared for " + siteUrl + ": meta.siteUrl and meta.feed set, index.html rebuilt. Push it yourself."); process.exit(0); }

/* 4. Commit. */
if (!exists(".git")) sh("git init -b main");
if (!can("git config user.email")) { sh('git config user.email "gtm-engine@users.noreply.github.com"'); sh('git config user.name "gtm-engine"'); }
sh("git add -A");
if (!can("git diff --cached --quiet")) sh('git commit -m "GTM engine for ' + String(M.org || repo).replace(/"/g, "") + '"');
try { sh("git branch -M main"); } catch { /* already main */ }

/* 5. Create the repo if it is not there, then push. */
const there = await api("GET", "/repos/" + owner + "/" + repo);
if (there.status === 404 || (there.status >= 400 && !remote)) {
  if (!hasGh && !token) fail("The repo github.com/" + owner + "/" + repo + " does not exist and there is no way to create it from here. Create an empty repo with that name, add it as the git remote origin, and run publish again.");
  const me = await api("GET", "/user");
  const isMe = me.json && me.json.login && me.json.login.toLowerCase() === owner.toLowerCase();
  const made = await api("POST", isMe ? "/user/repos" : "/orgs/" + owner + "/repos", { name: repo, private: !!A.private, description: "GTM engine for " + (M.org || repo) + ": who to call, why, and where to meet them. Refreshed daily.", homepage: siteUrl, has_issues: false, has_wiki: false, has_projects: false });
  if (made.status >= 300) fail("GitHub refused to create the repo: " + (made.text || made.status));
  log("  created github.com/" + owner + "/" + repo);
}
const pushUrl = token && !hasGh ? "https://x-access-token:" + token + "@github.com/" + owner + "/" + repo + ".git" : "https://github.com/" + owner + "/" + repo + ".git";
if (!remote) sh("git remote add origin https://github.com/" + owner + "/" + repo + ".git");
if (hasGh) { try { sh("gh auth setup-git", { quiet: true }); } catch { /* older gh */ } }
const pushCmd = (token && !hasGh ? "git push " + pushUrl + " main" : "git push -u origin main") + (A.force ? " --force" : "");
try { sh(pushCmd, { quiet: true }); }
catch (e) {
  const msg = String(e.stderr || e.message).replace(token, "***");
  if (/rejected|non-fast-forward|fetch first/i.test(msg) && !A.force) fail("The repo already has other commits. If this engine should replace them, run publish again with --force.");
  fail("git push failed: " + msg.slice(0, 400));
}
log("  pushed main");

/* 6. Pages from GitHub Actions, then the first daily run (which also publishes). */
if (!A.private) {
  let p = await api("POST", "/repos/" + owner + "/" + repo + "/pages", { build_type: "workflow" });
  if (p.status === 409 || p.status === 422) p = await api("PUT", "/repos/" + owner + "/" + repo + "/pages", { build_type: "workflow" });
  if (p.status >= 300 && p.status !== 409) log("  could not switch on Pages automatically (" + (p.text || p.status) + "). Do it once: github.com/" + owner + "/" + repo + "/settings/pages, Source: GitHub Actions.");
  else log("  GitHub Pages set to deploy from Actions");
  await api("PATCH", "/repos/" + owner + "/" + repo, { homepage: siteUrl });
  await api("PUT", "/repos/" + owner + "/" + repo + "/topics", { names: ["gtm-engine", "go-to-market", "github-pages"] });
}
let ran = false;
for (let i = 0; i < 6 && !ran; i++) {
  const d = await api("POST", "/repos/" + owner + "/" + repo + "/actions/workflows/engine.yml/dispatches", { ref: "main" });
  ran = d.status < 300;
  if (!ran) await sleep(5000);
}
log(ran ? "  started the first engine run" : "  could not start the first run; it starts at the next schedule, or run it from the Actions tab");

/* 7. Wait for the site to answer. */
if (!A.private && !A["no-wait"]) {
  log("  waiting for " + siteUrl);
  let up = false;
  for (let i = 0; i < 40 && !up; i++) {
    await sleep(10000);
    try { const r = await fetch(siteUrl, { redirect: "follow" }); up = r.ok; } catch { /* not yet */ }
  }
  log(up ? "\nLive: " + siteUrl : "\nNot live yet. It usually takes two to five minutes; check github.com/" + owner + "/" + repo + "/actions");
} else log("\nSite will be at: " + siteUrl);
log("Repo: https://github.com/" + owner + "/" + repo);
