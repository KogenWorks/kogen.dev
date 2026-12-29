# Show commercial license on terms footer

Slug: show-commercial-license-on-terms-footer
Model: not applicable — the request is the whole contract
Acceptance:

## Feasibility

- none

## Source comparison

- addressed: the request below is the whole contract, quoted unchanged.

## Request

### show-commercial-license-on-terms-footer

### Problem
The commercial Studio terms page at /terms/ inherits Information.astro, which omits the footer license property on Base.astro, so the footer prints an Apache 2.0 license notice at the bottom of the commercial software license terms.

### Need
1. In src/layouts/Information.astro, accept an optional footerLicense prop and forward it to Base.astro.
2. In src/pages/terms.astro, pass footerLicense set to commercial so /terms/ renders `Commercial license` in its footer.
3. Update spec/features/1-pages.feature, spec/steps/1-pages.mjs, and spec/prose/1-pages.md to cover `/terms/` showing `Commercial license` in the footer. Keep the favicon check in spec/steps/1-pages.mjs scoped to `/studio/` only (do not widen the shared route constant used by PAGE-1) so `/terms/` keeps the Kogen favicon while PAGE-3 checks both `/studio/` and `/terms/` for `Commercial license`.

Unchanged: /studio/, /privacy/, /about/, /contact/, non-commercial open-source footer on dist/index.html and dist/privacy/index.html, favicon assets, public/brand/ files, and checkout links.

### Acceptance
1. After building the site, dist/terms/index.html contains `Commercial license` in the footer and does not contain the Apache 2.0 footer notice, while retaining the Kogen favicon.
