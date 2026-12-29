import assert from 'node:assert/strict';
import vm from 'node:vm';
import { site } from '../lib/world.mjs';
import { parse } from '../lib/html.mjs';
import { records } from '../lib/gherkin.mjs';
import { code, providers, sha } from '../lib/fixtures.mjs';
import { allEntries, dateLabel, published } from '../lib/entries.mjs';

const origin = 'https://kogen.dev';
const commercialRoute = '/studio/';
const commercialFooterRoutes = ['/studio/', '/terms/'];
const apacheLicense = 'https://www.apache.org/licenses/LICENSE-2.0';
const content = (page, attribute, name) => {
  const found = page.all('meta').filter(node => node.getAttribute(attribute) === name);
  assert.equal(found.length, 1, `one ${name}`);
  return found[0].getAttribute('content');
};
const links = (page, rel) => page.all('link').filter(node => node.getAttribute('rel') === rel);
const anchors = nodes => nodes.map(node => [node.text, node.getAttribute('href')]);
const scripts = page => page.all('script').filter(node => node.getAttribute('type') !== 'application/ld+json');

async function eachPage(check) {
  const built = await site();
  for (const route of built.routes) await check(built.page(route), route, built);
}

function browser(hostname) {
  const loaded = [];
  const window = {};
  const document = { createElement: () => ({}), head: { appendChild: node => loaded.push(node.src) }, querySelectorAll: () => [] };
  return { loaded, context: { window, document, location: { hostname } } };
}

function plausibleLoads(page, hostname) {
  const { loaded, context } = browser(hostname);
  for (const script of scripts(page)) {
    if (script.textContent.includes('plausible') && !script.getAttribute('src')) vm.runInNewContext(script.textContent, context);
  }
  const external = scripts(page).map(node => node.getAttribute('src')).filter(src => src?.includes('plausible'));
  return [...external, ...loaded].some(src => new URL(src).hostname === 'plausible.io');
}

async function copied(page) {
  const writes = [];
  const Element = page.constructor;
  const document = { querySelectorAll: selector => page.querySelectorAll(selector), createElement: tag => new Element(tag), head: new Element('head') };
  for (const script of scripts(page)) {
    if (script.getAttribute('id') === 'kogen-analytics') continue;
    vm.runInNewContext(script.textContent, { document, window: {}, location: { hostname: '' }, navigator: { clipboard: { writeText: async value => writes.push(value) } }, setTimeout: () => 0 });
  }
  const blocks = page.all('pre').filter(pre => pre.querySelector('code') && (pre.matches('.prose pre') || pre.classList.includes('start-prompt')));
  const pairs = [];
  for (const block of blocks) {
    const buttons = block.parentNode.all('button');
    assert.equal(buttons.length, 1, 'one copy button beside the code block');
    writes.length = 0;
    await buttons[0].listeners.click();
    pairs.push([block.querySelector('code').textContent, writes.join()]);
  }
  return pairs;
}

function card(route) {
  const item = allEntries().find(entry => entry.url === route);
  if (item) return `/${item.collection}/social/${item.slug}.png`;
  return route === '/studio/' ? '/brand/brand-studio-m1-og.png' : '/brand/brand-kogen-m1-og.png';
}

const stamp = async (name, expected) => {
  const built = await site(name);
  for (const route of built.routes) assert.equal(content(built.page(route), 'name', 'kogen-build'), expected, route);
};

export default [
  [/^the main content of these pages links "(.+)"$/, async (context, [, target], rows) => {
    const built = await site();
    for (const { page } of records(rows)) assert.ok(built.page(page).one('main').all('a').some(node => node.getAttribute('href') === target), `${page} ${target}`);
  }],
  [/^the published pages are these and one per published entry$/, async (context, match, rows) => {
    const expected = [...records(rows).map(row => row.path), ...allEntries().map(entry => entry.url)].sort();
    assert.deepEqual((await site()).routes, expected);
  }],
  [/^every published page has a complete head$/, () => eachPage((page, route) => {
    const title = page.one('head').one('title').textContent;
    const description = content(page, 'name', 'description');
    assert.ok(title.trim() && description.trim(), route);
    assert.deepEqual([content(page, 'property', 'og:title'), content(page, 'name', 'twitter:title')], [title, title], route);
    assert.deepEqual([content(page, 'property', 'og:description'), content(page, 'name', 'twitter:description')], [description, description], route);
    assert.equal(links(page, 'canonical').map(node => node.getAttribute('href')).join(), origin + route, route);
    assert.equal(content(page, 'property', 'og:url'), origin + route, route);
    assert.equal(content(page, 'name', 'robots'), 'index, follow', route);
    const favicon = route === commercialRoute ? '/brand/brand-studio-m1-favicon.svg' : '/brand/brand-kogen-m1-favicon.svg';
    assert.equal(links(page, 'icon').map(node => node.getAttribute('href')).join(), favicon, route);
    const alternate = type => links(page, 'alternate').filter(node => node.getAttribute('type') === type).map(node => node.getAttribute('href')).join();
    assert.equal(alternate('application/rss+xml'), `${origin}/rss.xml`, route);
    assert.equal(alternate('text/markdown'), origin + (route === '/' ? '/index.md' : `${route.slice(0, -1)}.md`), route);
  })],
  [/^every published page shares its own 1200 by 630 card$/, () => eachPage((page, route, built) => {
    const image = origin + card(route);
    assert.equal(content(page, 'property', 'og:image'), image, route);
    assert.equal(content(page, 'name', 'twitter:image'), image, route);
    assert.equal(content(page, 'property', 'og:image:width'), '1200', route);
    assert.equal(content(page, 'property', 'og:image:height'), '630', route);
    assert.ok(content(page, 'property', 'og:image:alt').trim() && content(page, 'name', 'twitter:image:alt').trim(), route);
    assert.equal(content(page, 'name', 'twitter:card'), 'summary_large_image', route);
    const png = built.bytes(card(route).slice(1));
    assert.deepEqual([png.toString('latin1', 1, 4), png.readUInt32BE(16), png.readUInt32BE(20)], ['PNG', 1200, 630], route);
    const note = allEntries().some(entry => entry.url === route && entry.collection === 'notes');
    assert.equal(content(page, 'property', 'og:type'), note ? 'article' : 'website', route);
  })],
  [/^every published page has the header links$/, (context, match, rows) => eachPage((page, route) => {
    const header = page.one('header');
    assert.equal(header.all('a.brand').map(node => node.getAttribute('href')).join(), '/', route);
    assert.equal(header.one('a.brand').all('img').length, 1, route);
    assert.deepEqual(anchors(header.all('nav a')), records(rows).map(row => [row.label, row.href]), route);
  })],
  [/^every published page has the footer links, with "(.+)" in place of the license link on \/studio\/ and \/terms\/$/, (context, [, notice], rows) => eachPage((page, route) => {
    const commercial = commercialFooterRoutes.includes(route);
    const expected = records(rows).filter(row => !commercial || row.href !== apacheLicense);
    const footer = page.one('footer');
    const found = anchors(footer.all('a')).filter(([, href]) => href !== 'https://almirsarajcic.com');
    assert.deepEqual(found.map(([label, href], i) => [expected[i]?.label && label, href]), expected.map(row => [row.label, row.href]), route);
    assert.equal(footer.all('p').some(node => node.text === notice), commercial, route);
    assert.equal(footer.text.includes('Licensed under Apache 2.0'), !commercial, route);
  })],
  [/^every article code block and the homepage start prompt copy their own code$/, async () => {
    const built = await site();
    assert.ok(built.page('/').all('pre.start-prompt code').length, 'homepage start prompt');
    let seen = 0;
    for (const route of built.routes) {
      const pairs = await copied(parse(built.read(`${route.slice(1)}index.html`)));
      for (const [expected, written] of pairs) assert.equal(written, expected, route);
      seen += pairs.filter(([expected]) => expected === code).length;
    }
    assert.equal(seen, 1, 'the fixture code block has a button');
  }],
  [/^the build stamp is "local" when the commit variable is unset$/, () => stamp('production', 'local')],
  [/^the build stamp is "local" when the commit variable is empty$/, () => stamp('blank', 'local')],
  [/^the build stamp is the commit variable when it is set$/, () => stamp('preview', sha)],
  [/^these pages load no analytics$/, async (context, match, rows) => {
    const built = await site();
    context.quiet = records(rows).map(row => row.page);
    for (const route of context.quiet) {
      for (const host of ['kogen.dev', 'www.kogen.dev']) assert.equal(plausibleLoads(built.page(route), host), false, `${route} on ${host}`);
      assert.ok(!scripts(built.page(route)).some(node => `${node.getAttribute('src')}${node.textContent}`.includes('plausible.io')), route);
    }
  }],
  [/^every other page loads Plausible only on these hosts$/, ({ quiet }, match, rows) => eachPage((page, route) => {
    if (quiet.includes(route)) return;
    for (const { host, loads } of records(rows)) assert.equal(plausibleLoads(page, host), loads === 'yes', `${route} on ${host}`);
  })],
  [/^the 404 page is not indexed and links home$/, async () => {
    const page = (await site()).page('/404.html');
    assert.equal(content(page, 'name', 'robots'), 'noindex, nofollow');
    assert.ok(page.one('main').all('a').some(node => node.getAttribute('href') === '/'));
  }],
  [/^the homepage lists the five newest published notes$/, async () => {
    const built = await site();
    const items = built.page('/').one('section.latest-notes').all('li');
    assert.deepEqual(items.map(item => [item.one('time').getAttribute('datetime').slice(0, 10), item.one('time').text, item.one('h3 a').text, item.one('h3 a').getAttribute('href')]),
      published('notes').slice(0, 5).map(note => [note.date, dateLabel(note.publishedAt), note.title, note.url]));
  }],
  [/^\/providers\/ shows every provider entry in file order$/, async () => {
    const rows = (await site()).page('/providers/').one('table.provider-table').one('tbody').all('tr');
    assert.equal(rows.length, providers.length);
    for (const [i, provider] of providers.entries()) {
      const [name, account, roles, kind, instructions, ...rest] = rows[i].all('td');
      assert.equal(rest.length, 0);
      assert.deepEqual([name.text, account.text, kind.text], [provider.name, provider.account, provider.kind]);
      assert.deepEqual([instructions.one('a').text, instructions.one('a').getAttribute('href')], [provider.instructions.label, provider.instructions.href]);
      const items = roles.all('li');
      assert.equal(items.length, 3);
      for (const [j, key] of ['shape', 'build', 'review'].entries()) {
        const role = provider.roles[key];
        const detail = role.state === 'role verified' ? ` (${role.model}, ${role.effort})` : role.state === 'connection tested' ? ` (${role.model}, ${role.effort}, ${role.date})` : '';
        const expected = `${key[0].toUpperCase()}${key.slice(1)}: ${role.state}${detail}`;
        const links = items[j].all('a');
        if (role.state === 'role verified') {
          assert.equal(links.length, 1);
          assert.equal(links[0].getAttribute('href'), `https://github.com/KogenWorks/kogen/blob/main/${role.record}`);
          assert.equal(items[j].text.slice(0, -links[0].text.length).trim(), expected);
        } else {
          assert.equal(links.length, 0);
          assert.equal(items[j].text.trim(), expected);
        }
      }
    }
  }],
];
