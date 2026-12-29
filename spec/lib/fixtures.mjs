const entry = (fields, body = 'Body text.') => `---\n${Object.entries(fields).map(([key, value]) => `${key}: ${Array.isArray(value) ? JSON.stringify(value) : value}`).join('\n')}\n---\n\n${body}\n`;
const quote = value => JSON.stringify(value);

export const code = '  first line\n    indented line\n\n  last <line> & "end"';
export const tweetId = '1000000000000000001';
export const tweetText = 'A cached fixture post about spec checks';

const published = (slug, date, extra = {}) => ({
  slug,
  title: extra.title ?? `Title of ${slug}`,
  summary: extra.summary ?? `Summary of ${slug}`,
  author: extra.author ?? `Author of ${slug}`,
  publishedAt: date,
  ...extra,
});

export const entries = {
  notes: [
    published('note-tie-a', '2020-03-01', { title: 'Alpha & <one> "two"', summary: 'Sum & <angle> "quoted"', topics: ['cache'] }),
    published('note-tie-b', '2020-03-01', { topics: ['cache', 'checks'] }),
    published('note-late', '2020-02-10T23:30:00Z', { updatedAt: '2020-04-05T23:30:00Z', topics: ['cache'] }),
    published('note-d', '2020-01-05', { topics: ['cache'] }),
    published('note-e', '2020-01-04', { topics: ['checks'] }),
    published('note-f', '2020-01-03', { topics: ['harness'] }),
    published('note-code', '2020-01-02', { topics: ['unattended'] }),
  ],
  announcements: [
    published('news-tie-a', '2020-03-02', { title: 'Release & <notes> "now"', summary: 'News & <angle> "quoted"' }),
    published('news-tie-b', '2020-03-02'),
    published('news-late', '2020-02-11T23:30:00Z', { updatedAt: '2020-04-06T23:30:00Z' }),
  ],
};

const noteLinks = { 'note-tie-a': '/notes/2020-01-03/note-f/', 'note-late': '/notes/2020-01-05/note-d/' };

export const relatedNotes = {
  'note-tie-a': ['note-tie-b', 'note-late', 'note-d'],
  'note-tie-b': ['note-tie-a', 'note-late', 'note-d'],
  'note-late': ['note-d', 'note-tie-a', 'note-tie-b'],
  'note-d': ['note-late', 'note-tie-a', 'note-tie-b'],
  'note-e': ['note-tie-b'],
  'note-f': ['note-tie-a'],
  'note-code': [],
};

export const drafts = {
  notes: [{ slug: 'secret-undated-note', topics: ['cache'] }, { slug: 'secret-dated-note', publishedAt: '2030-01-01', topics: ['cache'] }],
  announcements: [{ slug: 'secret-undated-news' }, { slug: 'secret-dated-news', publishedAt: '2030-01-02' }],
};
for (const list of Object.values(drafts)) {
  for (const draft of list) Object.assign(draft, { title: `Hidden ${draft.slug}`, summary: `Concealed ${draft.slug}`, author: 'Hidden Writer' });
}

const roles = prefix => Object.fromEntries(['shape', 'build', 'review'].map((role, i) => {
  const state = ['role verified', 'connection tested', 'configurable'][(i + prefix) % 3];
  return [role, { state, model: `model-${prefix}-${role}`, effort: `effort-${prefix}-${role}`, date: `2020-0${prefix + 1}-0${i + 1}`, record: 'record' }];
}));

export const providers = [0, 1, 2].map(i => ({
  name: ['zulu', 'alpha', 'mike'][i],
  account: `Account ${i} & key`,
  kind: `kind ${i}`,
  instructions: { label: `Setup ${i}`, href: `/get-started/#setup-${i}` },
  roles: roles(i),
}));

export const redirects = {
  '/notes/2019-05-06/old-note/': '/notes/2020-01-05/note-d/',
  '/announcements/2019-05-07/old-news/': '/announcements/2020-03-02/news-tie-b/',
};

const cachedTweet = {
  __typename: 'Tweet', id_str: tweetId, lang: 'en', created_at: '2020-01-01T00:00:00.000Z', text: tweetText,
  display_text_range: [0, tweetText.length], entities: { hashtags: [], user_mentions: [], urls: [], symbols: [] },
  user: { id_str: '1', name: 'Fixture', screen_name: 'fixture', profile_image_url_https: 'https://pbs.twimg.com/x.png', profile_image_shape: 'Circle', verified: false, is_blue_verified: false },
  edit_control: { edit_tweet_ids: [tweetId], editable_until_msecs: '0', is_edit_eligible: false, edits_remaining: '0' },
  isEdited: false, isStaleEdit: false, favorite_count: 0, conversation_count: 0, news_action_type: 'conversation',
};

export function fixtures() {
  const files = {
    'src/data/providers.json': JSON.stringify({ providers }),
    'src/data/tweets.json': JSON.stringify({ [tweetId]: cachedTweet }),
    'lib/article-redirects.json': JSON.stringify(redirects),
  };
  for (const [collection, list] of Object.entries(entries)) {
    for (const item of list) {
      const { slug, title, summary, author, ...dates } = item;
      let body = `Body of ${slug}.`;
      let extension = 'md';
      if (noteLinks[slug]) body += `\n\n[Another note](${noteLinks[slug]})`;
      if (slug === 'note-code') body += `\n\n\`\`\`text\n${code}\n\`\`\``;
      if (slug === 'news-tie-b') {
        extension = 'mdx';
        body = `import Tweet from 'astro-tweet';\n\nBody of ${slug}.\n\n<Tweet id="${tweetId}" />`;
      }
      files[`src/content/${collection}/${slug}.${extension}`] = entry({ title: quote(title), summary: quote(summary), author: quote(author), status: 'published', ...dates }, body);
    }
    for (const { slug, title, summary, author, publishedAt, topics } of drafts[collection]) {
      files[`src/content/${collection}/${slug}.md`] = entry({ title, summary, author, ...(topics ? { topics } : {}), ...(publishedAt ? { status: 'draft', publishedAt } : {}) });
    }
  }
  return files;
}

const checkout = values => Object.fromEntries(['FOUNDING', 'SOLO', 'TEAM', 'SETUP'].map((tier, i) => [`PUBLIC_STUDIO_CHECKOUT_${tier}_URL`, values[i]]));
export const checkoutValues = ['  https://pay.example/founding  ', 'https://pay.example/solo', '\thttp://pay.example/team', 'https://pay.example/setup '];
export const sha = '0123456789abcdef0123456789abcdef01234567';

export const variants = {
  production: { env: { TZ: 'Pacific/Kiritimati' }, generate: true },
  preview: { env: { TZ: 'Pacific/Pago_Pago', KOGEN_INCLUDE_DRAFTS: 'true', CF_PAGES_COMMIT_SHA: sha, ...checkout(checkoutValues) } },
  blank: { env: { CF_PAGES_COMMIT_SHA: '', ...checkout(['', '   ', '\t \n', ' ']) } },
};
