# Revalidate brand cache headers

Slug: revalidate-brand-cache-headers
Model: not applicable — the request is the whole contract
Acceptance:

## Feasibility

- none

## Source comparison

- addressed: the request below is the whole contract, quoted unchanged.

## Request

### revalidate-brand-cache-headers

### Problem

`public/_headers` sets Cache-Control: public, max-age=31536000, immutable on `/brand/*`, even though files under public/brand/ use unversioned filenames updated in place. When the 12 brand-*-m1-* files under public/brand/ were refreshed in commit 6f3b49c8, the live site served the previous year-cached files until the edge cache was manually purged.

### Need

Change the `/brand/*` rule in `public/_headers` so its cache header is `Cache-Control: public, max-age=14400, must-revalidate` (matching /og.png) instead of immutable.

Unchanged: every other rule in `public/_headers` (including /*, /fonts/*, and /og.png), all templates, brand files, and the header rules appended by scripts/build-agent-content.py remain unchanged. Earlier Intents are history; npm run build and sh spec/check.sh stay green.

### Acceptance

Each fails on main and passes after, run from the repository root.

1. `/brand/*` in `public/_headers` uses `Cache-Control: public, max-age=14400, must-revalidate` without immutable: `python3 -I -c 'text = open("public/_headers").read(); block = text.split("/brand/*", 1)[1].split("\n\n", 1)[0]; assert "Cache-Control: public, max-age=14400, must-revalidate" in block and "immutable" not in block'`
