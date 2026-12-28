Feature: Studio page

  Scenario: STUD-1 prices
    Then the /studio/ cards show these prices and no other dollar amount
      | card  | price   |
      | solo  | $199/yr |
      | team  | $499/yr |
      | setup | $1,500  |

  Scenario: STUD-2 seats and refunds
    Then /studio/ says these sentences
      | sentence |
      | Up to 5 seats per workspace. Need more? Email almir@optimum.ba. |
      | All sales are final. No refunds once your license key is issued. |

  Scenario: STUD-3 license addresses
    Then the license delivery text and record on /studio/ name
      | address |
      | licenses@kogen.dev |
      | almir@optimum.ba |

  Scenario: STUD-4 configured checkout links
    Then configured checkout variables become the card links
      | card  |
      | solo  |
      | team  |
      | setup |

  Scenario: STUD-5 mail fallback
    Then unset or blank checkout variables give each card a mail link to "almir@optimum.ba"

  Scenario: STUD-6 founding offer and fallback
    Then /studio/ shows the founding offer only when fulfillment reports available
      | case        |
      | open        |
      | closed      |
      | unreachable |
      | timeout     |
      | non-200     |
      | invalid     |

  Scenario: STUD-7 live Buy Solo resolution
    Then clicking Buy Solo resolves founding availability live

  Scenario: STUD-8 how a buyer gets Studio
    Then the license delivery text on /studio/ says how to get the program

  Scenario: STUD-9 requirements
    Then /studio/ says these sentences
      | sentence |
      | Requirements: macOS 15 or later on Apple silicon, or Linux x86_64 with glibc 2.39 or later; PostgreSQL 18; used from a coding agent over MCP or from the command line. |
