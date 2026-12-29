# Agents, redirects and Markdown

## AGNT-1 Markdown files
Every page of PAGE-1 has a Markdown file at the address its head links and a copy under `/agent-content/`, plus `/providers/index.md`. The Markdown starts with a heading, holds the page's main heading and every visible text link and every unlinked image with alt text of its main content outside code blocks, with absolute addresses, and ends with the line `Canonical page: ` and `https://kogen.dev` plus the page's path without its last slash (`https://kogen.dev/` for home).

## AGNT-2 Code in Markdown
Every code block of a page's main content is fenced in its Markdown with its text lines and their indentation unchanged.

## AGNT-3 Agent guide
`/llms.txt` links the homepage Markdown, `/about/`, `/contact/`, `/privacy/`, `/providers/`, `/studio/` and the sitemap.

## AGNT-4 Static headers
`_headers` serves `/*.md` as Markdown, marks `/agent-content/*` `noindex`, and gives `/*.md`, `/index.md` and `/providers/index.md` a canonical link to their pages.

## AGNT-5 Moved articles
For every entry of `lib/article-redirects.json`, a request for the old address, with or without its last slash and with any method, gets a 301 to the new one keeping the query; other addresses are not redirected.

## AGNT-6 Moved files
The build's `_redirects` sends the old address with and without the slash, its `.md` file, its `/agent-content/` file and its social card to the new ones with a 301.

## AGNT-7 Function routes
`_routes.json` sends every page address and every old article address through the Pages Function.

## AGNT-8 Choosing Markdown
For an HTML page, `Accept` gets Markdown when the quality of `text/markdown` is above zero and higher than that of `text/html`, or equal to it with `text/markdown` named. A type takes its quality from its exact entry, else `text/*`, else `*/*`; the highest of repeated entries counts; `q` may follow other parameters; letter case and entry order do not matter; a `q` that is not a number from 0 to 1 counts as 0; without the header the answer is HTML.

## AGNT-9 HTML answers
An HTML answer to `GET` or `HEAD` adds `Accept` to `Vary`, keeping what is there, and sets `Cache-Control: private, no-cache`; with status 200 its `Link` header names the Markdown file, `/llms.txt` and `/sitemap.xml` on the requested host.

## AGNT-10 Markdown answers
A Markdown answer to `GET` or `HEAD` for a status 200 page is status 200 `text/markdown; charset=utf-8` with the file from `/agent-content/` (no body for `HEAD`), ignoring the query; it carries the headers of AGNT-9 and no `ETag`, `Last-Modified`, `Content-Length` or `Content-Encoding`, and the page is asked for without `If-None-Match`, `If-Modified-Since`, `Range` and `If-Range`.

## AGNT-11 Missing pages
A Markdown answer for a 404 page is a 404 in Markdown that links home, the sitemap and `/llms.txt`.

## AGNT-12 Missing Markdown
When the Markdown file is not answered with status 200 and a `text/markdown` type, the answer is a Markdown 503, never a 200.

## AGNT-13 Failed answers
The 404 of AGNT-11 and the 503 of AGNT-12 are `text/markdown; charset=utf-8`, carry the `Vary` and `Cache-Control` of AGNT-9 and no `ETag`, `Last-Modified`, `Content-Length` or `Content-Encoding`, and have no body for `HEAD`.

## AGNT-14 Everything else
Answers that are not HTML, and answers to methods other than `GET` and `HEAD`, pass through unchanged.

## AGNT-15 Crawler rules
The build's `robots.txt` has a group with `Allow: /` and no `Disallow` for each of `*`, `OAI-SearchBot`, `GPTBot`, `Google-Extended` and `ClaudeBot`, and the line `Sitemap: https://kogen.dev/sitemap.xml`.

## AGNT-16 Security headers
The build's `_headers` gives `/*` the header `Strict-Transport-Security: max-age=31536000; includeSubDomains` and a `Content-Security-Policy` with `frame-ancestors 'none'`.

## AGNT-17 HTML requests keep their conditions
A request that does not get Markdown is passed on to the page with its `If-None-Match`, `If-Modified-Since`, `Range` and `If-Range` headers unchanged.

## AGNT-18 Security contact
`/.well-known/security.txt` (RFC 9116) holds exactly the lines `Contact: mailto:almir@optimum.ba`, `Expires: 2027-12-31T23:59:59Z` and `Preferred-Languages: en`.
