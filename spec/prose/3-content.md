# Notes and announcements

## CONT-1 Archives
`/notes/` and `/announcements/` each list every published entry of their collection, newest first and by file name when dates are equal, with its UTC date, title and summary; every link in an item goes to that entry.

## CONT-2 Entry pages
A published note or announcement is at `/notes/` or `/announcements/`, then its UTC publication date as `YYYY-MM-DD`, then its file name. The page shows the title, the author, the UTC publication date, the UTC update date only when `updatedAt` is set, the body, and a link back to its archive.

## CONT-3 Neighboring notes
In the production build each published note page links the next newer and the next older published note by title, and nothing where there is none.

## CONT-4 Note structured data
Each published note page has a `BlogPosting` block with the note's title, summary, address, social card, publication time, update time (the publication time without `updatedAt`), author name, and the publisher from `agent-site.json`.

## CONT-5 Drafts stay private
In the production build no file holds the file name, title or summary of a draft note or announcement, dated or not.

## CONT-6 Draft preview
With `KOGEN_INCLUDE_DRAFTS=true` each draft has a page under `drafts/` (or its date, when it has one) and a social card, its archive item and page call it a draft, and it stays off the homepage, the RSS feed and the sitemap.

## CONT-7 RSS
`/rss.xml` is well-formed XML that lists every published note and announcement, newest first, each with its title, summary, publication time, and its address as link and guid.

## CONT-8 Sitemap
`/sitemap.xml` lists, once each and nothing else, the pages of PAGE-1; a published entry carries the date of `updatedAt`, or else of `publishedAt`, as `lastmod`.

## CONT-9 Embedded posts
Every `<Tweet id>` in a note or announcement has its post saved in `src/data/tweets.json`, and a saved post is shown on the page from that file without a network request.
