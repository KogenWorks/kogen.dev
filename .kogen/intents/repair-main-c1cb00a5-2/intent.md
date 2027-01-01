# Repair main c1cb00a5 spec check for Bench link

Slug: repair-main-c1cb00a5-2
Model: not applicable — the request is the whole contract
Acceptance:

## Feasibility

- none

## Source comparison

- addressed: the request below is the whole contract, quoted unchanged.

## Request

### Repair main c1cb00a5 spec check for Bench link

### Problem

`KogenWorks/kogen.dev` `main` (`c1cb00a541f3bf2f02b247c236100339b543d13a`) fails `sh spec/check.sh` because commit `01034a1` removed the archived `Bench` footer link (`https://bench.kogen.dev`), while the spec/test still expects `['Bench', 'https://bench.kogen.dev']`.

### Need

Update the spec/test expectation so `sh spec/check.sh` passes on `main`.

### Acceptance

1. `npm run build` passes on `main`.
2. `sh spec/check.sh` passes on `main`.
