# Update kogen dev brand assets

Slug: update-kogen-dev-brand-assets
Model: not applicable — the request is the whole contract
Acceptance:

## Feasibility

- none

## Source comparison

- addressed: the request below is the whole contract, quoted unchanged.

## Request

### update-kogen-dev-brand-assets

Depends-on: factory/32a6fde7-3f69-46b7-b300-66c4bc4b4fdd

### Problem

`kogen.dev` still serves the pre-refresh logos, marks, favicons, and social cards under `public/brand/brand-kogen-m1-*` and `public/brand/brand-studio-m1-*` (including the old `240x64` Kogen and `320x64` Studio lockups), even though the layout and image dimension updates (`Base.astro`, `index.astro`, `studio.astro`) already landed. The 12 updated monochrome One Family brand files from Studio must replace those 12 tracked files in one commit.

### Need

Keep the 12 provided brand files written to `public/brand/` for this queue item intact (do not edit or overwrite them) and land them in one commit after confirming the site builds and passes its checks:

- `public/brand/brand-kogen-m1-favicon.svg` (SHA-256 `4701c68e6ca3ecb12fd1b13e3654699acef6f9cc9c213a8ec52ae1eb9596a3d7`)
- `public/brand/brand-kogen-m1-lockup-dark.svg` (SHA-256 `50b5b462981b3b678f1a7f25a7dc383ae8bc2a5cb24f235a9371a3d5596abed6`)
- `public/brand/brand-kogen-m1-lockup-light.svg` (SHA-256 `60581f3c457a9662382c078a84f1bf2d2a63da7f8e3b62bcb8ffdc643040f4c9`)
- `public/brand/brand-kogen-m1-mark-dark.svg` (SHA-256 `c2a8e7091aab1ede5e8215c4a5d6d0bcf73a89b8c94d03afd3b9b5671b8c0089`)
- `public/brand/brand-kogen-m1-mark-light.svg` (SHA-256 `294d255c7c16abc75926529ed54f1ba4220b32014c42131a8326dca648e46fbd`)
- `public/brand/brand-kogen-m1-og.png` (SHA-256 `643781c0fea42412c3e8f318dd9ef2e2242622732cc3d272c0a7b521a366d5dd`)
- `public/brand/brand-studio-m1-favicon.svg` (SHA-256 `1884ae42bf11fa9b3f8fc6c4229596105786c6cea0b681d3c98859c7ad45ba5d`)
- `public/brand/brand-studio-m1-lockup-dark.svg` (SHA-256 `9ce50964204dea507003e5caebce235acf863887e7328d6fe3b1da28e87df004`)
- `public/brand/brand-studio-m1-lockup-light.svg` (SHA-256 `260742913c7047634b9092c77acef4bf699be5d2293d77c4982cabd2d5a39feb`)
- `public/brand/brand-studio-m1-mark-dark.svg` (SHA-256 `ea839cf68d9939ca9060e1e80b18d405805a8e65d92a33fe72b73cdc7b82cbf9`)
- `public/brand/brand-studio-m1-mark-light.svg` (SHA-256 `71175cfc87f931a3e2bec8a9fd5e776ee5166762ceb113ac66524d100d220c6c`)
- `public/brand/brand-studio-m1-og.png` (SHA-256 `c0b382f814977f6e987ff7f81a3a545df25b2f90d5a9949b0debc5ea09b38cc9`)

Unchanged: all page templates, routes, styles, content, social-card generator, and existing legacy files (`public/brand/kogen-kit-black.svg`, `public/brand/kogen-wordmark-black.svg`, `public/favicon.svg`, `public/og.png`) remain unchanged. Earlier Intents are history; `npm run build` and `sh spec/check.sh` stay green.

### Acceptance

Each fails on main and passes after, run from the repository root.

1. All 6 Kogen brand files match their expected SHA-256 sums: `python3 -I -c 'import hashlib; want={"public/brand/brand-kogen-m1-favicon.svg":"4701c68e6ca3ecb12fd1b13e3654699acef6f9cc9c213a8ec52ae1eb9596a3d7","public/brand/brand-kogen-m1-lockup-dark.svg":"50b5b462981b3b678f1a7f25a7dc383ae8bc2a5cb24f235a9371a3d5596abed6","public/brand/brand-kogen-m1-lockup-light.svg":"60581f3c457a9662382c078a84f1bf2d2a63da7f8e3b62bcb8ffdc643040f4c9","public/brand/brand-kogen-m1-mark-dark.svg":"c2a8e7091aab1ede5e8215c4a5d6d0bcf73a89b8c94d03afd3b9b5671b8c0089","public/brand/brand-kogen-m1-mark-light.svg":"294d255c7c16abc75926529ed54f1ba4220b32014c42131a8326dca648e46fbd","public/brand/brand-kogen-m1-og.png":"643781c0fea42412c3e8f318dd9ef2e2242622732cc3d272c0a7b521a366d5dd"}; assert all(hashlib.sha256(open(p,"rb").read()).hexdigest()==h for p,h in want.items())'`
2. All 6 Studio brand files match their expected SHA-256 sums: `python3 -I -c 'import hashlib; want={"public/brand/brand-studio-m1-favicon.svg":"1884ae42bf11fa9b3f8fc6c4229596105786c6cea0b681d3c98859c7ad45ba5d","public/brand/brand-studio-m1-lockup-dark.svg":"9ce50964204dea507003e5caebce235acf863887e7328d6fe3b1da28e87df004","public/brand/brand-studio-m1-lockup-light.svg":"260742913c7047634b9092c77acef4bf699be5d2293d77c4982cabd2d5a39feb","public/brand/brand-studio-m1-mark-dark.svg":"ea839cf68d9939ca9060e1e80b18d405805a8e65d92a33fe72b73cdc7b82cbf9","public/brand/brand-studio-m1-mark-light.svg":"71175cfc87f931a3e2bec8a9fd5e776ee5166762ceb113ac66524d100d220c6c","public/brand/brand-studio-m1-og.png":"c0b382f814977f6e987ff7f81a3a545df25b2f90d5a9949b0debc5ea09b38cc9"}; assert all(hashlib.sha256(open(p,"rb").read()).hexdigest()==h for p,h in want.items())'`
3. Neither pre-refresh lockup viewBox remains: `! grep -qE 'viewBox="0 0 (240|320) 64"' public/brand/brand-kogen-m1-lockup-light.svg public/brand/brand-studio-m1-lockup-light.svg`


Landed prerequisites:
factory/32a6fde7-3f69-46b7-b300-66c4bc4b4fdd dd04821c080a72617beac217b2e419b87657e3f2
