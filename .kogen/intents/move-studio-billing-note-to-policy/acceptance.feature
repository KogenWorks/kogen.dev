# model: none — a static page layout change with no state, order or concurrency
# "Keep the Pricing heading, all tier cards, prices, buttons, and existing policy lines unchanged."
Feature: Move billing fine print below pricing cards

  Background:
    Given move-studio-billing-note-to-policy: a visitor opens the built Studio page

  Scenario: 1 the Pricing heading is followed directly by the tier cards
    Then move-studio-billing-note-to-policy: the "Pricing" heading is followed directly by the tier cards

  Scenario: 2 the billing note is in the fine-print block below the cards
    Then move-studio-billing-note-to-policy: the fine-print block below the tier cards reads:
      | Annual license billed via Stripe Checkout by Optimum Tech, LLC. No usage markup on your provider keys. |
      | Up to 5 seats per workspace. Need more? Email almir@optimum.ba. |
      | All sales are final. No refunds once your license key is issued. |
      | Requirements: macOS 15 or later on Apple silicon, or Linux x86_64 with glibc 2.39 or later; PostgreSQL 18; used from a coding agent over MCP or from the command line. |

  Scenario: 3 the tier cards, prices and checkout links are unchanged
    Then move-studio-billing-note-to-policy: the tier cards are:
      | name                        | price   | button        | link                                        |
      | Solo                        | $199/yr | Buy Solo      | https://checkout.example.test/studio/solo   |
      | Team                        | $499/yr | Buy Team      | https://checkout.example.test/studio/team   |
      | Optional Setup / Onboarding | $1,500  | Request Setup | https://checkout.example.test/studio/setup  |
