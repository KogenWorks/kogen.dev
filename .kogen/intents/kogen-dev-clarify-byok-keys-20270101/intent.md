# Clarify BYOK provider keys live in agents

Slug: kogen-dev-clarify-byok-keys-20270101
Model: not applicable — the request is the whole contract
Acceptance:

## Feasibility

- none

## Source comparison

- addressed: the request below is the whole contract, quoted unchanged.

## Request

### Clarify BYOK provider keys live in agents

### Problem

`src/pages/studio.astro` describes Solo, Team, and Optional Setup with "Local BYOK provider keys", "Self-hosted BYOK provider keys", and "BYOK provider connection check", and states "run Kogen Studio with your own BYOK provider keys". In reality, Kogen Studio never calls a model itself and holds no provider API keys (`docs/connections.md` and the `/announcements/2026-12-31/kogen-studio-is-out` announcement confirm agents use the customer's own keys or subscriptions).

### Need

Reword `/studio` so buyers understand that their coding agents bring their own provider keys or subscriptions and Studio itself never calls a model or stores provider keys.

### Acceptance

1. Solo and Team tier feature lists state that Studio calls no model itself and agents use the customer's own provider keys or subscriptions.
2. The Optional Setup tier replaces "BYOK provider connection check" with accurate agent-to-Studio connection verification wording.
3. The licensing prose clarifies that Studio runs alongside coding agents using the customer's own provider keys or subscriptions, with no token markup.
