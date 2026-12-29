Feature: Notes and announcements

  Scenario: CONT-1 archives
    Then each archive lists its published entries in order

  Scenario: CONT-2 entry pages
    Then every published entry page shows its own details

  Scenario: CONT-3 related notes
    Then every published note lists its closest published notes
    And a note without a known topic fails the build

  Scenario: CONT-4 note structured data
    Then every published note carries matching BlogPosting data

  Scenario: CONT-5 drafts stay private
    Then no production file mentions a draft

  Scenario: CONT-6 draft preview
    Then the preview build shows drafts only on their pages and archives

  Scenario: CONT-7 RSS
    Then the RSS feed lists every published entry

  Scenario: CONT-8 sitemap
    Then the sitemap lists exactly these pages and every published entry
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

  Scenario: CONT-9 embedded posts
    Then every embedded post in the repository content is saved
    And a saved post is rendered from the file
