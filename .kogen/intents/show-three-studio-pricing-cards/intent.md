# Show three studio pricing cards

Slug: show-three-studio-pricing-cards
Model: not applicable — the request is the whole contract
Acceptance:

## Feasibility

- none

## Source comparison

- addressed: the request below is the whole contract, quoted unchanged.

## Request

### show-three-studio-pricing-cards

### Problem
`/studio/` shows four cards (Founding / Early Access $99/yr, Solo $199/yr, Team $499/yr, Optional Setup / Onboarding $1,500), splitting Solo into two cards and needing a manual edit after buyer 20.

### Need
Replace the four pricing cards on `/studio/` with three (Solo, Team, Optional Setup / Onboarding) in a three-column desktop grid, removing the Founding card and its button (element id tier-founding, label Buy Founding):
- Solo card: while `https://fulfillment.optimum.ba/studio/founding` reports `available` true, show `$99/yr` with `$199/yr` struck through, this subline verbatim inside the Solo card:
--- text
Founding price for the first 20 buyers ($199/yr after)
--- end
and one CTA `Buy Solo` going to `PUBLIC_STUDIO_CHECKOUT_FOUNDING_URL`.
- When `available` is false, or fulfillment is unreachable, times out, or returns non-200 or invalid JSON: render Solo at `$199/yr` with no struck-through price or founding subline, and `Buy Solo` going to `PUBLIC_STUDIO_CHECKOUT_SOLO_URL`.
- Clicking `Buy Solo` resolves live so buyer 21 from an open tab reaches `PUBLIC_STUDIO_CHECKOUT_SOLO_URL`. If browser code fetches `https://fulfillment.optimum.ba/studio/founding` directly, allow `https://fulfillment.optimum.ba` in `connect-src` in `public/_headers`.
- Keep Team ($499/yr, up to 5 seats), Optional Setup / Onboarding ($1,500, one-time), `PUBLIC_STUDIO_CHECKOUT_FOUNDING_URL`, `PUBLIC_STUDIO_CHECKOUT_SOLO_URL`, `PUBLIC_STUDIO_CHECKOUT_TEAM_URL`, `PUBLIC_STUDIO_CHECKOUT_SETUP_URL`, seat/refund lines, and license delivery unchanged. A blank or unset checkout variable still gives a `mailto:almir@optimum.ba` link whose subject names the heading and price of the card as shown (Solo with $99/yr while founding is open, Solo with $199/yr otherwise).
- Update `spec/prose/2-studio.md`, `spec/features/2-studio.feature`, and `spec/steps/2-studio.mjs` for three cards, founding open/closed, unreachable fallback, and live `Buy Solo` resolution offline. Earlier Intents are history and existing checks stay green.

### Acceptance
- `npm run build && python3 -c 'import pathlib,re; h=pathlib.Path("dist/studio/index.html").read_text(); assert len(re.findall(r"<article\b[^>]*\bclass=\"[^\"]*\bstudio-tier(?=\"|\s)",h))==3 and "tier-founding" not in h and "Buy Founding" not in h and all(x in h for x in ("Buy Solo","$199/yr","$499/yr","$1,500","All sales are final. No refunds once your license key is issued.")); s="\n".join(p.read_text(errors="ignore") for d in ("src","functions","lib") for p in pathlib.Path(d).rglob("*") if p.is_file()); assert "Founding price for the first 20 buyers ($199/yr after)" in s and "https://fulfillment.optimum.ba/studio/founding" in s; assert "| founding | $99/yr |" not in pathlib.Path("spec/features/2-studio.feature").read_text()'` exits 0.
