Feature: Kogen M1 and T1 brand refresh
  This feature verifies that kogen.dev applies the locked M1 and T1 Studio brand assets, palette tokens, heritage mark placement, US English spelling, and 1200 by 630 social metadata.

  Scenario: Global stylesheet defines the M1 and T1 palette tokens
    Given kogen-dev-m1-t1-brand-refresh-v2: the stylesheet "src/styles/global.css" is read
    Then kogen-dev-m1-t1-brand-refresh-v2: the file defines all required palette tokens "#FFFFFF", "#F7F6F3", "#E3E1DC", "#16181D", "#525866", "#CF4519", "#A83511", and "#8FD3FF"
    And kogen-dev-m1-t1-brand-refresh-v2: the file contains none of the legacy palette values "#171717", "#595959", "#d8d8d8", or "#f5f5f5"

  Scenario: Header, 404 page, and favicon use the M1 lockup and favicon
    Given kogen-dev-m1-t1-brand-refresh-v2: the source files "src/layouts/Base.astro" and "src/pages/404.astro" are read
    Then kogen-dev-m1-t1-brand-refresh-v2: both files reference "brand-kogen-m1-lockup-light.svg"
    And kogen-dev-m1-t1-brand-refresh-v2: both files link the favicon "/brand/brand-kogen-m1-favicon.svg"

  Scenario: Homepage hero and social card use the M1 mark and palette
    Given kogen-dev-m1-t1-brand-refresh-v2: the source files "src/pages/index.astro" and "src/lib/social-card.ts" are read
    Then kogen-dev-m1-t1-brand-refresh-v2: both files reference an M1 mark or lockup asset matching "brand-kogen-m1-(mark|lockup)-"
    And kogen-dev-m1-t1-brand-refresh-v2: neither file references "kogen-kit-black.svg"
    And kogen-dev-m1-t1-brand-refresh-v2: "src/lib/social-card.ts" contains the Graphite ink color "#16181D"

  Scenario: Origins displays the heritage model-kit mark with a caption
    Given kogen-dev-m1-t1-brand-refresh-v2: the source file "src/pages/origins.astro" is read
    Then kogen-dev-m1-t1-brand-refresh-v2: "src/pages/origins.astro" references "kogen-kit-black.svg" inside a figure with a figcaption

  Scenario: Production build emits M1 social metadata, passes image checks, and keeps US English spelling
    Given kogen-dev-m1-t1-brand-refresh-v2: the production build and image check tests are ready to run
    When kogen-dev-m1-t1-brand-refresh-v2: I run the production build and "tests/check-images.test.mjs"
    Then kogen-dev-m1-t1-brand-refresh-v2: the production build and image check tests both exit 0
    And kogen-dev-m1-t1-brand-refresh-v2: "dist/index.html" declares og:image "https://kogen.dev/brand/brand-kogen-m1-og.png" at 1200 by 630 and matching twitter:image
    And kogen-dev-m1-t1-brand-refresh-v2: "dist/origins/index.html" renders "kogen-kit-black.svg" and "dist/index.html" renders "brand-kogen-m1-mark-light.svg"
    And kogen-dev-m1-t1-brand-refresh-v2: no file under "src/" contains the spelling "licence"
