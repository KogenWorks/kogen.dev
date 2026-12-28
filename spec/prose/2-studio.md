# Studio page

## STUD-1 Prices
`/studio/` shows three pricing cards: Solo ($199/yr), Team ($499/yr) and Optional Setup / Onboarding ($1,500), with no Founding card (`tier-founding` or `Buy Founding`) and no other dollar amount shown in static markup.

## STUD-2 Seats and refunds
`/studio/` says: "Up to 5 seats per workspace. Need more? Email almir@optimum.ba." and "All sales are final. No refunds once your license key is issued."

## STUD-3 License addresses
On `/studio/`, both the license delivery text and the license record name licenses@kogen.dev and almir@optimum.ba, and the delivery text has a mail link to almir@optimum.ba.

## STUD-4 Configured checkout links
When `PUBLIC_STUDIO_CHECKOUT_FOUNDING_URL`, `..._SOLO_URL`, `..._TEAM_URL` or `..._SETUP_URL` holds a web address at build time, the card links use those addresses without surrounding whitespace and with `rel="noopener noreferrer"` (Solo uses `..._FOUNDING_URL` while founding is open and `..._SOLO_URL` otherwise).

## STUD-5 Mail fallback
When a checkout variable is unset, empty or only whitespace, that card's link is a mail to almir@optimum.ba whose subject names the card's heading and shown price (Solo with $99/yr while founding is open, Solo with $199/yr otherwise).

## STUD-6 Founding offer and fallback
When `https://fulfillment.optimum.ba/studio/founding` reports `available` true, the Solo card shows `$99/yr` with `$199/yr` struck through, the subline `Founding price for the first 20 buyers ($199/yr after)`, and `Buy Solo` going to `PUBLIC_STUDIO_CHECKOUT_FOUNDING_URL`. When `available` is false, or fulfillment is unreachable, times out, returns non-200 or invalid JSON, Solo renders at `$199/yr` with no struck-through price or founding subline and `Buy Solo` going to `PUBLIC_STUDIO_CHECKOUT_SOLO_URL`. `public/_headers` allows `https://fulfillment.optimum.ba` in `connect-src`.

## STUD-7 Live Buy Solo resolution
Clicking `Buy Solo` checks `https://fulfillment.optimum.ba/studio/founding` live so a buyer clicking from an open tab reaches `PUBLIC_STUDIO_CHECKOUT_SOLO_URL` when founding has closed or failed, and `PUBLIC_STUDIO_CHECKOUT_FOUNDING_URL` while founding remains open.

## STUD-8 How a buyer gets Studio
`/studio/` says in the license delivery section: "The license mail contains the download commands. Your license is also your download credential at fulfillment.optimum.ba, and each release archive holds INSTALL.md with the install steps."

## STUD-9 Requirements
The pricing section of `/studio/` says: "Requirements: macOS 15 or later on Apple silicon, or Linux x86_64 with glibc 2.39 or later; PostgreSQL 18; used from a coding agent over MCP or from the command line."
