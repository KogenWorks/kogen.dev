# Build checks

In these checks an article is a `.md` or `.mdx` file of `notes` or `announcements`, and every rule holds in both collections.

## CHCK-1 All checks run
`npm run build` first runs the nine checks, which all run and report before it stops, then builds the site, then writes the Markdown files.

## CHCK-2 Article fields
The build stops on an article whose `title`, `summary` or `author` is missing or blank, whose `status` is neither draft nor published, that is published without `publishedAt`, whose `publishedAt` or `updatedAt` cannot be read as a date, or whose `updatedAt` is before `publishedAt`.

## CHCK-3 YAML traps
The build stops on an unquoted `title`, `summary` or `author` that contains `: `, is `true`, `false`, `null` or `~`, is a decimal, hex or octal number, `.inf` or `.nan`, or starts with `[` or `{`, and on an unquoted top-level front matter key written twice.

## CHCK-4 File names
The build stops on an article in a subfolder and on a `.md` and an `.mdx` article with the same name in one collection.

## CHCK-5 Long titles
The build stops on a title that needs a fourth line when its words are wrapped at 21 characters, written on the title line, plain or quoted, or as a `>`, `>-`, `|` or `|-` block.

## CHCK-6 Internal links
The build stops on an inline Markdown link to `/notes/<date>/<name>/` or `/announcements/<date>/<name>/` when that collection has no article with that name and publication date, also with no last slash, a query, a fragment, angle brackets or a quoted link title.

## CHCK-7 Images
The build stops on a `![alt](path)` Markdown image or a quoted `<img src>` with a site path ending in png, gif, svg, jpg, jpeg or webp, in any letter case, when `public/` has no such file.

## CHCK-8 MDX imports
The build stops on an `.mdx` import at the start of a line whose relative path is not a file, whether it imports nothing, a default, names (also over several lines), a namespace or a default with names; imports inside code fences and comments are ignored.

## CHCK-9 Tweet tags
The build stops on a `.mdx` article with a `<Tweet>` that has no `import Tweet from 'astro-tweet'`, no `id`, or an `id` that is not a quoted string of digits.

## CHCK-10 Redirect list
The build stops on a redirect list that is not a JSON object, or on an entry whose address or target is not `/notes|announcements/YYYY-MM-DD/<name>/`, that points to itself or to the other collection, whose old address is a published article, whose target has no article with that date, or whose target is itself redirected.

## CHCK-11 Provider data
The build stops when provider names differ from `src/data/cli-provider-names.txt` or repeat in either file; when `account`, `kind`, or the instructions label or link is blank; when the link is neither `https://` nor a path from the root; when a role is missing, has another state or no evidence address in the Kogen Studio documents; or when a role verified state lacks model, effort or record, or a connection tested state lacks model, effort or a real `YYYY-MM-DD` date.

## CHCK-12 Site identity
The build stops when `agent-site.json` is not a JSON object, its `origin` is not an `https` address without a last slash, or `name`, `description` or `whenToUse` is blank.
