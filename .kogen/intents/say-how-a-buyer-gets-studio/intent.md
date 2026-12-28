# Say how a buyer gets studio

Slug: say-how-a-buyer-gets-studio
Model: not applicable — the request is the whole contract
Acceptance:

## Feasibility

- none

## Source comparison

- addressed: the request below is the whole contract, quoted unchanged.

## Request

### say-how-a-buyer-gets-studio

### Problem
`/studio/` says the license key arrives by mail and to run Kogen Studio with it, but not how a buyer gets the program.

### Need
In the `License delivery and install` section of `src/pages/studio.astro`, after the first paragraph, add this paragraph, as plain text in one `p` element with no links or inline markup:
--- text
The license mail contains the download commands. Your license is also your download credential at fulfillment.optimum.ba, and each release archive holds INSTALL.md with the install steps.
--- end
Add the matching `STUD-8` entry (STUD-1 to STUD-7 are taken) to `spec/prose/2-studio.md`, `spec/features/2-studio.feature` and `spec/steps/2-studio.mjs`. Nothing else on the page changes: the buy buttons, checkout links, prices and existing sentences stay as they are.

Who uses what changes: visitors of `/studio/`; the three Studio spec files above, run by `spec/check.sh`. The STUD-3 check of the license delivery text stays green.

### Acceptance
Run from the repository root after `npm ci`. It fails today.

```sh
npm run build && python3 -I -c 'import pathlib,re; t=" ".join(re.sub(r"<[^>]+>"," ",pathlib.Path("dist/studio/index.html").read_text()).split()); assert "The license mail contains the download commands. Your license is also your download credential at fulfillment.optimum.ba, and each release archive holds INSTALL.md with the install steps." in t; assert "STUD-8" in pathlib.Path("spec/features/2-studio.feature").read_text()'
```

The repository's checks pass: `npm run build` and `sh spec/check.sh`.
