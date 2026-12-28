# Link provider evidence to public records

Slug: link-provider-evidence-to-public-records
Model: not applicable — the request is the whole contract
Acceptance:

## Feasibility

- none

## Source comparison

- addressed: the request below is the whole contract, quoted unchanged.

## Request

### link-provider-evidence-to-public-records

### Problem
Every "evidence" link on `/providers/` (18 links, two targets) points to a Kogen Studio document under `app.kogen.studio`. Both targets answer 404 to a visitor: `providers-role-screen-20261120` and `qwen-build-vs-sonnet-20261118`.

### Need
- `/providers/` has no link to an `app.kogen.studio` document.
- A role verified entry links its existing `record` path in the public `KogenWorks/kogen` repository: `https://github.com/KogenWorks/kogen/blob/main/` followed by the path. Today that is four entries.
- Configurable and connection tested entries show no evidence link; their state, model, effort and date stay. No state is raised or lowered.
- The `evidence` field leaves `src/data/providers.json`, the build check in `scripts/check-providers.mjs` no longer asks for it, and the page lead no longer promises evidence for every state.
- The living spec (`spec/prose`, `spec/features`, `spec/steps`, `spec/lib`) follows. Earlier Intents are history.
- The `/studio/` page and its buy buttons do not change.

### Acceptance
Run from the repository root after `npm ci`. It fails today.

```sh
npm run build >/dev/null && ! grep -q 'app\.kogen\.studio/workspaces' dist/providers/index.html && test "$(grep -o 'href="https://github\.com/KogenWorks/kogen/blob/main/spec/reference/model-family-qualification\.md' dist/providers/index.html | wc -l)" -eq 4
```
