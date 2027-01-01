# Drop Ed25519 from Studio page copy

Slug: drop-ed25519-from-studio-page-copy
Model: not applicable — static page copy has no state
Acceptance:
- .kogen/intents/drop-ed25519-from-studio-page-copy/acceptance.feature
- features/steps/drop-ed25519-from-studio-page-copy__site.js

Replace all "Ed25519" references on the Kogen Studio page (`src/pages/studio.astro`) with "ML-DSA-65" to match the Studio license format. Only this wording changes.

The seven places, by current line, and what each must read:
- Line 23 (Solo features): `'Offline ML-DSA-65 license key'`
- Line 41 (Team features): `'Offline ML-DSA-65 license key'`
- Line 67: `description="Product Room, Lab, and Workshop in one local or self-hosted BYOK workspace with unlimited products and repositories and offline ML-DSA-65 licensing."`
- Line 82: `1 workspace per install, unlimited products and repositories, running local or self-hosted with BYOK provider keys and an offline ML-DSA-65 license key.`
- Line 95: `license: offline ML-DSA-65 key`
- Line 163: `After purchase, your offline ML-DSA-65 license key is sent from ...` (the rest of the paragraph is unchanged)
- Line 189: `<dd>Offline ML-DSA-65 license key</dd>`

## Decisions
- Replace all "Ed25519" references on the Kogen Studio page (`src/pages/studio.astro`) with "ML-DSA-65"; the page renders "ML-DSA-65" in all 7 places, and no other file under src/ needs a change. (decision: D1, round 1) (evidence: src/pages/studio.astro) (source: request)

## Source comparison
- All seven line replacements in the request: addressed by the list above and the acceptance scenario.
- `git grep -i ed25519 src/` returns no matches: addressed by the one-time proof.
- `src/pages/studio.astro` builds cleanly: addressed by the scenario's build step and the configured build check.

## One-time proofs
- No Ed25519 left under src: `git grep -i ed25519 src/; test $? -eq 1`

## Tests
- The built Studio page names ML-DSA-65 as the license format in all 7 places: .kogen/intents/drop-ed25519-from-studio-page-copy/acceptance.feature (scenario)

## Feasibility
- none
