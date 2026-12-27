Feature: Living specification checked by every Build
  This feature verifies that the living specification under spec/ is present and executable offline, writes only inside its own temporary directory, rejects malformed or broken specifications, documents why no Quint model is used, contains the five prose files and 54 Gherkin scenarios, and is registered as the spec check in .kogen/project.yaml.

  Scenario: Executable spec runner passes offline
    Given living-spec-checked-by-every-build: the repository checkout is ready
    When living-spec-checked-by-every-build: I inspect the living spec entrypoint "spec/check.sh"
    Then living-spec-checked-by-every-build: "spec/check.sh" is executable and exits 0 when run with sh

  Scenario: Spec runner writes only inside its own temporary directory
    Given living-spec-checked-by-every-build: the repository checkout is ready
    When living-spec-checked-by-every-build: I inspect the living spec entrypoint "spec/check.sh"
    Then living-spec-checked-by-every-build: running "spec/check.sh" with a dedicated TMPDIR exits 0 and leaves the repository tree unchanged

  Scenario: Spec runner rejects malformed or incomplete specifications
    Given living-spec-checked-by-every-build: the repository checkout is ready
    When living-spec-checked-by-every-build: I inspect the living spec entrypoint "spec/check.sh"
    Then living-spec-checked-by-every-build: "spec/check.sh" fails on parse error, uncovered requirement ID, duplicate requirement ID, scenario without Then, unbound step, and unused binding

  Scenario: Spec runner fails on a broken assertion
    Given living-spec-checked-by-every-build: the repository checkout is ready
    When living-spec-checked-by-every-build: I inspect the living spec entrypoint "spec/check.sh"
    Then living-spec-checked-by-every-build: "spec/check.sh" fails when an expected assertion value in a scenario is broken

  Scenario: Spec README explains why no Quint model is used
    Given living-spec-checked-by-every-build: the repository checkout is ready
    When living-spec-checked-by-every-build: I read the file "spec/README.md"
    Then living-spec-checked-by-every-build: the file contains "no Quint model"

  Scenario: Five prose files and 54 Gherkin scenarios exist
    Given living-spec-checked-by-every-build: the repository checkout is ready
    When living-spec-checked-by-every-build: I inspect the prose files under "spec/prose" and feature files under "spec/features"
    Then living-spec-checked-by-every-build: there are 5 markdown files in "spec/prose"
    And living-spec-checked-by-every-build: there are 54 scenarios across feature files in "spec/features"

  Scenario: Project configuration registers the spec check
    Given living-spec-checked-by-every-build: the repository checkout is ready
    When living-spec-checked-by-every-build: I read the file ".kogen/project.yaml"
    Then living-spec-checked-by-every-build: ".kogen/project.yaml" registers check "spec" with command "sh spec/check.sh" immediately after check "build"
