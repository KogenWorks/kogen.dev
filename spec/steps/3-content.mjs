import assert from 'node:assert/strict';
import { cpSync, mkdirSync, readFileSync, readdirSync, rmSync, symlinkSync } from 'node:fs';
import { join } from 'node:path';
import { command, root, site, work, write } from '../lib/world.mjs';
import { decode } from '../lib/html.mjs';
import { records } from '../lib/gherkin.mjs';
import { drafts, fixtures, relatedNotes, tweetId, tweetText } from '../lib/fixtures.mjs';
import { allEntries, dateLabel, published } from '../lib/entries.mjs';

const origin = 'https://kogen.dev';
const collections = ['notes', 'announcements'];
const times = node => node.all('time').map(item => [new Date(item.getAttribute('datetime')).getTime(), item.text]);
const time = value => [new Date(value).getTime(), dateLabel(value)];
const tags = (xml, name) => [...xml.matchAll(new RegExp(`<${name}(?: [^>]*)?>([\\s\\S]*?)</${name}>`, 'g'))].map(match => decode(match[1]));
const data = page => page.all('script').filter(node => node.getAttribute('type') === 'application/ld+json').map(node => JSON.parse(node.textContent));

export default [
  [/^each archive lists its published entries in order$/, async () => {
    const built = await site();
    for (const collection of collections) {
      const items = built.page(`/${collection}/`).one('ol.post-list').all('li');
      const expected = published(collection);
      assert.equal(items.length, expected.length, collection);
      for (const [i, entry] of expected.entries()) {
        assert.equal(items[i].one('h2').text, entry.title);
        assert.deepEqual(times(items[i]), [time(entry.publishedAt)], entry.slug);
        assert.ok(items[i].all('p').some(node => node.text === entry.summary), entry.slug);
        assert.deepEqual([...new Set(items[i].all('a').map(node => node.getAttribute('href')))], [entry.url], entry.slug);
      }
    }
  }],
  [/^every published entry page shows its own details$/, async () => {
    const built = await site();
    for (const entry of allEntries()) {
      const article = built.page(entry.url).querySelector('main article');
      assert.equal(article.one('h1').text, entry.title);
      const line = article.one('.post-meta');
      assert.ok(line.text.startsWith(entry.author), entry.slug);
      assert.deepEqual(times(line), [entry.publishedAt, entry.updatedAt].filter(Boolean).map(time), entry.slug);
      assert.ok(article.text.includes(`Body of ${entry.slug}.`), entry.slug);
      assert.ok(article.all('a.back').some(node => node.getAttribute('href') === `/${entry.collection}/`), entry.slug);
    }
  }],
  [/^every published note lists its closest published notes$/, async () => {
    const built = await site();
    const notes = published('notes');
    const bySlug = new Map(notes.map(note => [note.slug, note]));
    for (const note of notes) {
      const page = built.page(note.url);
      const expected = relatedNotes[note.slug].map(id => bySlug.get(id));
      const sections = page.all('.related-notes');
      if (expected.length === 0) {
        assert.equal(sections.length, 0, note.slug);
        continue;
      }
      assert.equal(sections.length, 1, note.slug);
      assert.equal(sections[0].one('h2').text, 'Related notes', note.slug);
      const links = sections[0].all('li').map(li => {
        const a = li.one('a');
        assert.equal(li.text, a.text, `${note.slug}: unexpected label`);
        return [a.text, a.getAttribute('href')];
      });
      assert.deepEqual(links, expected.map(other => [other.title, other.url]), note.slug);
    }
  }],
  [/^a note without a known topic fails the build$/, async () => {
    const cases = [
      ['unknown topic', 'topics: ["no-such-topic"]\n', /note-d[\s\S]*topics/],
      ['no topic', '', /note-d[\s\S]*topics/],
    ];
    for (const [label, topics, pattern] of cases) {
      const dir = join(work, `topics-${label.replaceAll(' ', '-')}`);
      for (const path of ['src', 'public', 'scripts', 'lib', 'functions', 'astro.config.mjs', 'tsconfig.json', 'package.json', 'agent-site.json']) {
        cpSync(join(root, path), join(dir, path), { recursive: true, dereference: true });
      }
      mkdirSync(join(dir, 'node_modules'));
      for (const entry of readdirSync(join(root, 'node_modules'))) {
        if (!['.astro', '.vite', '.cache'].includes(entry)) symlinkSync(join(root, 'node_modules', entry), join(dir, 'node_modules', entry));
      }
      rmSync(join(dir, 'src/content'), { recursive: true });
      const files = fixtures();
      files['src/content/notes/note-d.md'] = files['src/content/notes/note-d.md'].replace('topics: ["cache"]\n', topics);
      write(dir, files);
      const { code, output } = await command(['node_modules/astro/bin/astro.mjs', 'build'], { cwd: dir });
      assert.notEqual(code, 0, `${label} should fail`);
      assert.match(output, pattern, `${label} error message`);
    }
  }],
  [/^every published note carries matching BlogPosting data$/, async () => {
    const built = await site();
    const publisher = JSON.parse(readFileSync(join(root, 'agent-site.json'), 'utf8')).organization;
    for (const note of published('notes')) {
      const blocks = data(built.page(note.url)).filter(block => block['@type'] === 'BlogPosting');
      assert.equal(blocks.length, 1, note.slug);
      const [block] = blocks;
      const url = origin + note.url;
      assert.deepEqual(
        [block.headline, block.description, block.url, block.mainEntityOfPage, block.image, Date.parse(block.datePublished), Date.parse(block.dateModified), block.author.name],
        [note.title, note.summary, url, url, `${origin}/notes/social/${note.slug}.png`, Date.parse(note.publishedAt), Date.parse(note.updatedAt ?? note.publishedAt), note.author], note.slug);
      assert.deepEqual([block.publisher['@id'], block.publisher.name, block.publisher.url], [publisher['@id'], publisher.name, publisher.url]);
    }
  }],
  [/^no production file mentions a draft$/, async () => {
    const built = await site();
    const secrets = Object.values(drafts).flat().flatMap(draft => [draft.slug, draft.title, draft.summary]);
    for (const file of built.files) {
      const text = built.read(file);
      for (const secret of secrets) assert.ok(!file.includes(secret) && !text.includes(secret), `${file} mentions ${secret}`);
    }
  }],
  [/^the preview build shows drafts only on their pages and archives$/, async () => {
    const built = await site('preview');
    for (const collection of collections) {
      const items = built.page(`/${collection}/`).one('ol.post-list').all('li');
      for (const draft of drafts[collection]) {
        const url = `/${collection}/${draft.publishedAt ?? 'drafts'}/${draft.slug}/`;
        const item = items.find(node => node.one('h2').text === draft.title);
        assert.ok(item, `archive lists ${draft.slug}`);
        assert.match(item.one('.post-meta').text, /draft/i, draft.slug);
        const page = built.page(url);
        assert.equal(page.querySelector('main article').one('h1').text, draft.title);
        assert.match(page.querySelector('main article').one('.post-meta').text, /draft/i, draft.slug);
        assert.ok(built.has(`${collection}/social/${draft.slug}.png`), draft.slug);
        for (const text of [built.read('index.html'), built.read('rss.xml'), built.read('sitemap.xml')]) assert.ok(!text.includes(draft.slug), draft.slug);
      }
    }
  }],
  [/^the RSS feed lists every published entry$/, async () => {
    const xml = (await site()).read('rss.xml');
    const expected = allEntries().sort((a, b) => new Date(b.publishedAt) - new Date(a.publishedAt));
    const found = [...xml.matchAll(/<item>([\s\S]*?)<\/item>/g)].map(match => {
      assert.doesNotMatch(match[1].replace(/<\/?(?:title|description|pubDate|link|guid)>/g, ''), /<|&(?!(?:amp|lt|gt|quot|apos|#\d+|#x[0-9a-fA-F]+);)/);
      const field = name => tags(match[1], name).join();
      return { title: field('title'), summary: field('description'), at: Date.parse(field('pubDate')), link: field('link'), guid: field('guid') };
    });
    assert.deepEqual(found.map(item => item.at), expected.map(entry => Date.parse(entry.publishedAt)));
    const byLink = (a, b) => a.link.localeCompare(b.link);
    assert.deepEqual(found.sort(byLink), expected.map(entry => ({ title: entry.title, summary: entry.summary, at: Date.parse(entry.publishedAt), link: origin + entry.url, guid: origin + entry.url })).sort(byLink));
  }],
  [/^the sitemap lists exactly these pages and every published entry$/, async (context, match, rows) => {
    const xml = (await site()).read('sitemap.xml');
    const found = tags(xml, '(?:\\w+:)?url').map(url => [tags(url, '(?:\\w+:)?loc').join(), tags(url, '(?:\\w+:)?lastmod').join()]);
    const expected = [...records(rows).map(row => [origin + row.path, '']), ...allEntries().map(entry => [origin + entry.url, (entry.updatedAt ?? entry.publishedAt).slice(0, 10)])];
    assert.deepEqual(found.sort(), expected.sort());
  }],
  [/^every embedded post in the repository content is saved$/, () => {
    const saved = JSON.parse(readFileSync(join(root, 'src/data/tweets.json'), 'utf8'));
    for (const file of readdirSync(join(root, 'src/content'), { recursive: true }).filter(name => name.endsWith('.mdx'))) {
      for (const [, id] of readFileSync(join(root, 'src/content', file), 'utf8').matchAll(/<Tweet\s[^>]*?id=["'](\d+)["']/g)) {
        assert.ok(saved[id]?.text !== undefined, `${file}: ${id} is not saved`);
      }
    }
  }],
  [/^a saved post is rendered from the file$/, async () => {
    const entry = published('announcements').find(item => item.slug === 'news-tie-b');
    const article = (await site()).page(entry.url).querySelector('main article');
    assert.ok(article.text.includes(tweetText));
    assert.ok(article.all('a').some(node => node.getAttribute('href').includes(`/status/${tweetId}`)));
  }],
];
