Feature: Studio license format on the Studio page

  Scenario: The built Studio page names ML-DSA-65 in all 7 places
    When drop-ed25519-from-studio-page-copy: the site is built
    Then drop-ed25519-from-studio-page-copy: the page description is "Product Room, Lab, and Workshop in one local or self-hosted BYOK workspace with unlimited products and repositories and offline ML-DSA-65 licensing."
    And drop-ed25519-from-studio-page-copy: the "Solo" plan lists "Offline ML-DSA-65 license key"
    And drop-ed25519-from-studio-page-copy: the "Team" plan lists "Offline ML-DSA-65 license key"
    And drop-ed25519-from-studio-page-copy: the hero lead is "1 workspace per install, unlimited products and repositories, running local or self-hosted with BYOK provider keys and an offline ML-DSA-65 license key."
    And drop-ed25519-from-studio-page-copy: the install panel shows the line "license: offline ML-DSA-65 key"
    And drop-ed25519-from-studio-page-copy: the license delivery text starts "After purchase, your offline ML-DSA-65 license key is sent from"
    And drop-ed25519-from-studio-page-copy: the license record "Verification" is "Offline ML-DSA-65 license key"
