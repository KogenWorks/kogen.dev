# Legal pages and security txt

Slug: legal-pages-and-security-txt
Model: not applicable — the request is the whole contract
Acceptance:

## Feasibility

- none

## Source comparison

- addressed: the request below is the whole contract, quoted unchanged.

## Request

### legal-pages-and-security-txt

### Problem

Kogen Studio is sold at `kogen.dev/studio`, yet `/terms/` and `/.well-known/security.txt` return 404, the footer lacks a Terms link, and `/privacy/` omits the Optimum Tech, LLC data controller notice and Studio purchase processors (Stripe Checkout, Hetzner US license server, Resend).

### Need

- Update `/privacy/` with these two paragraphs verbatim (replacing the opening sentence and adding the checkout disclosure while keeping existing hosting, analytics, and email sections, with no analytics on `/privacy/`):

> This notice covers the public website at kogen.dev and Kogen Studio purchases made from kogen.dev/studio. The data controller is Optimum Tech, LLC.
>
> Checkout and license delivery: Kogen Studio purchases are processed by Stripe Checkout under the Stripe privacy policy. After purchase, our license server (hosted on Hetzner in the United States) generates a signed offline license key and emails it to your checkout address through Resend from licenses@kogen.dev (replies go to almir@optimum.ba). We keep order and license-issuance records as needed for licensing, support, and accounting.

- Publish `/terms/` (no analytics, linked in the footer beside Privacy on every page, included in sitemap and Markdown exports) with these five paragraphs verbatim:

> Seller: Optimum Tech, LLC, 1207 Delaware Ave #2578, Wilmington, DE 19806, United States.
>
> What you buy: An annual commercial license for Kogen Studio (Founding $99/year for the first 20 buyers, 1 seat; Solo $199/year, 1 seat; Team $499/year, up to 5 seats) or an optional one-time 2-day setup service ($1,500). Each license covers one workspace per installation and runs locally or self-hosted using your own AI provider accounts (BYOK).
>
> Delivery and license: Payments are processed by Stripe. Your signed offline license key is emailed to the address used at checkout.
>
> Refunds: All sales are final. No refunds once your license key is issued.
>
> Privacy and contact: See /privacy. Questions or more than 5 seats: email almir@optimum.ba.

- Serve `/.well-known/security.txt` (RFC 9116) with these exact three lines:

> Contact: mailto:almir@optimum.ba
> Expires: 2027-12-31T23:59:59Z
> Preferred-Languages: en

- Update `spec/prose`, `spec/features`, and `spec/steps` (`PAGE-1`, `PAGE-3`, `PAGE-6`, `CONT-8`, plus `/.well-known/security.txt`).
- Unchanged: existing pages, `/studio/` pricing, checkout links, commercial footer notice, and analytics rules; earlier Intents are history and named checks stay green.

### Acceptance

Runs from the repository root, fails on main, and passes after:

```sh
npm run build && python3 -c '
import html, os, re
def text(p):
    s = re.sub(r"</?(?:p|div|li|h[1-6]|br|dt|dd|tr|td|th)\b[^>]*>", " ", open(p).read())
    return re.sub(r"\s+", " ", html.unescape(re.sub(r"<[^>]+>", "", s))).strip()
assert "plausible.io/js/" not in open("dist/privacy/index.html").read()
priv = text("dist/privacy/index.html")
for s in ("kogen.dev/studio. The data controller is Optimum Tech, LLC.", "processed by Stripe Checkout", "Hetzner in the United States", "Resend from licenses@kogen.dev (replies go to almir@optimum.ba)."):
    assert s in priv, s
assert "plausible.io/js/" not in open("dist/terms/index.html").read()
terms = text("dist/terms/index.html")
for s in ("1207 Delaware Ave #2578, Wilmington, DE 19806", "Founding $99/year", "Solo $199/year", "Team $499/year", "$1,500", "All sales are final. No refunds once your license key is issued.", "See /privacy. Questions or more than 5 seats: email almir@optimum.ba."):
    assert s in terms, s
assert "https://kogen.dev/terms/" in open("dist/sitemap.xml").read() and os.path.isfile("dist/terms.md")
footer = re.search(r"<footer\b[^>]*>.*?</footer>", open("dist/index.html").read(), re.S).group(0)
assert re.search(r"href=\"/privacy/\"[^>]*>Privacy</a>\s*<a\b[^>]*href=\"/terms/?\"[^>]*>Terms</a>|href=\"/terms/?\"[^>]*>Terms</a>\s*<a\b[^>]*href=\"/privacy/\"[^>]*>Privacy</a>", footer)
assert open("dist/.well-known/security.txt").read().strip() == "Contact: mailto:almir@optimum.ba\nExpires: 2027-12-31T23:59:59Z\nPreferred-Languages: en"
'
```
