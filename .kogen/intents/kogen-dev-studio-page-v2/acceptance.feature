Feature: Kogen Studio page and navigation
  This feature verifies that kogen.dev publishes the /studio/ sales and install page with locked Studio M1 brand assets, confirmed commercial terms, configurable checkout URLs with safe mailto fallbacks, navigation links, and sitemap discovery.

  Scenario: Studio page renders locked M1 brand assets, commercial terms, and required copy
    Given kogen-dev-studio-page-v2: the locked Studio brand assets exist under "public/brand"
    Then kogen-dev-studio-page-v2: "src/pages/studio.astro" exists and renders "/brand/brand-studio-m1-mark-light.svg", "/brand/brand-studio-m1-lockup-light.svg", and "/brand/brand-studio-m1-og.png"
    And kogen-dev-studio-page-v2: "src/pages/studio.astro" states the product summary terms "1 workspace per install", "Ed25519", "BYOK", and the pricing tiers "$99/yr", "$199/yr", "$499/yr", and "$1,500"
    And kogen-dev-studio-page-v2: "src/pages/studio.astro" contains the verbatim seat and refund lines and license delivery addresses "licenses@kogen.dev" and "almir@optimum.ba"
    And kogen-dev-studio-page-v2: "src/pages/studio.astro" contains no forbidden terms "$149", "$599", "polar", "licence", "buy.stripe.com", or a live "stack.menu" issues intake link

  Scenario: Checkout environment variables are documented in .env.example
    Given kogen-dev-studio-page-v2: the repository root is ready for environment documentation
    Then kogen-dev-studio-page-v2: ".env.example" exists and documents "PUBLIC_STUDIO_CHECKOUT_FOUNDING_URL", "PUBLIC_STUDIO_CHECKOUT_SOLO_URL", "PUBLIC_STUDIO_CHECKOUT_TEAM_URL", and "PUBLIC_STUDIO_CHECKOUT_SETUP_URL"

  Scenario: Header navigation, footer links, and sitemap source include Studio
    Given kogen-dev-studio-page-v2: the layout, footer, and sitemap sources exist
    Then kogen-dev-studio-page-v2: "src/layouts/Base.astro" and "src/components/SiteInformationLinks.astro" link to "/studio/"
    And kogen-dev-studio-page-v2: "src/pages/sitemap.xml.ts" lists "/studio/"

  Scenario: Production build publishes /studio/, sitemap entry, agent Markdown, and safe mailto fallbacks
    Given kogen-dev-studio-page-v2: the production build is ready to run
    When kogen-dev-studio-page-v2: I run the production build without Studio checkout URL environment variables
    Then kogen-dev-studio-page-v2: the production build exits 0
    And kogen-dev-studio-page-v2: "dist/studio/index.html", "dist/studio.md", and "dist/agent-content/studio.md" exist
    And kogen-dev-studio-page-v2: "dist/sitemap.xml" contains "https://kogen.dev/studio/"
    And kogen-dev-studio-page-v2: "dist/studio/index.html" renders Studio M1 brand assets, header and footer links to "/studio/", and four "mailto:almir@optimum.ba?subject=" checkout fallback links

  Scenario: Configured checkout URL environment variables replace the mailto fallbacks at build time
    Given kogen-dev-studio-page-v2: the Astro build is ready to run with configured Studio checkout URLs
    When kogen-dev-studio-page-v2: I run the Astro build into a temporary directory with all four Studio checkout URLs set
    Then kogen-dev-studio-page-v2: the built Studio page links to all four configured checkout URLs instead of mailto fallbacks
