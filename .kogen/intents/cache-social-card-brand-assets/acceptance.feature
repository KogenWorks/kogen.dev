Feature: Social card brand images are read once per build
  This feature covers how src/lib/social-card.ts loads the two brand SVG files used on every social card.

  Scenario: The renderer function in src/lib/social-card.ts no longer reads brand files itself
    Given cache-social-card-brand-assets: the source of src/lib/social-card.ts
    Then cache-social-card-brand-assets: the exported card-rendering function body contains no file read
    And cache-social-card-brand-assets: the module reads both brand files outside that function

  Scenario: Rendering several cards reads each brand file at most once
    When cache-social-card-brand-assets: I import src/lib/social-card.ts with brand file reads counted and render five cards with different titles at the same time
    Then cache-social-card-brand-assets: all five cards are 1200 by 630 PNG images
    And cache-social-card-brand-assets: no brand file has been read before the first card is rendered
    And cache-social-card-brand-assets: public/brand/brand-kogen-m1-mark-light.svg was read exactly once and public/brand/brand-kogen-m1-lockup-light.svg was read exactly once

  Scenario: The cached values do not change the picture
    When cache-social-card-brand-assets: I run npm run build on a copy of the repository as it is and on a copy that uses the social card module from before this change
    And cache-social-card-brand-assets: I render a card for every note and announcement title with src/lib/social-card.ts and count brand file reads
    Then cache-social-card-brand-assets: every PNG under dist/notes/social and dist/announcements/social is 1200 by 630 and byte-identical to the one built from the module before this change
    And cache-social-card-brand-assets: those renders read each brand file at most once

  Scenario: A failed read is not remembered
    When cache-social-card-brand-assets: I import src/lib/social-card.ts with the first read of public/brand/brand-kogen-m1-mark-light.svg failing and render a card, then render it again twice
    Then cache-social-card-brand-assets: the first render is rejected
    And cache-social-card-brand-assets: the second render returns a valid 1200 by 630 PNG
    And cache-social-card-brand-assets: the third render succeeds without reading either brand file again
