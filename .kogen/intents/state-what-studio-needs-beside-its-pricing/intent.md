# State what studio needs beside its pricing

Slug: state-what-studio-needs-beside-its-pricing
Model: not applicable — the request is the whole contract
Acceptance:

## Feasibility

- none

## Source comparison

- addressed: the request below is the whole contract, quoted unchanged.

## Request

### state-what-studio-needs-beside-its-pricing

### Problem
`/studio/` sells a license with no refunds once the key is issued, but does not tell a buyer what Kogen Studio needs to run.

### Need
The pricing section of `/studio/` carries one line, in the page's existing style:

"Requirements: macOS 15 or later on Apple silicon, or Linux x86_64 with glibc 2.39 or later; PostgreSQL 18; used from a coding agent over MCP or from the command line."

- `src/pages/studio.astro`: only this line is added. Buy buttons, prices and every other sentence stay.
- The living spec follows as a new promise STUD-9 in `spec/prose/2-studio.md` and `spec/features/2-studio.feature`, with a step in `spec/steps` if the existing sentence step does not cover it.
- The `/studio/` Markdown page is generated from the built HTML and needs no edit. Sitemap, llms files, provider data, `/terms/` and everything under `src/content/` do not change.

### Acceptance
Run from the repository root after `npm ci`. It fails today.

```sh
npm run build >/dev/null && node -e '
const html = require("fs").readFileSync("dist/studio/index.html", "utf8");
const pricing = html.slice(html.indexOf("id=\"pricing\""), html.indexOf("id=\"licensing\""));
const text = pricing.replace(/<\/?(code|strong|span)\b[^>]*>/g, "").replace(/<[^>]*>/g, " ").replace(/\s+/g, " ");
const want = "Requirements: macOS 15 or later on Apple silicon, or Linux x86_64 with glibc 2.39 or later; PostgreSQL 18; used from a coding agent over MCP or from the command line.";
if (!text.includes(want)) { console.error("requirements line missing from pricing"); process.exit(1); }
' && grep -q '^## STUD-9 ' spec/prose/2-studio.md
```

The repository's checks pass: `npm run build` and `sh spec/check.sh`.
