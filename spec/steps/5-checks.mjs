import assert from 'node:assert/strict';
import { cpSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { command, root, scratch, write } from '../lib/world.mjs';
import { records } from '../lib/gherkin.mjs';

const script = (name, args, cwd) => command([join(root, `scripts/${name}.mjs`), ...args], { cwd });
const collections = ['notes', 'announcements'];
const extensions = ['md', 'mdx'];
const base = { title: 'title: A title', summary: 'summary: A summary', author: 'author: An author', status: 'status: published', publishedAt: 'publishedAt: 2020-01-01' };
const article = (fields, body = 'Text.') => `---\n${Object.values(fields).filter(Boolean).join('\n')}\n---\n\n${body}\n`;
const targets = {
  'content/notes/target.md': article(base),
  'content/announcements/target.md': article({ ...base, publishedAt: 'publishedAt: 2020-01-02' }),
  'content/notes/second.md': article({ ...base, publishedAt: 'publishedAt: 2020-03-03' }),
  'content/announcements/second.md': article({ ...base, publishedAt: 'publishedAt: 2020-03-04' }),
  'content/notes/draft.md': article({ ...base, status: 'status: draft', publishedAt: 'publishedAt: 2020-05-05' }),
  'content/notes/undated.md': article({ ...base, status: 'status: draft', publishedAt: '' }),
};
const publicFiles = Object.fromEntries(['brand/kogen-kit-black.svg', 'brand/kogen-wordmark-black.svg', 'favicon.svg', 'og.png', 'pics/ok.png'].map(path => [`public/${path}`, 'x']));
const unescape = value => value.replaceAll('\\n', '\n');

const inputs = {
  'front matter changes': row => article({ ...base, [row.field]: unescape(row.replacement) }),
  bodies: row => article(base, unescape(row.body)),
};

async function checkArticles(name, kind, rows, stops) {
  const cases = records(rows);
  const files = {};
  const paths = [];
  const needsMdx = ['check-mdx-imports', 'check-tweets'].includes(name);
  for (const [i, row] of cases.entries()) {
    for (const collection of collections) {
      for (const extension of needsMdx ? ['mdx'] : extensions) {
        const path = `content/${collection}/case-${i}-${extension}.${extension}`;
        files[path] = inputs[kind](row);
        paths.push([path, row]);
      }
    }
    for (const collection of collections) files[`content/${collection}/helper.js`] = '';
  }
  const dir = scratch({ ...targets, ...publicFiles, ...files });
  const args = name === 'check-images' ? ['content', 'public'] : ['content'];
  const { code, output } = await script(name, args, dir);
  const named = path => output.includes(path);
  if (stops) {
    assert.notEqual(code, 0, output);
    for (const [path, row] of paths) assert.ok(named(path), `${path} passed: ${JSON.stringify(row)}`);
    for (const collection of collections) {
      const only = paths.find(([path]) => path.startsWith(`content/${collection}/`));
      const alone = scratch({ ...targets, ...publicFiles, [only[0]]: files[only[0]], [`content/${collection}/helper.js`]: '' });
      assert.notEqual((await script(name, args, alone)).code, 0, `${only[0]} alone`);
    }
  } else {
    assert.equal(code, 0, output);
  }
}

async function eachList(rows, stops) {
  await Promise.all(records(rows).map(async ({ list }) => {
    const dir = scratch({ ...targets, 'redirects.json': list });
    const { code, output } = await script('check-redirects', ['redirects.json', 'content'], dir);
    assert.equal(code !== 0, stops, `${list}\n${output}`);
  }));
}

const evidence = 'https://app.kogen.studio/workspaces/optimum/projects/kogen/documents/x';
const provider = name => ({
  name, account: 'Account', kind: 'built in', instructions: { label: 'Setup', href: '/get-started/' },
  roles: {
    shape: { state: 'role verified', model: 'm', effort: 'e', record: 'r', evidence },
    build: { state: 'connection tested', model: 'm', effort: 'e', date: '2020-02-29', evidence },
    review: { state: 'configurable', evidence },
  },
});

function change(target, path, value) {
  const keys = path.split('.');
  const last = keys.pop();
  const holder = keys.reduce((node, key) => node[key], target);
  if (value === '(delete)') delete holder[last];
  else if (value === '(copy)') holder[last] = structuredClone(holder[0]);
  else holder[last] = JSON.parse(value);
}

async function eachProvider(rows, stops) {
  await Promise.all(records(rows).map(async ({ field, value }) => {
    const data = { providers: [provider('one'), provider('two')] };
    let names = ['one', 'two'];
    if (field === 'names') names = JSON.parse(value);
    else change(data, field, value);
    const dir = scratch({ 'providers.json': JSON.stringify(data), 'names.txt': `${names.join('\n')}\n` });
    const { code, output } = await script('check-providers', ['providers.json', 'names.txt'], dir);
    assert.equal(code !== 0, stops, `${field} ${value}\n${output}`);
  }));
}

const identity = () => ({ origin: 'https://kogen.dev', name: 'Kogen', description: 'Description', whenToUse: 'When' });

async function checkIdentity(content) {
  return (await script('check-agent-site', ['site.json'], scratch({ 'site.json': content }))).code;
}

function project(broken) {
  const dir = scratch({
    ...Object.fromEntries(Object.entries(targets).map(([path, text]) => [`src/${path}`, text])),
    ...publicFiles,
    'lib/article-redirects.json': broken ? '[]' : '{}',
    'src/data/providers.json': JSON.stringify({ providers: [provider(broken ? 'other' : 'one')] }),
    'src/data/cli-provider-names.txt': 'one\n',
    'agent-site.json': JSON.stringify(broken ? {} : identity()),
  });
  cpSync(join(root, 'scripts'), join(dir, 'scripts'), { recursive: true, dereference: true });
  if (broken) {
    write(dir, { 'src/content/notes/bad.mdx': article({ ...base, title: `title: ${'aaaaaaaaaaaaaaaaaaaaa '.repeat(4)}`, summary: '' }, "import './none.css'\n\n<Tweet />\n\n![a](/none.png)\n\n[a](/notes/2020-01-01/none/)") });
  }
  return dir;
}

const runAll = dir => command([join(dir, 'scripts/run-checks.mjs')], { cwd: dir });

export default [
  [/^the build script runs the checks before the site build$/, () => {
    const { scripts } = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'));
    assert.equal(scripts.build, 'node scripts/run-checks.mjs && astro build && python3 scripts/build-agent-content.py');
  }],
  [/^a clean project passes all checks$/, async () => {
    const { code, output } = await runAll(project(false));
    assert.equal(code, 0, output);
  }],
  [/^a project with one mistake per check reports every check$/, async (context, match, rows) => {
    const { code, output } = await runAll(project(true));
    assert.notEqual(code, 0);
    for (const { check } of records(rows)) assert.ok(output.includes(`scripts/${check}.mjs`), check);
  }],
  [/^"([\w-]+)" (stops on|accepts) each of these (front matter changes|bodies)$/, (context, [, name, verb, kind], rows) => checkArticles(name, kind, rows, verb === 'stops on')],
  [/^an article in a subfolder stops the build$/, async () => {
    for (const collection of collections) {
      for (const extension of extensions) {
        const path = `content/${collection}/deep/nested.${extension}`;
        const { code, output } = await script('check-content', ['content'], scratch({ ...targets, [path]: article(base) }));
        assert.notEqual(code, 0, path);
        assert.ok(output.includes(path), path);
      }
    }
  }],
  [/^two articles with one name stop the build$/, async () => {
    for (const collection of collections) {
      const dir = scratch({ ...targets, [`content/${collection}/same.md`]: article(base), [`content/${collection}/same.mdx`]: article(base) });
      const { code, output } = await script('check-content', ['content'], dir);
      assert.notEqual(code, 0, collection);
      assert.ok(output.includes('same'), collection);
    }
  }],
  [/^these redirect lists stop the build$/, (context, match, rows) => eachList(rows, true)],
  [/^these redirect lists pass$/, (context, match, rows) => eachList(rows, false)],
  [/^these provider data changes stop the build$/, (context, match, rows) => eachProvider(rows, true)],
  [/^these provider data changes pass$/, (context, match, rows) => eachProvider(rows, false)],
  [/^these site identity changes stop the build$/, async (context, match, rows) => {
    assert.equal(await checkIdentity(JSON.stringify(identity())), 0);
    await Promise.all(records(rows).map(async ({ field, value }) => {
      const data = identity();
      if (field !== '(file)') change(data, field, value);
      assert.notEqual(await checkIdentity(field === '(file)' ? value : JSON.stringify(data)), 0, `${field} ${value}`);
    }));
  }],
];
