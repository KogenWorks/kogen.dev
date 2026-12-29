Feature: Pages

  Scenario: PAGE-1 published pages and their head
    Then the published pages are these and one per published entry
      | path            |
      | /               |
      | /get-started/   |
      | /learn/         |
      | /origins/       |
      | /providers/     |
      | /notes/         |
      | /announcements/ |
      | /studio/        |
      | /about/         |
      | /contact/       |
      | /privacy/       |
      | /terms/         |
    And every published page has a complete head

  Scenario: PAGE-2 social cards
    Then every published page shares its own 1200 by 630 card

  Scenario: PAGE-3 header and footer
    Then every published page has the header links
      | label         | href            |
      | Get started   | /get-started/   |
      | Learn         | /learn/         |
      | How it works  | /#how-it-works  |
      | Notes         | /notes/         |
      | Announcements | /announcements/ |
      | Origins       | /origins/       |
      | Studio        | /studio/        |
    And every published page has the footer links, with "Commercial license" in place of the license link on /studio/ and /terms/
      | label               | href                                       |
      | almir@optimum.ba    | mailto:almir@optimum.ba                    |
      | Bench               | https://bench.kogen.dev                    |
      | About               | /about/                                    |
      | Contact             | /contact/                                  |
      | Privacy             | /privacy/                                  |
      | Terms               | /terms/                                    |
      | Studio              | /studio/                                   |
      |                     | https://www.apache.org/licenses/LICENSE-2.0 |

  Scenario: PAGE-4 copy button
    Then every article code block and the homepage start prompt copy their own code

  Scenario: PAGE-5 build stamp
    Then the build stamp is "local" when the commit variable is unset
    And the build stamp is "local" when the commit variable is empty
    And the build stamp is the commit variable when it is set

  Scenario: PAGE-6 analytics
    Then these pages load no analytics
      | page      |
      | /about/   |
      | /contact/ |
      | /privacy/ |
      | /terms/   |
      | /404.html |
    And every other page loads Plausible only on these hosts
      | host          | loads |
      | kogen.dev     | yes   |
      | www.kogen.dev | yes   |
      | localhost     | no    |
      | 127.0.0.1     | no    |
      | kogen.pages.dev | no  |
      | app.kogen.dev | no    |
      | kogen.dev.example.com | no |

  Scenario: PAGE-7 not found page
    Then the 404 page is not indexed and links home

  Scenario: PAGE-8 latest notes
    Then the homepage lists the five newest published notes

  Scenario: PAGE-9 provider table
    Then /providers/ shows every provider entry in file order

  Scenario: PAGE-10 contact address
    Then the main content of these pages links "mailto:almir@optimum.ba"
      | page      |
      | /contact/ |
      | /privacy/ |

  Scenario: PAGE-11 course link
    Then the main content of these pages links "https://vibecodingforadults.com/"
      | page    |
      | /learn/ |
