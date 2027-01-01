# model: none — static page copy with no state, order or concurrency
Feature: The Studio page says provider keys live in the coding agents

  Background:
    Given kogen-dev-clarify-byok-keys: a buyer opens the built Studio page

  Scenario Outline: 1. The <plan> plan says agents use the buyer's own keys or subscriptions
    Then kogen-dev-clarify-byok-keys: the "<plan>" plan lists "Studio calls no model itself; your agents use your own provider keys or subscriptions"
    And kogen-dev-clarify-byok-keys: the "<plan>" plan does not mention "BYOK provider keys"

    Examples:
      | plan |
      | Solo |
      | Team |

  Scenario: 2. Optional Setup verifies the agent-to-Studio connection
    Then kogen-dev-clarify-byok-keys: the "Setup" plan lists "Agent-to-Studio connection verification"
    And kogen-dev-clarify-byok-keys: the "Setup" plan does not mention "BYOK provider connection check"

  Scenario: 3. The licensing prose places Studio alongside the buyer's coding agents
    Then kogen-dev-clarify-byok-keys: the licensing text says "run Kogen Studio alongside your coding agents, which use your own provider keys or subscriptions. Studio calls no model itself and adds no token markup."
