# Kogen dev studio layout and footer polish

Slug: kogen-dev-studio-layout-and-footer-polish
Model: not applicable — the request is the whole contract
Acceptance:

## Feasibility

- none

## Source comparison

- addressed: the request below is the whole contract, quoted unchanged.

## Request

### kogen-dev-studio-layout-and-footer-polish

Repository: kogen-dev

### Problem
On `KogenWorks/kogen.dev` `main` (`4063e0d`), `src/pages/studio.astro` renders a duplicate 16px Studio icon inside `.studio-eyebrow` directly above `.studio-lockup`; `/studio/` inherits the Kogen CLI favicon (`/brand/brand-kogen-m1-favicon.svg`) and `Licensed under Apache 2.0` footer (`src/layouts/Base.astro`, asserted globally by `spec/features/1-pages.feature` `PAGE-3`) directly below paid commercial terms; the header and Studio lockups use fixed dimensions (`150x40` and `320x64`) instead of matching the `942:267` and `942:269` aspect ratios (`99x28` and `210x60`); and `.studio-price`, headings, and `.button`/`.studio-cta` lack `text-wrap: balance`, `tabular-nums`, and `:active` press feedback.

Note: Updated monochrome One Family SVG/PNG brand files (`studio_brand` `kogen@rev111`) will land in `public/brand/` via a separate binary asset commit; this item updates templates, CSS, and living specs only. Approved visual references in Studio `studio_asset`: `kogen/brand-kogen-approved-home-preview` and `kogen/brand-kogen-approved-studio-preview`.

### Need
1. Update `src/layouts/Base.astro`:
   - Add optional props `faviconPath?: string` (default `'/brand/brand-kogen-m1-favicon.svg'`) and `footerLicense?: 'apache' | 'commercial'` (default `'apache'`).
   - Render `<link rel="icon" href={faviconPath}/>` instead of the hardcoded favicon href.
   - When `footerLicense === 'commercial'`, render `<p>Commercial license</p>` instead of `<a href="https://www.apache.org/licenses/LICENSE-2.0">Licensed under Apache 2.0</a>`.
   - Update header `<img src="/brand/brand-kogen-m1-lockup-light.svg">` dimensions to `width="99" height="28"` (and `.brand img` CSS so height is `28px`, width `auto`).
2. Update `src/pages/studio.astro`:
   - Pass `faviconPath="/brand/brand-studio-m1-favicon.svg"` and `footerLicense="commercial"` to `<Base>`.
   - Remove `<img src="/brand/brand-studio-m1-mark-light.svg" width="16" height="16" alt="" />` inside `.studio-eyebrow`, leaving text-only `Commercial workspace for Kogen`.
   - Update `.studio-lockup` dimensions to `width="210" height="60"`.
   - Keep all pricing tiers (`$99/yr`, `$199/yr`, `$499/yr`, `$1,500`), checkout env vars, seat/refund lines, and license delivery copy unchanged.
3. Update `src/styles/global.css` and `src/pages/studio.astro` styles:
   - Add `text-wrap: balance;` on `h1, h2, h3` and `text-wrap: pretty;` on body prose.
   - Add `font-variant-numeric: tabular-nums;` on `.studio-price`.
   - Add `transition: transform 160ms cubic-bezier(0.23, 1, 0.32, 1);` and `:active { transform: scale(0.97); }` on `.button` and `.studio-cta`, with transform transition/scale disabled inside `@media (prefers-reduced-motion: reduce)`.
4. Update `spec/features/1-pages.feature` (`PAGE-3`), `spec/prose/`, and `spec/steps/` so `/studio/` asserts `Commercial license` without the Apache 2.0 link while every other published page keeps the Apache 2.0 link.
5. Leave `src/data/providers.json` and `src/pages/origins.astro` untouched.

### Acceptance
1. `npm run build && sh spec/check.sh` passes cleanly.
2. In `dist/studio/index.html`: `<link rel="icon" href="/brand/brand-studio-m1-favicon.svg">` is present; `.studio-eyebrow` contains no `<img>`; `.studio-lockup` has `width="210" height="60"`; footer contains `Commercial license` and does not contain `Licensed under Apache 2.0`.
3. In `dist/index.html`: header lockup has `width="99" height="28"` and footer still contains `Licensed under Apache 2.0`.
4. Built CSS in `dist/studio/index.html` and `dist/index.html` contains `text-wrap: balance`, `tabular-nums`, and `scale(0.97)` inside a reduced-motion-safe rule.
