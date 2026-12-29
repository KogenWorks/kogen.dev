# kogen.dev

The Kogen website: landing page, Origins, Notes, and announcements.
Built with Astro and intended for Cloudflare Pages.

## Development

Use Node.js 22.12 or newer and npm 11.19 or newer. `.node-version` selects
the tested Node version.

```sh
npm ci
npm run dev
```

## Build

```sh
npm run build
npm run preview
```

The static site is generated in `dist/`. Cloudflare Pages uses `npm run build`
as its build command and `dist` as its output directory.

For changes under `functions/`, also compile the Pages Functions with the
Wrangler version reported by the latest Cloudflare deployment log. On 16 November
2026 the builder used 3.114.17. Run this check from a working copy under
`~/work.noindex/` and retain its output outside the source tree:

```sh
npm exec --yes --cache "$HOME/work.noindex/npm-cache" --package=wrangler@3.114.17 -- \
  wrangler pages functions build functions --outfile ../kogen-pages-worker.js
```

The Astro build and a newer local Wrangler both passed a JSON import with
`with {type: 'json'}` that this production builder rejected. Keep JSON imports
compatible with the deployed bundler and repeat this check after Functions edits.

## Brand assets

The reusable Kogen brand bundle owns the social-preview master. This repository
keeps synchronized deployment copies:

- `public/brand/kogen-social-preview.svg` — editable website copy.
- `public/og.png` — 1280×640 deployed Open Graph/Twitter image.

When the preview changes, update the canonical SVG and PNG in the Kogen brand
bundle first, copy both files here, confirm the canonical and website copies have
identical SHA-256 hashes, and run the normal build. Do not treat this repository
as a second master. GitHub repository-preview uploads are separate from deploying
these website files.

## Announcements

Write posts in `src/content/announcements/`. Each post needs `title`, `summary`,
`author`, and `status` (`draft` or `published`). Published posts also need
`publishedAt`. Optional `updatedAt` cannot precede the publication date.

Published URLs use `/announcements/YYYY-MM-DD/slug/`, with dates in UTC.
Drafts appear during development and in `npm run build:preview`; the normal
build excludes them. Run the normal build again before deploying after a draft
preview.

## Notes

Write practical findings from building Kogen in `src/content/notes/`. Notes use
the same draft and publication fields as announcements, but published URLs use
`/notes/YYYY-MM-DD/slug/`. Add supporting media under `public/notes/` and use
root-relative paths from the Markdown source.

Each note also needs `topics`: one to three from the list in
`src/content.config.ts`, with the note's main subject first. The build picks up
to three related notes from them. Two notes that link to each other in their
text get 2 points. Each shared topic gets 1 point, plus 1 for each of the two
notes that has it as its main subject. On a tie the newer note comes first.

### Tweet embeds

Use MDX (`.mdx`) for Notes containing tweet components:

```mdx
import Tweet from 'astro-tweet';

<Tweet id="2114594000896176329" />
```

`astro-tweet` is aliased to `src/components/Tweet.astro`, which reads cached
tweet payloads from `src/data/tweets.json` first and falls back to `vxtwitter`.
After adding or updating embeds, run `node scripts/sync-tweets.mjs` (or
`--refresh`) and commit `src/data/tweets.json`; do not copy profile images into
`public/`.

A Note's web page going live is not "published" on its own: the Kogen website
workflow's default is that publishing a Note includes its established social
distribution unless Almir explicitly excludes it. The Kogen project workspace's
website workflow owns the complete procedure; check it before reporting a Note
as published. Once a social textarea is filled, wait several seconds before
submitting and require a fresh visual check that the intended preview or attached
card is present. A success toast, permalink or direct asset HTTP 200 does not
replace verification of the saved live presentation.
For multi-paragraph LinkedIn copy, use real paste or keyboard input in the
rich-text editor rather than a programmatic value setter, and visibly confirm
the separate paragraph blocks before saving and again on the live post.


## Project

[Source](https://github.com/KogenWorks/kogen) · [Website](https://kogen.dev) ·
[Contact](mailto:almir@optimum.ba)

Copyright 2026 Optimum Tech, LLC. Licensed under [Apache 2.0](LICENSE).
Third-party font licenses are included in `public/fonts/`.

## Agent-readable pages

The normal build derives Markdown page twins, `agent-content/`, and `llms.txt`
from the public Astro pages. Cloudflare Pages middleware negotiates Markdown
for HTML routes; `agent-site.json` owns the site description and discovery
guidance, while the About, Contact, and Privacy pages own their visible facts.
The build also uses Python 3.
