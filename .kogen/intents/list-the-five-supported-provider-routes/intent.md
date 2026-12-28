# List the five supported provider routes

Slug: list-the-five-supported-provider-routes
Model: not applicable — the request is the whole contract
Acceptance:

## Feasibility

- none

## Source comparison

- addressed: the request below is the whole contract, quoted unchanged.

## Request

### list-the-five-supported-provider-routes

### Problem
The owner: Kogen supports only ChatGPT, Claude and Gemini, through Kogen Loop, Claude Code and Antigravity. A Claude API key goes through Kogen Loop, a Claude subscription only through Claude Code, and Antigravity runs both Gemini and Claude. `/providers/` and `/get-started/` still offer SuperGrok, OpenCode Go and OpenAI-compatible (with QwenCloud) and do not mention Antigravity. The owner calls those mistakes to fix on the website.

### Need
`/providers/` has exactly five rows, in this order, each with the route as the text of its provider cell:

1. "ChatGPT through Kogen Loop": the current chatgpt entry, unchanged account, kind, states, models, efforts and record.
2. "Claude through Kogen Loop": the current anthropic entry (Anthropic API key), unchanged in the same way.
3. "Claude through Claude Code": the current claude-code account (Claude subscription); Shape, Build and Review each connection tested (claude-sonnet-5-6, high, 2026-12-28).
4. "Gemini through Antigravity": account "Antigravity sign-in (agy)", built in; Shape connection tested (gemini-4-neon, medium, 2026-12-28); Build connection tested (gemini-4-neon, medium, 2026-12-28); Review connection tested (gemini-helium, high, 2026-12-28).
5. "Claude through Antigravity": same account and kind; Shape configurable; Build connection tested (claude-sonnet-5-5, medium, 2026-12-28); Review configurable.

The dates and models of rows 3 to 5 come from landed builds in the project's build records. They have no public qualification record, so none of them is role verified and none gets an evidence link.

Also:
- The `/providers/` heading, lead and description no longer say the page lists every provider name the Kogen CLI accepts; they say it lists the supported providers. The QwenCloud evidence paragraph goes.
- `/get-started/`, "Choose your provider": ChatGPT and the Claude subscription stay. The Claude API key keeps "Claude with an Anthropic API key runs through Kogen Loop." and its login command. SuperGrok, OpenCode Go, OpenAI-compatible, their commands and the whole QwenCloud part go. An Antigravity part says that Gemini and Claude run through Antigravity: install and sign in to `agy` on the host and set any of Shape, Build or Review to the antigravity executor in the repository lineup file. The instruction to check login status with `kogen provider list` stays.
- Each row's instructions link leads to the matching part of `/get-started/`.
- Data users follow: `src/data/providers.json`, `src/data/cli-provider-names.txt`, `scripts/check-providers.mjs` (build check, still as strict for every entry and still refusing data and names that disagree), `scripts/check-providers.test.mjs` (no longer relies on removed entries), `src/pages/providers.astro`, `src/pages/get-started.astro`. The generated Markdown page and llms files come from the built HTML.
- The living spec follows where it describes the table and the check: `spec/prose` and `spec/features` PAGE-9 and CHCK-11, with `spec/steps` and `spec/lib`.
- Existing phrasing only, no marketing copy, no new claims.

Published notes and announcements are NOT edited. Nothing under `src/content/` changes; these name removed providers and stay byte-identical:
- `src/content/announcements/kogen-loop-is-now-standalone.md`
- `src/content/notes/build-your-own-harness.mdx`
- `src/content/notes/dont-get-locked-in.mdx`
- `src/content/notes/replacing-codex-without-replacing-kogen.md`

`/studio/` and the home page do not change. Earlier Intents under `.kogen/intents/` and their step files under `features/steps/` are history.

### Acceptance
Run from the repository root after `npm ci`. It fails today.

```sh
npm run build >/dev/null && node -e '
const fs = require("fs");
const fail = (m) => { console.error(m); process.exit(1); };
const bad = /supergrok|opencode[ -]go|openai-compatible|qwen/i;
for (const f of ["providers/index.html", "providers/index.md", "get-started/index.html"]) {
  if (bad.test(fs.readFileSync("dist/" + f, "utf8"))) fail("removed provider named in " + f);
}
const page = fs.readFileSync("dist/providers/index.html", "utf8");
if (/every provider name/i.test(page)) fail("page still claims every CLI provider name");
const text = (h) => h.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
const rows = page.split("<tbody>")[1].split("</tbody>")[0].split("</tr>").filter((r) => r.includes("<td"));
const cells = rows.map((r) => r.split("</td>").slice(0, -1).map(text));
const names = cells.map((c) => c[0]).join(" | ");
if (names !== "ChatGPT through Kogen Loop | Claude through Kogen Loop | Claude through Claude Code | Gemini through Antigravity | Claude through Antigravity") fail("rows: " + names);
const has = (i, s) => { if (!cells[i][2].includes(s)) fail("row " + (i + 1) + " lacks " + s); };
has(0, "Build: role verified (gpt-6.1-sol, medium)");
has(1, "Review: role verified (claude-sonnet-5-5, medium)");
has(2, "Review: connection tested (claude-sonnet-5-6, high, 2026-12-28)");
has(3, "Build: connection tested (gemini-4-neon, medium, 2026-12-28)");
has(3, "Review: connection tested (gemini-helium, high, 2026-12-28)");
has(4, "Build: connection tested (claude-sonnet-5-5, medium, 2026-12-28)");
has(4, "Shape: configurable");
if (!/Antigravity/.test(fs.readFileSync("dist/get-started/index.html", "utf8"))) fail("get-started lacks Antigravity");
' && test "$(git hash-object src/content/announcements/kogen-loop-is-now-standalone.md src/content/notes/build-your-own-harness.mdx src/content/notes/dont-get-locked-in.mdx src/content/notes/replacing-codex-without-replacing-kogen.md | tr '\n' ' ')" = "b8f3971ed22562ff047f4e110a1d2c1f5d5d23fc fec2c0029a1410c4415291168d079211f703130a 07355c7edc3d592f2b6470b2b7eb9db73d3b282e 2eab44e9b0c6e434ba4f9848dc4fedadfe02dcde "
```

The repository's checks pass: `npm run build` and `sh spec/check.sh`.
