# model: none — a static copy removal with no state, order or concurrency
# "No other unrelated copy or layout on `kogen.dev/studio/` is altered."
Feature: Studio page without the one-workspace claim

  Scenario: The built Studio page no longer claims 1 workspace per install
    When kogen-dev-remove-1-workspace-per-install: the site is built
    Then kogen-dev-remove-1-workspace-per-install: neither the /studio/ page nor its Markdown copy contains "1 workspace per install"

  Scenario: The rest of the Studio page copy and layout is unchanged
    When kogen-dev-remove-1-workspace-per-install: the site is built
    Then kogen-dev-remove-1-workspace-per-install: the hero lead is "Unlimited products and repositories, running local or self-hosted with BYOK provider keys and an offline ML-DSA-65 license key."
    And kogen-dev-remove-1-workspace-per-install: the install panel reads
      """
      products: unlimited
      repositories: unlimited
      mode: local or self-hosted BYOK
      license: offline ML-DSA-65 key
      """
    And kogen-dev-remove-1-workspace-per-install: the "solo" plan lists exactly
      | Unlimited products and repositories |
      | Local BYOK provider keys            |
      | 1 seat included                     |
      | Offline ML-DSA-65 license key       |
    And kogen-dev-remove-1-workspace-per-install: the "team" plan lists exactly
      | Unlimited products and repositories |
      | Self-hosted BYOK provider keys      |
      | Up to 5 seats (soft warning only)   |
      | Offline ML-DSA-65 license key       |
    And kogen-dev-remove-1-workspace-per-install: everything outside those four blocks has fingerprint "1a1c5fe77e4a32b3f4d2c5c714a5cbfcfdc7ab35c6f25c49a26eb7469584a132"
