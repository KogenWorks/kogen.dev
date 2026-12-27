# Living spec

`sh spec/check.sh` runs it; every Build runs it as the `spec` check.

- `prose/` states what the site and its build checks promise; each `## ID` is one promise.
- `features/` has one scenario per promise. Tables list the cases; change a price or sentence in the prose and the table.
- `steps/` binds the scenarios to the built site, the Pages Function and the check scripts.
- `lib/fixtures.mjs` is the content, provider data, redirects and checkout values the site is built with, three times: production, draft preview and blank checkout variables.

It needs the installed `node_modules`, Node 22.15 or later and Python 3, runs offline and writes only inside its own temporary directory. It does not exercise Stripe, Resend, the Cloudflare runtime, Plausible or `api.vxtwitter.com`, and it does not judge page copy or design beyond what the prose says.

There is no Quint model: the site is static, the redirects and `Accept` negotiation are stateless, and there is no multi-step protocol.
