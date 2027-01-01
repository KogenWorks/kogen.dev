# model: none — two one-shot commands with no state, order or concurrency
Feature: Repair main c1cb00a5 spec check for Bench link

  Scenario: 1 the production build passes
    When repair-main-c1cb00a5-2: I run "npm run build"
    Then repair-main-c1cb00a5-2: the command succeeds

  Scenario: 2 the spec check passes
    When repair-main-c1cb00a5-2: I run "sh spec/check.sh"
    Then repair-main-c1cb00a5-2: the command succeeds
