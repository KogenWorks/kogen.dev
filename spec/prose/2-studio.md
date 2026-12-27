# Studio page

## STUD-1 Prices
The four cards on `/studio/` cost $99/yr (Founding), $199/yr (Solo), $499/yr (Team) and $1,500 (Setup), and the page shows no other dollar amount.

## STUD-2 Seats and refunds
`/studio/` says: "Up to 5 seats per workspace. Need more? Email almir@optimum.ba." and "All sales are final. No refunds once your license key is issued."

## STUD-3 License addresses
On `/studio/`, both the license delivery text and the license record name licenses@kogen.dev and almir@optimum.ba, and the delivery text has a mail link to almir@optimum.ba.

## STUD-4 Configured checkout links
When `PUBLIC_STUDIO_CHECKOUT_FOUNDING_URL`, `..._SOLO_URL`, `..._TEAM_URL` or `..._SETUP_URL` holds a web address at build time, that card's link is the address without surrounding whitespace, with `rel="noopener noreferrer"`.

## STUD-5 Mail fallback
When a checkout variable is unset, empty or only whitespace, that card's link is a mail to almir@optimum.ba whose subject names the card's heading and price.
