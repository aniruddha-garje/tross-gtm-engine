/* Shared helpers for the build, validate, QA and publish tools. Node 20+, no dependencies. */
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { fileURLToPath } from "node:url";

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
export const rel = p => path.join(ROOT, p);
export const exists = p => fs.existsSync(rel(p));
export const read = p => fs.readFileSync(rel(p), "utf8");
export function write(p, s) { fs.mkdirSync(path.dirname(rel(p)), { recursive: true }); fs.writeFileSync(rel(p), s); }
export function readJson(p, d) { try { return JSON.parse(read(p)); } catch { return d; } }
export const writeJson = (p, v) => write(p, JSON.stringify(v, null, 2) + "\n");

/* The data files, in the order the page loads them: research.js, then any other part (accounts.js, events.js...),
   then reasoning.js. Each part adds keys to window.GTM or window.REASON, so research can be written in pieces. */
export function dataFiles(dir = "site") {
  const d = rel(path.join(dir, "data"));
  if (!fs.existsSync(d)) return [];
  const rank = f => (f === "research.js" ? 0 : /^reasoning/.test(f) ? 2 : 1);
  return fs.readdirSync(d).filter(f => f.endsWith(".js")).sort((a, b) => rank(a) - rank(b) || a.localeCompare(b));
}
/* Load the data the way the browser does. Functions inside it (ROI maths, copy builders) survive. */
export function loadSite(dir = "site") {
  const ctx = { window: {}, console };
  vm.createContext(ctx);
  const files = dataFiles(dir);
  if (!files.includes("research.js")) throw new Error("missing " + dir + "/data/research.js");
  for (const f of files) vm.runInContext(read(path.join(dir, "data", f)), ctx, { filename: f });
  return { G: ctx.window.GTM, R: ctx.window.REASON || {}, files };
}

/* ---------- colour ---------- */
export const hex2rgb = h => { const x = h.replace("#", ""); const v = x.length === 3 ? x.split("").map(c => c + c).join("") : x; return [0, 2, 4].map(i => parseInt(v.slice(i, i + 2), 16)); };
export const rgb2hex = c => "#" + c.map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, "0")).join("");
export const mix = (a, b, t) => { const x = hex2rgb(a), y = hex2rgb(b); return rgb2hex(x.map((v, i) => v + (y[i] - v) * t)); };
const lin = v => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
export const lum = h => { const [r, g, b] = hex2rgb(h).map(lin); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
export const contrast = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
/* Walk a colour toward white or black until it clears a contrast target against a surface. */
export function clear(color, surface, target, toward) {
  let c = color, i = 0;
  while (contrast(c, surface) < target && i < 40) { c = mix(c, toward, 0.06); i++; }
  return c;
}

export const slugify = s => String(s || "").toLowerCase().normalize("NFKD").replace(/[̀-ͯ]/g, "").replace(/&/g, " and ").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 40) || "engine";
export const esc = s => String(s === undefined || s === null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

export function args(argv = process.argv.slice(2)) {
  const out = { _: [] };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a.startsWith("--")) {
      const [k, v] = a.slice(2).split("=");
      if (v !== undefined) out[k] = v;
      else if (argv[i + 1] && !argv[i + 1].startsWith("--")) out[k] = argv[++i];
      else out[k] = true;
    } else out._.push(a);
  }
  return out;
}
export const log = (...a) => console.log(...a);
export const fail = (msg, code = 1) => { console.error("\n" + msg); process.exit(code); };

/* ---------- write data back as readable JavaScript (functions survive) ---------- */
const IDENT = /^[A-Za-z_$][\w$]*$/;
const isPrim = v => v === null || ["string", "number", "boolean", "undefined"].includes(typeof v);
const keyOf = k => (IDENT.test(k) ? k : JSON.stringify(k));
function fnSrc(fn, pad) {
  let s = fn.toString();
  if (/^[A-Za-z_$][\w$]*\s*\(/.test(s) && !/^function\b/.test(s) && !/^(async\s+)?\(/.test(s)) s = "function " + s; /* method shorthand */
  const lines = s.split("\n");
  if (lines.length === 1) return s;
  const last = lines[lines.length - 1];
  const base = /^\s*[}\]]/.test(last) ? last.match(/^\s*/)[0].length : Math.max(0, Math.min(...lines.slice(1).filter(l => l.trim()).map(l => l.match(/^\s*/)[0].length)) - 2);
  return lines.map((l, i) => (i === 0 ? l : pad + l.slice(Math.min(base, l.match(/^\s*/)[0].length)))).join("\n");
}
export function toJS(v, pad = "", width = 110) {
  if (typeof v === "function") return fnSrc(v, pad);
  if (v === undefined) return "undefined";
  if (typeof v === "number") return Number.isFinite(v) ? String(v) : v > 0 ? "Infinity" : v < 0 ? "-Infinity" : "NaN";
  if (isPrim(v)) return JSON.stringify(v);
  const inner = pad + "  ";
  if (Array.isArray(v)) {
    if (!v.length) return "[]";
    const one = "[" + v.map(x => toJS(x, inner, width)).join(", ") + "]";
    if (!one.includes("\n") && one.length + pad.length <= width) return one;
    if (v.every(isPrim)) { /* pack short values several to a line */
      const lines = []; let cur = "";
      v.map(x => toJS(x)).forEach(t => { if (cur && (inner + cur + t).length + 2 > width) { lines.push(cur.trimEnd()); cur = ""; } cur += t + ", "; });
      if (cur) lines.push(cur.replace(/, $/, ""));
      return "[\n" + lines.map(l => inner + l).join("\n") + "\n" + pad + "]";
    }
    return "[\n" + v.map(x => inner + toJS(x, inner, width)).join(",\n") + "\n" + pad + "]";
  }
  const ks = Object.keys(v).filter(k => v[k] !== undefined);
  if (!ks.length) return "{}";
  const one = "{ " + ks.map(k => keyOf(k) + ": " + toJS(v[k], inner, width)).join(", ") + " }";
  if (!one.includes("\n") && one.length + pad.length <= width) return one;
  return "{\n" + ks.map(k => inner + keyOf(k) + ": " + toJS(v[k], inner, width)).join(",\n") + "\n" + pad + "}";
}
/* A top-level object written one key at a time, each with an optional comment above it. */
export function moduleJS(globalName, obj, header, notes = {}) {
  const body = Object.keys(obj).filter(k => obj[k] !== undefined).map(k => (notes[k] ? "  /* " + notes[k] + " */\n" : "") + "  " + keyOf(k) + ": " + toJS(obj[k], "  ")).join(",\n\n");
  return (header ? "/* " + header.trim().split("\n").join("\n   ") + " */\n" : "") + "window." + globalName + " = Object.assign(window." + globalName + " || {}, {\n" + body + "\n});\n";
}
