# Add living spec and register spec check

Slug: living-spec-checked-by-every-build
Model: not applicable — adding static specification files under spec/ and registering the spec check in .kogen/project.yaml involves no stateful protocol or transitions
Acceptance:
- .kogen/intents/living-spec-checked-by-every-build/acceptance.feature
- features/steps/living-spec-checked-by-every-build__steps.js

Add a living behavioral specification under `spec/` and register it as the `spec` check in `.kogen/project.yaml` so every later Build verifies site promises automatically.

Fetch branch `lab/living-spec` of this repository (its single commit is recorded with tree `2df43014bedb22e3da1cd6cd30eeb4f92ec7bbd7`) and apply that commit's 23 files under `spec/` to the working tree, uncommitted. Whether or not the branch is reachable, the delivered `spec/` folder must satisfy all requirements below, with no new npm or Python dependencies, no changes outside `spec/` and `.kogen/project.yaml`, and no inline comments, docstrings, or TODOs in code:

- `spec/README.md` mapping the layout, `sh spec/check.sh`, what is not exercised, and explaining why there is no Quint model (static site, stateless redirects and `Accept` negotiation, no multi-step protocol), containing `no Quint model`.
- Five prose files under `spec/prose/` (pages, Studio page, notes and announcements, agents and redirects, build checks) defining `PAGE-1`..`PAGE-11`, `STUD-1`..`STUD-5`, `CONT-1`..`CONT-9`, `AGNT-1`..`AGNT-17` and `CHCK-1`..`CHCK-12`, each `## ID` matched 1-to-1 by a scenario.
- 54 Gherkin scenarios in five feature files under `spec/features/`, one per prose file, with step files under `spec/steps/`, building the site from fixture content (production, draft preview, blank checkout variables) and calling the Pages Function and check scripts directly. `/studio/` keeps the prices $99/yr, $199/yr, $499/yr and $1,500, the seat line, the no-refund sentence, `almir@optimum.ba` and `licenses@kogen.dev` exactly.
- Zero-dependency runner files under `spec/lib/`, `spec/spec.test.mjs`, and executable `spec/check.sh` (mode 0755) that writes only inside its own temporary directory, contacts no external service, and fails on a parse error, an uncovered or duplicate requirement ID, a scenario without `Then`, an unbound step, an unused binding, or a broken assertion.

Wire the check in `.kogen/project.yaml` through Kogen's protected replacement file `.kogen/intents/living-spec-checked-by-every-build/protected-changes.json` (JSON array of `path`, `before`, `after` padded base64 entries), keeping every existing line byte for byte and inserting only these two lines directly after `run: npm run build` of the `build` check:

```yaml
    - name: spec
      run: 'sh spec/check.sh'
```

Unchanged: site pages, wording, prices, middleware, build checks, existing unit tests, scripts, existing files under `features/steps`, and every existing configured check.

Required acceptance commands that must pass after implementation:
- `test -x spec/check.sh && sh spec/check.sh`
- `grep -q 'no Quint model' spec/README.md`
- `test "$(cat spec/features/*.feature | grep -c '^  Scenario:')" -eq 54`
- `test "$(ls spec/prose/*.md | wc -l)" -eq 5`
- `grep -A1 'name: spec' .kogen/project.yaml | grep -q "run: 'sh spec/check.sh'"`

## Decisions
- Register the spec check running sh spec/check.sh directly after the build check in .kogen/project.yaml via protected-changes.json (decision: D1, round 1) (constraint: Keep all existing lines of .kogen/project.yaml byte for byte) (evidence: .kogen/project.yaml) (source: request)
- Deliver the living specification under spec/ with no new npm or Python dependencies and no changes outside spec/ and .kogen/project.yaml (decision: D2, round 1) (constraint: Site pages, wording, prices, middleware, existing tests, scripts, and existing files under features/steps remain unchanged) (evidence: package.json; scripts/run-checks.mjs) (source: request)
- Defer controls.json because the 23 files under spec/ from lab/living-spec total 98,430 bytes, exceeding Shape's 8-file and 65,536-byte limit (decision: D3, round 1) (constraint: List every scenario of acceptance.feature under unproven with needs .kogen/project.yaml) (evidence: .kogen/project.yaml) (source: request)

## Source comparison
- Addressed: `lab/living-spec` (`2df43014bedb22e3da1cd6cd30eeb4f92ec7bbd7`) `spec/` deliverables (`spec/README.md`, five `spec/prose/` files for `PAGE-1`..`PAGE-11`, `STUD-1`..`STUD-5`, `CONT-1`..`CONT-9`, `AGNT-1`..`AGNT-17`, `CHCK-1`..`CHCK-12` with `## ID` 1-to-1 matching, 54 scenarios in `spec/features/` with `spec/steps/`, `spec/lib/`, `spec/spec.test.mjs`, executable `spec/check.sh`, `/studio/` pricing/copy preservation, `Accept` negotiation, `Then` requirement) are specified in full in `intent.md` and exercised by `acceptance.feature`.
- Addressed: `spec/check.sh` temp-dir-only writes and failure detection (parse error, uncovered or duplicate requirement ID, scenario without `Then`, unbound step, unused binding, broken assertion) are exercised directly by dedicated scenarios in `acceptance.feature`.
- Addressed: `.kogen/project.yaml` protected replacement adding `- name: spec` and `run: 'sh spec/check.sh'` directly after `run: npm run build` of `build` is provided in `.kogen/intents/living-spec-checked-by-every-build/protected-changes.json` with `path`, `before`, and `after` base64 entries and verified in `acceptance.feature`.
- Addressed: deferred `controls.json` omitting `correct` and listing every scenario under `unproven` with `needs` `.kogen/project.yaml`.
- Addressed: unchanged boundaries for site pages, wording, prices, middleware, build checks, existing tests, scripts, and existing files under `features/steps`.
- Omitted, conflicting, or superseded: none.

## Tests
- Executable `spec/check.sh` passes offline: executable spec runner scenario (scenario)
- `spec/check.sh` writes only inside its own temporary directory: temp-dir isolation scenario (scenario)
- Runner fails on a parse error, uncovered or duplicate requirement ID, scenario without `Then`, unbound step, unused binding, or broken assertion: runner rejection scenarios and `spec/spec.test.mjs` (scenario)
- `spec/README.md` explains why no Quint model is used: README scenario (scenario)
- Five prose files in `spec/prose/` and 54 scenarios in `spec/features/` exist: prose and scenario count scenario (scenario)
- `.kogen/project.yaml` registers check `spec` running `sh spec/check.sh` immediately after check `build`: project configuration scenario (scenario)
- Existing build checks and site behavior remain unchanged: existing `build` check running `npm run build` (existing)

## Feasibility
- none
