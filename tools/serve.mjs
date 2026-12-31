#!/usr/bin/env node
/* A small static server for previewing the site: node tools/serve.mjs [--port 8080] [--dir site] */
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { rel, args } from "./lib.mjs";

const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".mjs": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".json": "application/json; charset=utf-8", ".svg": "image/svg+xml", ".png": "image/png", ".jpg": "image/jpeg", ".ico": "image/x-icon", ".woff2": "font/woff2", ".pdf": "application/pdf" };

export function serve(dir = "site", port = 8080) {
  const root = rel(dir);
  const server = http.createServer((req, res) => {
    let p = decodeURIComponent((req.url || "/").split("?")[0]);
    if (p.endsWith("/")) p += "index.html";
    const file = path.join(root, path.normalize(p).replace(/^(\.\.[/\\])+/, ""));
    if (!file.startsWith(root) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); res.end("not found"); return; }
    res.writeHead(200, { "content-type": TYPES[path.extname(file)] || "application/octet-stream", "cache-control": "no-store" });
    fs.createReadStream(file).pipe(res);
  });
  return new Promise(resolve => server.listen(port, () => resolve(server)));
}

if (import.meta.url === "file://" + process.argv[1] || process.argv[1].endsWith("serve.mjs")) {
  const a = args();
  const port = +(a.port || 8080);
  serve(a.dir || "site", port).then(() => console.log("Serving " + (a.dir || "site") + " at http://localhost:" + port + "/"));
}
