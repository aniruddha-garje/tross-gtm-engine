# GTM Engine, prepared for Tross

An independent work sample for Tross's founders. Not affiliated with or endorsed by Tross. Built from public sources.

The site shows the reasoning behind a go-to-market plan: where the product pays for itself, who buys, why each account is on the list, which signals say "call now", and which events are worth the money. A daily GitHub Action refreshes the signals.

## How it runs

```
GitHub Actions, daily at 04:17 UTC
  pipeline/run.mjs        reads every public source in pipeline/config.mjs, each isolated so one failure cannot stop the rest
  site/data/live.json     the day's output, committed to this repo
  GitHub Pages            republishes site/
```

No secrets are needed. Two optional repo secrets add to a run: `BLS_API_KEY` raises the US wage API's limit, and `APIFY_TOKEN` switches on the weekly Google searches over LinkedIn and job boards. Without it those sources report "skipped" and the rest runs as usual.

## Layout

- `site/data/research.js` (and any other `site/data/*.js`): the facts, each with a source
- `site/data/reasoning.js`: the framing on top of the facts: page copy, reasons, openers
- `site/data/theme.json`: brand colour and type; `node tools/build.mjs` turns it into theme.css and index.html
- `pipeline/config.mjs`: what the daily run reads and how it classifies headlines
- `ENGINE.md`: the data contract

## Commands

```
node tools/validate.mjs      check the data
node tools/build.mjs         rebuild theme.css and index.html
node tools/qa.mjs            render every page at desktop and phone width (needs Playwright)
node tools/serve.mjs         preview at http://localhost:8080
node pipeline/run.mjs        run the daily engine locally
```
