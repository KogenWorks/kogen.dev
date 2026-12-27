Feature: Build checks

  Scenario: CHCK-1 all checks run
    Then the build script runs the checks before the site build
    And a clean project passes all checks
    And a project with one mistake per check reports every check
      | check                |
      | check-redirects      |
      | check-providers      |
      | check-agent-site     |
      | check-images         |
      | check-tweets         |
      | check-mdx-imports    |
      | check-internal-links |
      | check-social-titles  |
      | check-content        |

  Scenario: CHCK-2 article fields
    Then "check-content" stops on each of these front matter changes
      | field       | replacement |
      | title       | |
      | title       | title: "" |
      | title       | title: "  " |
      | summary     | |
      | summary     | summary: '' |
      | author      | |
      | author      | author: " " |
      | status      | status: hidden |
      | publishedAt | |
      | publishedAt | publishedAt: soon |
      | updatedAt   | updatedAt: later |
      | updatedAt   | updatedAt: 2019-12-31 |
    And "check-content" accepts each of these front matter changes
      | field       | replacement |
      | status      | status: draft |
      | status      | |
      | updatedAt   | updatedAt: 2020-01-01 |
      | updatedAt   | updatedAt: 2020-02-01 |

  Scenario: CHCK-3 YAML traps
    Then "check-content" stops on each of these front matter changes
      | field   | replacement |
      | title   | title: One: two |
      | summary | summary: One: two |
      | author  | author: One: two |
      | title   | title: true |
      | title   | title: False |
      | summary | summary: TRUE |
      | author  | author: null |
      | title   | title: ~ |
      | title   | title: 42 |
      | title   | title: +5 |
      | title   | title: 12. |
      | title   | title: .5 |
      | summary | summary: -3.5 |
      | title   | title: 1e3 |
      | author  | author: 0x1F |
      | title   | title: 0o7 |
      | title   | title: .inf |
      | title   | title: .nan |
      | title   | title: [draft] |
      | summary | summary: [] |
      | title   | title: {draft} |
      | author  | author: {} |
      | title   | title: true # note |
      | title   | title: Twice\ntitle: Twice |
      | extra   | extra: a\nextra: b |
      | extra   | my key: a\nmy key: b |
      | extra   | publishedAt : 2020-01-01 |
    And "check-content" accepts each of these front matter changes
      | field   | replacement |
      | title   | title: "One: two" |
      | summary | summary: 'true' |
      | author  | author: "[draft]" |
      | title   | title: One:two |
      | title   | title: Plain # note: here |
      | extra   | extra: a\nother: b |

  Scenario: CHCK-4 file names
    Then an article in a subfolder stops the build
    And two articles with one name stop the build

  Scenario: CHCK-5 long titles
    Then "check-social-titles" stops on each of these front matter changes
      | field | replacement |
      | title | title: aaaaaaaaaa bbbbbbbbbbb cccccccccccccccccccc d |
      | title | title: "aaaaaaaaaa bbbbbbbbbbb cccccccccccccccccccc d" |
      | title | title: 'aaaaaaaaaa bbbbbbbbbbb cccccccccccccccccccc d' |
      | title | title: >\n  aaaaaaaaaa bbbbbbbbbbb\n  cccccccccccccccccccc d |
      | title | title: >-\n  aaaaaaaaaa bbbbbbbbbbb\n  cccccccccccccccccccc d |
      | title | title: \|\n  aaaaaaaaaa bbbbbbbbbbb\n  cccccccccccccccccccc d |
      | title | title: \|-\n  aaaaaaaaaa bbbbbbbbbbb\n  cccccccccccccccccccc d |
    And "check-social-titles" accepts each of these front matter changes
      | field | replacement |
      | title | title: aaaaaaaaaa bbbbbbbbbbb cccccccccccccccccccc |
      | title | title: aaaaaaaaaa bbbbbbbbbb aaaaaaaaaa bbbbbbbbbb aaaaaaaaaa bbbbbbbbbb |
      | title | title: >-\n  aaaaaaaaaa bbbbbbbbbbb\n  cccccccccccccccccccc |
      | title | title: short # aaaaaaaaaaaaaaaaaaaa aaaaaaaaaaaaaaaaaaaa aaaaaaaaaaaaaaaaaaaa |

  Scenario: CHCK-6 internal links
    Then "check-internal-links" stops on each of these bodies
      | body |
      | [a](/notes/2020-01-01/none/) |
      | [a](/announcements/2020-01-02/none/) |
      | [a](/notes/2020-01-02/target/) |
      | [a](/announcements/2020-01-01/target/) |
      | [a](/notes/2020-01-01/none) |
      | [a](/notes/2020-01-01/none/?q=1) |
      | [a](/notes/2020-01-01/none?q=1) |
      | [a](/notes/2020-01-01/none/#part) |
      | [a](</notes/2020-01-01/none/>) |
      | [a](/notes/2020-01-01/none/ "Title") |
      | [a](/notes/2020-01-01/none/ 'Title') |
      | Text [a](/notes/2020-01-01/target/) and [b](/notes/2020-01-01/none/). |
    And "check-internal-links" accepts each of these bodies
      | body |
      | [a](/notes/2020-01-01/target/) |
      | [a](/announcements/2020-01-02/target) |
      | [a](/notes/2020-01-01/target/?q=1#part) |
      | [a](</announcements/2020-01-02/target/> "Title") |
      | [a](https://example.com/notes/2020-01-01/none/) |
      | [a](/notes/) |

  Scenario: CHCK-7 images
    Then "check-images" stops on each of these bodies
      | body |
      | ![a](/pics/none.png) |
      | ![a](/pics/none.gif) |
      | ![a](/pics/none.svg) |
      | ![a](/pics/none.jpg) |
      | ![a](/pics/none.jpeg) |
      | ![a](/pics/none.webp) |
      | ![a](/pics/none.PNG) |
      | ![a](/pics/none.Jpg "Title") |
      | ![a](/pics/none.png 'Title') |
      | <img src="/pics/none.png"> |
      | <img alt="a" src='/pics/none.webp' /> |
      | <IMG SRC="/pics/none.SVG"> |
    And "check-images" accepts each of these bodies
      | body |
      | ![a](/pics/ok.png) |
      | <img src="/pics/ok.png"> |
      | ![a](https://example.com/none.png) |
      | [a](/pics/none.png) |

  Scenario: CHCK-8 MDX imports
    Then "check-mdx-imports" stops on each of these bodies
      | body |
      | import './none.css' |
      | import "../none.css" |
      | import Thing from './none.js' |
      | import { a, b } from './none.js' |
      | import {\n  a,\n  b,\n} from './none.js' |
      | import * as all from "./none.js" |
      | import Thing, { a } from './none.js' |
      | import Thing from './' |
      | ```\nexample\n```\nimport './none.css' |
      | <!-- note -->\nimport './none.css' |
    And "check-mdx-imports" accepts each of these bodies
      | body |
      | import './helper.js' |
      | import Tweet from 'astro-tweet' |
      | ```\nimport './none.css'\n``` |
      | ~~~js\nimport './none.css'\n~~~ |
      | {/*\nimport './none.css'\n*/} |
      | <!--\nimport './none.css'\n--> |

  Scenario: CHCK-9 Tweet tags
    Then "check-tweets" stops on each of these bodies
      | body |
      | <Tweet id="1" /> |
      | import Tweet from 'astro-tweet'\n\n<Tweet /> |
      | import Tweet from 'astro-tweet'\n\n<Tweet id={123} /> |
      | import Tweet from 'astro-tweet'\n\n<Tweet id="abc" /> |
      | import Tweet from 'astro-tweet'\n\n<Tweet id="12a" /> |
      | import Tweet from 'astro-tweet'\n\n<Tweet id="" /> |
      | import Tweet from 'astro-tweet'\n\n<Tweet id=123 /> |
      | import Tweet from 'astro-tweet'\n\n<Tweet title="a id='1'" /> |
      | import Tweet from 'astro-tweet'\n\n<Tweet id="1" />\n\n<Tweet id="x" /> |
    And "check-tweets" accepts each of these bodies
      | body |
      | import Tweet from 'astro-tweet'\n\n<Tweet id="1" /> |
      | import Tweet from "astro-tweet"\n\n<Tweet\n  id='2'\n/> |

  Scenario: CHCK-10 redirect list
    Then these redirect lists stop the build
      | list |
      | [] |
      | null |
      | not json |
      | {"/notes/old/": "/notes/2020-01-01/target/"} |
      | {"/learn/2019-01-01/old/": "/notes/2020-01-01/target/"} |
      | {"/notes/2019-01-01/old/": "/notes/2020-01-01/target"} |
      | {"/notes/2019-01-01/old/": "https://example.com/"} |
      | {"/notes/2019-01-01/old/": 1} |
      | {"/notes/2020-05-05/draft/": "/notes/2020-05-05/draft/"} |
      | {"/notes/2019-01-01/old/": "/announcements/2020-01-02/target/"} |
      | {"/notes/2020-01-01/target/": "/notes/2020-03-03/second/"} |
      | {"/announcements/2020-01-02/target/": "/announcements/2020-03-04/second/"} |
      | {"/notes/2019-01-01/old/": "/notes/2020-01-01/none/"} |
      | {"/notes/2019-01-01/old/": "/notes/2020-01-09/target/"} |
      | {"/notes/2019-01-01/old/": "/notes/2020-01-01/undated/"} |
      | {"/notes/2019-01-01/old/": "/notes/2020-05-05/draft/", "/notes/2020-05-05/draft/": "/notes/2020-01-01/target/"} |
    And these redirect lists pass
      | list |
      | {} |
      | {"/notes/2019-01-01/old/": "/notes/2020-01-01/target/"} |
      | {"/announcements/2019-01-01/old/": "/announcements/2020-01-02/target/"} |
      | {"/notes/2019-01-01/target/": "/notes/2020-03-03/second/"} |

  Scenario: CHCK-11 provider data
    Then these provider data changes stop the build
      | field | value |
      | names | ["one"] |
      | names | ["one", "two", "three"] |
      | names | ["one", "two", "two"] |
      | providers.2 | (copy) |
      | providers.0.account | "  " |
      | providers.0.kind | "" |
      | providers.0.instructions | "text" |
      | providers.0.instructions.label | "" |
      | providers.0.instructions.href | "" |
      | providers.0.instructions.href | "http://example.com/" |
      | providers.0.instructions.href | "//example.com/" |
      | providers.0.instructions.href | "setup.html" |
      | providers.0.instructions.href | "https://" |
      | providers.0.roles.shape | (delete) |
      | providers.0.roles.build | (delete) |
      | providers.0.roles.review | (delete) |
      | providers.0.roles.shape.state | "tested" |
      | providers.0.roles.shape.evidence | "https://example.com/" |
      | providers.0.roles.shape.model | "" |
      | providers.0.roles.shape.effort | (delete) |
      | providers.0.roles.shape.record | (delete) |
      | providers.0.roles.build.model | (delete) |
      | providers.0.roles.build.effort | " " |
      | providers.0.roles.build.date | (delete) |
      | providers.0.roles.build.date | "2020-02-30" |
      | providers.0.roles.build.date | "1 May 2020" |
    And these provider data changes pass
      | field | value |
      | providers.0.instructions.href | "https://example.com/setup" |
      | providers.0.roles.review.model | (delete) |

  Scenario: CHCK-12 site identity
    Then these site identity changes stop the build
      | field | value |
      | (file) | [] |
      | (file) | null |
      | (file) | "text" |
      | (file) | {broken |
      | origin | (delete) |
      | origin | "http://kogen.dev" |
      | origin | "https://kogen.dev/" |
      | origin | "kogen.dev" |
      | name | "" |
      | name | (delete) |
      | description | "  " |
      | description | 5 |
      | whenToUse | "" |
      | whenToUse | (delete) |
