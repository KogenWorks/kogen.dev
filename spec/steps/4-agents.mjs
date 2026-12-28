import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { site, work } from '../lib/world.mjs';
import { records } from '../lib/gherkin.mjs';
import { redirects } from '../lib/fixtures.mjs';
import { allEntries } from '../lib/entries.mjs';

registerHooks({ resolve: (specifier, context, next) => (specifier.endsWith('.json') ? { ...next(specifier, context), importAttributes: { type: 'json' } } : next(specifier, context)) });

const origin = 'https://kogen.dev';
const pages = async () => {
  const built = await site();
  return built.routes.map(route => ({ built, route, file: route === '/' ? 'index.md' : `${route.slice(1, -1)}.md`, page: built.page(route) }));
};

const unshown = node => Boolean(node) && (['nav', 'footer', 'button'].includes(node.tagName) || 'hidden' in node.attributes || node.getAttribute('aria-hidden') === 'true' || unshown(node.parentNode));
const typed = (body, type, init = {}) => new Response(body === null ? null : Buffer.from(body), { ...init, headers: { ...init.headers, ...(type ? { 'Content-Type': type } : {}) } });

async function answer({ path = '/about/', method = 'GET', headers = {}, page, asset }) {
  await site();
  const { onRequest } = await import(pathToFileURL(join(work, 'production/functions/_middleware.js')).href);
  const seen = {};
  const original = page ?? typed('<p>HTML</p>', 'text/html; charset=utf-8');
  const response = await onRequest({
    request: new Request(`https://preview.example${path}`, { method, headers }),
    next: async request => { seen.page = request; return original; },
    env: { ASSETS: { fetch: async request => { seen.asset = request; return asset ?? typed('# File', 'text/markdown; charset=utf-8'); } } },
  });
  return { response, original, seen };
}

const links = path => `<https://preview.example${path}>; rel="alternate"; type="text/markdown", <https://preview.example/llms.txt>; rel="describedby"; type="text/plain", <https://preview.example/sitemap.xml>; rel="sitemap"; type="application/xml"`;
const markdown = { Accept: 'text/markdown' };
const validators = { ETag: '"a"', 'Last-Modified': 'Wed, 01 Jan 2020 00:00:00 GMT', 'Content-Length': '11', 'Content-Encoding': 'identity' };

async function headerRules() {
  const rules = new Map();
  let path;
  for (const line of (await site()).read('_headers').split('\n')) {
    if (/^\S/.test(line)) path = line.trim();
    else if (line.trim()) rules.set(path, [...(rules.get(path) ?? []), line.trim()]);
  }
  return rules;
}

export default [
  [/^robots\.txt allows these crawlers and names "(.+)"$/, async (context, [, sitemap], rows) => {
    const lines = (await site()).read('robots.txt').split('\n').map(line => line.trim());
    assert.ok(lines.includes(`Sitemap: ${sitemap}`), 'sitemap line');
    const groups = lines.join('\n').split(/\n(?=User-agent:)/i).map(block => block.split('\n'));
    for (const { crawler } of records(rows)) {
      const rules = groups.filter(group => group.includes(`User-agent: ${crawler}`)).flat();
      assert.ok(rules.includes('Allow: /'), `${crawler} allowed`);
      assert.ok(!rules.some(rule => /^Disallow:\s*\S/i.test(rule)), `${crawler} not disallowed`);
    }
  }],
  [/^_headers gives every address these security headers$/, async (context, match, rows) => {
    const rules = (await headerRules()).get('/*') ?? [];
    for (const { header, directive } of records(rows)) {
      const values = rules.filter(rule => rule.startsWith(`${header}:`)).map(rule => rule.slice(header.length + 1).trim());
      const found = header === 'Content-Security-Policy' ? values.flatMap(value => value.split(';').map(part => part.trim())) : values;
      assert.ok(found.includes(directive), `${header} ${directive}`);
    }
  }],
  [/^\/\.well-known\/security\.txt holds exactly these lines$/, async (context, match, rows) => {
    assert.deepEqual((await site()).read('.well-known/security.txt').trim().split('\n'), records(rows).map(row => row.line));
  }],
  [/^requests for HTML keep their conditional headers$/, async (context, match, rows) => {
    const conditions = { 'If-None-Match': '"a"', 'If-Modified-Since': validators['Last-Modified'], Range: 'bytes=0-1', 'If-Range': '"a"' };
    for (const { accept } of records(rows)) {
      for (const method of ['GET', 'HEAD']) {
        const { seen } = await answer({ method, headers: { ...conditions, ...(accept === '(none)' ? {} : { Accept: accept }) } });
        for (const [name, value] of Object.entries(conditions)) assert.equal(seen.page.headers.get(name), value, `${method} ${accept} ${name}`);
      }
    }
  }],
  [/^every published page has matching Markdown files$/, async () => {
    for (const { built, route, file, page } of await pages()) {
      const text = built.read(file);
      assert.equal(built.read(`agent-content/${file}`), text, route);
      assert.match(text, /^# \S/, route);
      const address = route === '/' ? `${origin}/` : `${origin}/${file.slice(0, -'.md'.length)}`;
      assert.equal(text.split('\n').slice(-2).join('\n'), `Canonical page: ${address}\n`, route);
      const main = page.one('main');
      const squash = value => value.replace(/\s+/g, '');
      assert.ok(squash(text).includes(squash(main.all('h1')[0].textContent)), `${route} heading`);
      for (const link of main.all('a')) {
        if (unshown(link) || !(link.text || link.all('img').some(image => image.getAttribute('alt')))) continue;
        const href = link.getAttribute('href');
        const target = /^[a-z][a-z0-9+.-]*:/i.test(href) ? href : new URL(href, route === '/' ? `${origin}/` : `${address}/`).href;
        assert.ok(text.includes(`](${target})`), `${route} link ${target}`);
      }
      for (const image of main.all('img')) {
        const alt = image.getAttribute('alt');
        if (!alt || unshown(image) || image.matches('pre img') || image.matches('a img')) continue;
        const target = new URL(image.getAttribute('src'), route === '/' ? `${origin}/` : `${address}/`).href;
        assert.ok(text.includes(`![${alt.replaceAll(']', '\\]')}](${target})`), `${route} image ${target}`);
      }
    }
    const built = await site();
    assert.equal(built.read('providers/index.md'), built.read('providers.md'));
  }],
  [/^every code block survives in the Markdown file$/, async () => {
    let blocks = 0;
    for (const { built, route, file, page } of await pages()) {
      for (const block of page.one('main').all('pre')) {
        const lines = block.textContent.replace(/^\n+|\n+$/g, '');
        for (const path of [file, `agent-content/${file}`]) assert.ok(built.read(path).includes(`\`\`\`\n${lines}\n\`\`\``), `${route} code block`);
        blocks += 1;
      }
    }
    assert.ok(blocks > 1);
  }],
  [/^\/llms\.txt links these addresses$/, async (context, match, rows) => {
    const text = (await site()).read('llms.txt');
    for (const { path } of records(rows)) assert.ok(text.includes(`](${origin}${path})`), path);
  }],
  [/^_headers holds these rules$/, async (context, match, rows) => {
    const rules = await headerRules();
    for (const row of records(rows)) assert.ok(rules.get(row.path)?.includes(row.header), `${row.path} ${row.header}`);
  }],
  [/^old article addresses redirect for these methods$/, async (context, match, rows) => {
    for (const { method } of records(rows)) {
      for (const [from, to] of Object.entries(redirects)) {
        for (const path of [from, from.slice(0, -1)]) {
          const { response } = await answer({ method, path: `${path}?ref=a%20b` });
          assert.equal(response.status, 301, `${method} ${path}`);
          assert.equal(response.headers.get('Location'), `https://preview.example${to}?ref=a%20b`, `${method} ${path}`);
        }
      }
    }
  }],
  [/^other addresses are not redirected$/, async (context, match, rows) => {
    for (const { path } of records(rows)) {
      const { response, original } = await answer({ path });
      assert.equal(response.status, original.status, path);
    }
  }],
  [/^_redirects moves every form of each old article$/, async () => {
    const lines = (await site()).read('_redirects').split('\n').filter(Boolean);
    const expected = Object.entries(redirects).flatMap(([from, to]) => {
      const [old, target] = [from, to].map(path => path.slice(0, -1));
      const [, collection, , slug] = old.split('/');
      const moved = target.split('/').at(-1);
      return [`${from} ${to}`, `${old} ${to}`, `${old}.md ${target}.md`, `/agent-content${old}.md /agent-content${target}.md`, `/${collection}/social/${slug}.png /${collection}/social/${moved}.png`].map(rule => `${rule} 301`);
    });
    assert.deepEqual([...lines].sort(), expected.sort());
  }],
  [/^page and old article addresses reach the function$/, async () => {
    const built = await site();
    const routes = JSON.parse(built.read('_routes.json'));
    const covers = (pattern, path) => new RegExp(`^${pattern.replace(/[.+?^${}()|[\]\\]/g, '\\$&').replaceAll('*', '.*')}$`).test(path);
    const addresses = [...built.routes, ...allEntries().map(entry => entry.url.slice(0, -1)), '/about', ...Object.keys(redirects).flatMap(path => [path, path.slice(0, -1)])];
    for (const path of addresses) {
      assert.ok(routes.include.some(pattern => covers(pattern, path)), `${path} included`);
      assert.ok(!routes.exclude.some(pattern => covers(pattern, path)), `${path} not excluded`);
    }
  }],
  [/^these Accept headers get these formats$/, async (context, match, rows) => {
    for (const { accept, format } of records(rows)) {
      const variants = accept === '(none)' ? [null] : [accept, accept.split(',').reverse().join(',')];
      for (const value of variants) {
        for (const method of ['GET', 'HEAD']) {
          const { response } = await answer({ method, headers: value === null ? {} : { Accept: value } });
          assert.equal(response.headers.get('Content-Type').startsWith('text/markdown') ? 'markdown' : 'html', format, `${method} Accept: ${value}`);
        }
      }
    }
  }],
  [/^HTML answers for these addresses carry the discovery headers$/, async (context, match, rows) => {
    for (const row of records(rows)) {
      for (const method of ['GET', 'HEAD']) {
        for (const [status, vary, expected] of [[200, 'Accept-Encoding', 'Accept-Encoding, Accept'], [200, 'accept', 'accept'], [200, '', 'Accept'], [500, 'Cookie', 'Cookie, Accept']]) {
          const page = typed('<p>HTML</p>', 'text/html', { status, headers: { ...(vary ? { Vary: vary } : {}), 'Cache-Control': 'public, max-age=60' } });
          const { response } = await answer({ path: `${row.path}?q=1`, method, page });
          assert.equal(response.status, status);
          assert.equal(response.headers.get('Vary'), expected, row.path);
          assert.equal(response.headers.get('Cache-Control'), 'private, no-cache', row.path);
          assert.equal(response.headers.get('Link'), status === 200 ? links(row['markdown file']) : null, row.path);
          if (method === 'GET') assert.equal(await response.text(), '<p>HTML</p>');
        }
      }
    }
  }],
  [/^Markdown answers for these addresses serve these files$/, async (context, match, rows) => {
    for (const row of records(rows)) {
      for (const method of ['GET', 'HEAD']) {
        const headers = { ...markdown, 'If-None-Match': '"a"', 'If-Modified-Since': validators['Last-Modified'], Range: 'bytes=0-1', 'If-Range': '"a"' };
        const { response, seen } = await answer({ path: row.path, method, headers, page: typed('<p>HTML</p>', 'text/html', { headers: { ...validators, Vary: 'Cookie' } }) });
        for (const name of ['If-None-Match', 'If-Modified-Since', 'Range', 'If-Range']) assert.equal(seen.page.headers.get(name), null, name);
        const asset = new URL(seen.asset.url);
        assert.equal(asset.pathname + asset.search, row.file, row.path);
        assert.equal(response.status, 200);
        assert.equal(response.headers.get('Content-Type'), 'text/markdown; charset=utf-8');
        assert.equal(response.headers.get('Vary'), 'Cookie, Accept');
        assert.equal(response.headers.get('Cache-Control'), 'private, no-cache');
        const path = row.path.split('?')[0];
        const file = path === '/' ? '/index.md' : `${path.replace(/\/$|\.html$/, '')}.md`;
        assert.equal(response.headers.get('Link'), links(file));
        for (const name of Object.keys(validators)) assert.equal(response.headers.get(name), null, name);
        assert.equal(await response.text(), method === 'GET' ? '# File' : '', `${method} ${row.path}`);
      }
    }
  }],
  [/^a missing page answers in Markdown for GET and HEAD$/, async () => {
    for (const method of ['GET', 'HEAD']) {
      const { response } = await answer({ path: '/nope/', method, headers: markdown, page: typed('<p>Missing</p>', 'text/html', { status: 404 }) });
      assert.equal(response.status, 404);
      assert.equal(response.headers.get('Content-Type'), 'text/markdown; charset=utf-8');
      const body = await response.text();
      if (method === 'GET') for (const target of ['/', '/sitemap.xml', '/llms.txt']) assert.ok(body.includes(`](https://preview.example${target})`), target);
    }
  }],
  [/^these Markdown file answers give a 503$/, async (context, match, rows) => {
    for (const { status, type } of records(rows)) {
      for (const method of ['GET', 'HEAD']) {
        const { response } = await answer({ method, headers: markdown, asset: typed('broken', type === '(none)' ? null : type, { status: Number(status) }) });
        assert.equal(response.status, 503, `${method} ${status} ${type}`);
      }
    }
  }],
  [/^missing pages and missing Markdown answer with clean Markdown headers$/, async () => {
    for (const method of ['GET', 'HEAD']) {
      for (const [status, asset] of [[404, undefined], [503, typed('broken', 'text/html', { status: 404 })]]) {
        const page = typed('<p>HTML</p>', 'text/html', { status: status === 404 ? 404 : 200, headers: { ...validators, Vary: 'Cookie' } });
        const { response } = await answer({ method, headers: markdown, page, asset });
        assert.equal(response.status, status);
        assert.equal(response.headers.get('Content-Type'), 'text/markdown; charset=utf-8', `${method} ${status}`);
        assert.equal(response.headers.get('Vary'), 'Cookie, Accept', `${method} ${status}`);
        assert.equal(response.headers.get('Cache-Control'), 'private, no-cache', `${method} ${status}`);
        for (const name of Object.keys(validators)) assert.equal(response.headers.get(name), null, `${method} ${status} ${name}`);
        const body = await response.text();
        assert.equal(body === '', method === 'HEAD', `${method} ${status}`);
      }
    }
  }],
  [/^these requests pass through unchanged$/, async (context, match, rows) => {
    for (const { method, type } of records(rows)) {
      const { response, original } = await answer({ method, headers: markdown, page: typed('data', type === '(none)' ? null : type) });
      assert.equal(response, original, `${method} ${type}`);
    }
  }],
];
