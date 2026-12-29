# Pages

## PAGE-1 Published pages and their head
The production build publishes exactly `/`, `/get-started/`, `/learn/`, `/origins/`, `/providers/`, `/notes/`, `/announcements/`, `/studio/`, `/about/`, `/contact/`, `/privacy/`, `/terms/` and one page per published note and announcement. Each has a title and a description, both repeated in its `og:` and `twitter:` tags; a canonical link and `og:url` equal to `https://kogen.dev` plus its path; robots `index, follow`; the M1 favicon, except that `/studio/` uses the Studio favicon; a link to the RSS feed; and a link to its Markdown file (`/index.md` for home, otherwise the path without the last slash plus `.md`).

## PAGE-2 Social cards
On each of those pages `og:image` and `twitter:image` name the same 1200 by 630 PNG inside the build, with that width and height, a non-empty alt text on both, and a `summary_large_image` card. A note or announcement uses its own card under `/notes/social/` or `/announcements/social/`, `/studio/` uses the Studio card, every other page uses the Kogen card. `og:type` is `article` on note pages and `website` elsewhere.

## PAGE-3 Header and footer
Each of those pages links home from the header logo, lists Get started, Learn, How it works, Notes, Announcements, Origins and Studio in the header in that order, and has in the footer a mail link to almir@optimum.ba, then Bench, About, Contact, Privacy, Terms and Studio, then the Apache 2.0 license link. `/studio/` and `/terms/` say "Commercial license" instead and have no Apache 2.0 link.

## PAGE-4 Copy button
Every code block inside article text and the start prompt on the homepage get a button that copies exactly that block's code.

## PAGE-5 Build stamp
Each of those pages has a `kogen-build` meta tag holding `CF_PAGES_COMMIT_SHA`, or `local` when that variable is unset or empty.

## PAGE-6 Analytics
`/about/`, `/contact/`, `/privacy/`, `/terms/` and `404.html` load no analytics. Every other page loads Plausible on the hosts `kogen.dev` and `www.kogen.dev` and on no other host.

## PAGE-7 Not found page
The build has a `404.html` with robots `noindex, nofollow` and a link to `/`.

## PAGE-8 Latest notes
The homepage lists the five newest published notes, newest first, each with its UTC date and its title linked to the note.

## PAGE-9 Provider table
`/providers/` has one row per entry of `src/data/providers.json`, in file order: route name (for example "Claude through Claude Code"), account, the state of the Shape, Build and Review roles, kind, and the instructions link with its label. A role verified state adds its model and effort and links its `record` path under `https://github.com/KogenWorks/kogen/blob/main/`, a connection tested state adds its model, effort and date, and configurable and connection tested roles show no evidence link.

## PAGE-10 Contact address
`/contact/` and `/privacy/` link `mailto:almir@optimum.ba` in their main content.

## PAGE-11 Course link
`/learn/` links to `https://vibecodingforadults.com/` in its main content.
