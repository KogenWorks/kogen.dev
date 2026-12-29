# Include studio in llms and fix dl md

Slug: include-studio-in-llms-and-fix-dl-md
Model: not applicable — the request is the whole contract
Acceptance:

## Feasibility

- none

## Source comparison

- addressed: the request below is the whole contract, quoted unchanged.

## Request

### include-studio-in-llms-and-fix-dl-md

### Problem
scripts/build-agent-content.py has two defects affecting the generated machine-readable site files:
1. /llms.txt omits the Kogen Studio page (/studio/), so agents discovering pages via llms.txt never see Studio.
2. The HTML-to-Markdown renderer has no handler for dl, dt, and dd definition-list elements, so terms and definitions in studio.md are glued together with no separator or space.

### Need
1. In scripts/build-agent-content.py, add `- [Studio](https://kogen.dev/studio/)` (with a concise factual description) to the generated `/llms.txt`.
2. In scripts/build-agent-content.py, handle dl, dt, and dd elements in the HTML-to-Markdown renderer so each term and its definition are rendered cleanly on their own line or bullet separated by a colon and space (never concatenated directly).
3. Update spec/features/4-agents.feature and spec/prose/4-agents.md to include `/studio/` in the llms.txt specification.

Unchanged: existing pages in llms.txt, pricing tables, STUD-6 availability script, and public/brand/ files.

### Acceptance
1. After building the site, dist/llms.txt contains `- [Studio](https://kogen.dev/studio/)`.
2. After building the site, dist/studio.md renders every definition-list term and value separated cleanly (such as `Issuer` separated from `Optimum Tech, LLC` and `Verification` separated from `Offline Ed25519 license key`), with no glued term-value words.
