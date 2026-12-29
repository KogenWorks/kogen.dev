Feature: Agents, redirects and Markdown

  Scenario: AGNT-1 Markdown files
    Then every published page has matching Markdown files

  Scenario: AGNT-2 code in Markdown
    Then every code block survives in the Markdown file

  Scenario: AGNT-3 agent guide
    Then /llms.txt links these addresses
      | path        |
      | /index.md   |
      | /about/     |
      | /contact/   |
      | /privacy/   |
      | /providers/ |
      | /studio/    |
      | /sitemap.xml |

  Scenario: AGNT-4 static headers
    Then _headers holds these rules
      | path                | header                                           |
      | /*.md               | Content-Type: text/markdown; charset=utf-8       |
      | /*.md               | Link: <https://kogen.dev/:splat/>; rel="canonical" |
      | /index.md           | ! Link                                           |
      | /index.md           | Link: <https://kogen.dev/>; rel="canonical"      |
      | /providers/index.md | ! Link                                           |
      | /providers/index.md | Link: <https://kogen.dev/providers/>; rel="canonical" |
      | /agent-content/*    | X-Robots-Tag: noindex                            |

  Scenario: AGNT-5 moved articles
    Then old article addresses redirect for these methods
      | method |
      | GET    |
      | HEAD   |
      | POST   |
      | PUT    |
    And other addresses are not redirected
      | path                          |
      | /                             |
      | /notes/                       |
      | /notes/2019-05-06/old-note-2/ |
      | /notes/2020-01-05/note-d/     |

  Scenario: AGNT-6 moved files
    Then _redirects moves every form of each old article

  Scenario: AGNT-7 function routes
    Then page and old article addresses reach the function

  Scenario: AGNT-8 choosing Markdown
    Then these Accept headers get these formats
      | accept | format |
      | (none) | html |
      | | html |
      | text/markdown | markdown |
      | text/html | html |
      | application/json | html |
      | */* | html |
      | text/* | html |
      | text/markdown, text/html | markdown |
      | text/markdown, */* | markdown |
      | text/markdown;q=0.5, */*;q=0.5 | markdown |
      | text/markdown;q=0.5, text/* ;q=0.5 | markdown |
      | text/markdown;q=0.5, text/html | html |
      | text/markdown, text/html;q=0.9 | markdown |
      | text/markdown;q=0 | html |
      | text/markdown;q=0, text/html;q=0 | html |
      | text/*, text/html;q=0 | markdown |
      | TEXT/Markdown | markdown |
      | TEXT/MARKDOWN;Q=0.5, Text/HTML;Q=0.4 | markdown |
      | text/markdown;charset=utf-8;q=0.1, text/html | html |
      | text/markdown;charset=utf-8;q=0.9, text/html;level=1;q=0.5 | markdown |
      | text/markdown, text/html;level=1;q=0.5 | markdown |
      | text/markdown;q=0.9, text/markdown;q=0.1, text/html;q=0.5 | markdown |
      | text/html;q=0.9, text/html;q=0.1, text/markdown;q=0.5 | html |
      | text/*;q=0.9, text/html;q=0.1, text/markdown;q=0.5 | markdown |
      | */*;q=1, text/html;q=0.1, text/markdown;q=0.5 | markdown |
      | text/*;q=0.1, */*;q=1, text/markdown;q=0.5 | markdown |
      | text/html;q=0.5, text/*;q=0.1, */*;q=1, text/markdown;q=0.4 | html |
      | */*;q=1, text/markdown;q=0.5 | html |
      | text/*;q=0.9, */*;q=0.1, text/markdown;q=0.5 | html |
      | text/markdown;q=2, text/html;q=0.1 | html |
      | text/markdown;q=-1 | html |
      | text/markdown;q=abc, text/html;q=0.1 | html |
      | text/markdown;q=0.5, text/html;q=2 | markdown |
      | text/markdown ; q=0.8 , text/html ; q=0.7 | markdown |

  Scenario: AGNT-9 HTML answers
    Then HTML answers for these addresses carry the discovery headers
      | path      | markdown file |
      | /         | /index.md     |
      | /about/   | /about.md     |
      | /a/b      | /a/b.md       |
      | /old.html | /old.md       |

  Scenario: AGNT-10 Markdown answers
    Then Markdown answers for these addresses serve these files
      | path          | file                        |
      | /             | /agent-content/index.md     |
      | /about/       | /agent-content/about.md     |
      | /a/b?x=1      | /agent-content/a/b.md       |
      | /old.html     | /agent-content/old.md       |

  Scenario: AGNT-11 missing pages
    Then a missing page answers in Markdown for GET and HEAD

  Scenario: AGNT-12 missing Markdown
    Then these Markdown file answers give a 503
      | status | type                |
      | 404    | text/markdown       |
      | 500    | text/markdown       |
      | 200    | text/html           |
      | 200    | (none)              |

  Scenario: AGNT-13 failed answers
    Then missing pages and missing Markdown answer with clean Markdown headers

  Scenario: AGNT-14 everything else
    Then these requests pass through unchanged
      | method  | type             |
      | POST    | text/html        |
      | PUT     | text/html        |
      | DELETE  | text/html        |
      | OPTIONS | text/html        |
      | GET     | image/png        |
      | HEAD    | application/json |
      | GET     | text/plain       |
      | GET     | (none)           |

  Scenario: AGNT-15 crawler rules
    Then robots.txt allows these crawlers and names "https://kogen.dev/sitemap.xml"
      | crawler         |
      | *               |
      | OAI-SearchBot   |
      | GPTBot          |
      | Google-Extended |
      | ClaudeBot       |

  Scenario: AGNT-16 security headers
    Then _headers gives every address these security headers
      | header                    | directive                                                          |
      | Strict-Transport-Security | max-age=31536000; includeSubDomains |
      | Content-Security-Policy   | frame-ancestors 'none' |

  Scenario: AGNT-17 HTML requests keep their conditions
    Then requests for HTML keep their conditional headers
      | accept           |
      | (none)           |
      | text/html        |
      | */*              |
      | text/markdown;q=0 |

  Scenario: AGNT-18 security contact
    Then /.well-known/security.txt holds exactly these lines
      | line                                |
      | Contact: mailto:almir@optimum.ba    |
      | Expires: 2027-12-31T23:59:59Z       |
      | Preferred-Languages: en             |
