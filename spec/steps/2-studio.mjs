import assert from 'node:assert/strict';
import vm from 'node:vm';
import { site } from '../lib/world.mjs';
import { parse } from '../lib/html.mjs';
import { records } from '../lib/gherkin.mjs';
import { checkoutValues } from '../lib/fixtures.mjs';

const foundingEndpoint = 'https://fulfillment.optimum.ba/studio/founding';
const foundingSubline = 'Founding price for the first 20 buyers ($199/yr after)';
const tiers = ['solo', 'team', 'setup'];
const tierCheckout = {
  founding: checkoutValues[0].trim(),
  solo: checkoutValues[1].trim(),
  team: checkoutValues[2].trim(),
  setup: checkoutValues[3].trim(),
};
const studio = async name => (await site(name)).page('/studio/');
const cta = (page, card) => page.one(`#tier-${card}`).one('a');

function enhanceNode(node) {
  node.removeAttribute = name => { delete node.attributes[name]; };
  node.removeChild = child => {
    const index = node.childNodes.indexOf(child);
    if (index >= 0) node.childNodes.splice(index, 1);
    child.parentNode = null;
    return child;
  };
  return node;
}

function visibleText(node) {
  if (typeof node === 'string') return node;
  if (node.tagName === 'script' || node.tagName === 'style') return '';
  return node.childNodes.map(visibleText).join('');
}

async function runStudioScript(built, fetchImpl, { fastTimeout = false } = {}) {
  const page = parse(built.read('studio/index.html'));
  enhanceNode(page);
  for (const node of page.walk()) enhanceNode(node);
  const Element = page.constructor;
  const navigated = [];
  const requests = [];
  const document = {
    querySelector: selector => page.querySelector(selector),
    querySelectorAll: selector => page.querySelectorAll(selector),
    createElement: tag => enhanceNode(new Element(tag)),
  };
  const location = {
    href: 'https://kogen.dev/studio/',
    assign(url) {
      this.href = url;
      navigated.push(url);
    },
  };
  const timers = new Set();
  const schedule = (fn, delay) => {
    const handle = setTimeout(() => {
      timers.delete(handle);
      fn();
    }, fastTimeout ? 0 : delay);
    timers.add(handle);
    return handle;
  };
  const cancel = handle => {
    timers.delete(handle);
    clearTimeout(handle);
  };
  const trackedFetch = (url, options) => {
    requests.push({ url, options });
    return fetchImpl(url, options);
  };
  const script = page.one('script#studio-founding');
  vm.runInNewContext(script.textContent, {
    document,
    window: { location },
    location,
    fetch: trackedFetch,
    AbortController,
    setTimeout: schedule,
    clearTimeout: cancel,
  });
  await new Promise(resolve => setTimeout(resolve, 10));
  for (const handle of timers) clearTimeout(handle);
  return { page, navigated, requests };
}

function assertSoloFoundingOpen(page, expectedHref, expectExternal) {
  const solo = page.one('#tier-solo');
  const price = solo.one('.studio-price');
  assert.equal(price.text, '$99/yr $199/yr');
  assert.equal(price.one('del').text, '$199/yr');
  assert.equal(solo.one('.studio-founding-note').text, foundingSubline);
  const link = cta(page, 'solo');
  assert.equal(link.text, 'Buy Solo');
  assert.equal(link.getAttribute('href'), expectedHref);
  assert.equal(link.getAttribute('rel'), expectExternal ? 'noopener noreferrer' : null);
}

function assertSoloRegular(page, expectedHref, expectExternal) {
  const solo = page.one('#tier-solo');
  const price = solo.one('.studio-price');
  assert.equal(price.text, '$199/yr');
  assert.equal(price.all('del').length, 0);
  assert.equal(solo.all('.studio-founding-note').length, 0);
  assert.ok(!solo.text.includes(foundingSubline));
  const link = cta(page, 'solo');
  assert.equal(link.text, 'Buy Solo');
  assert.equal(link.getAttribute('href'), expectedHref);
  assert.equal(link.getAttribute('rel'), expectExternal ? 'noopener noreferrer' : null);
}

export default [
  [/^the \/studio\/ cards show these prices and no other dollar amount$/, async (context, match, rows) => {
    const page = await studio();
    const prices = records(rows);
    assert.equal(page.all('article.studio-tier').length, prices.length);
    assert.equal(page.all('#tier-founding').length, 0);
    assert.ok(!visibleText(page.one('body')).includes('Buy Founding'));
    for (const { card, price } of prices) assert.equal(page.one(`#tier-${card}`).one('.studio-price').text, price, card);
    const shown = [visibleText(page.one('body')), ...page.all('meta').map(node => node.getAttribute('content') ?? ''), ...page.all('a').map(node => decodeURIComponent(node.getAttribute('href')))];
    const allowed = prices.map(row => row.price.replace('/yr', ''));
    for (const [amount] of shown.join('\n').replace(/<[^>]*>/g, ' ').matchAll(/\$\d[\d,]*(?:\.\d+)?/g)) {
      assert.ok(allowed.includes(amount.replace(/,$/, '')), `unexpected amount ${amount}`);
    }
  }],
  [/^\/studio\/ says these sentences$/, async (context, match, rows) => {
    const text = (await studio()).one('main').text;
    for (const { sentence } of records(rows)) assert.ok(text.includes(sentence), sentence);
  }],
  [/^the license delivery text and record on \/studio\/ name$/, async (context, match, rows) => {
    const section = (await studio()).one('#licensing');
    const [delivery, record] = section.one('.studio-licensing').childNodes.filter(node => typeof node !== 'string');
    for (const { address } of records(rows)) {
      assert.ok(delivery.text.includes(address), `delivery text ${address}`);
      assert.ok(record.text.includes(address), `license record ${address}`);
    }
    assert.ok(delivery.all('a').some(node => node.getAttribute('href') === 'mailto:almir@optimum.ba'));
  }],
  [/^the license delivery text on \/studio\/ says how to get the program$/, async () => {
    const section = (await studio()).one('#licensing');
    const paragraphs = section.one('.studio-licensing').childNodes.filter(node => typeof node !== 'string')[0].all('p');
    assert.equal(paragraphs[1].text, 'The license mail contains the download commands. Your license is also your download credential at fulfillment.optimum.ba, and each release archive holds INSTALL.md with the install steps.');
    assert.ok(paragraphs[1].childNodes.every(node => typeof node === 'string'));
  }],
  [/^configured checkout variables become the card links$/, async (context, match, rows) => {
    const built = await site('preview');
    const page = built.page('/studio/');
    for (const { card } of records(rows)) {
      const link = cta(page, card);
      assert.equal(link.getAttribute('href'), tierCheckout[card], card);
      assert.equal(link.getAttribute('rel'), 'noopener noreferrer', card);
    }
    const { page: openPage } = await runStudioScript(built, async () => ({ status: 200, json: async () => ({ available: true }) }));
    assertSoloFoundingOpen(openPage, tierCheckout.founding, true);
  }],
  [/^unset or blank checkout variables give each card a mail link to "(.+)"$/, async (context, [, address]) => {
    for (const name of ['production', 'blank']) {
      const built = await site(name);
      const page = built.page('/studio/');
      for (const card of tiers) {
        const link = cta(page, card);
        const [target, query] = link.getAttribute('href').split('?');
        assert.equal(target, `mailto:${address}`, `${name} ${card}`);
        assert.equal(link.getAttribute('rel'), null, `${name} ${card}`);
        const subject = new URLSearchParams(query).get('subject');
        const tier = page.one(`#tier-${card}`);
        for (const part of [tier.one('h3').text, tier.one('.studio-price').text]) assert.ok(subject.includes(part), `${name} ${card} subject ${subject}`);
      }
      const { page: openPage } = await runStudioScript(built, async () => ({ status: 200, json: async () => ({ available: true }) }));
      const soloLink = cta(openPage, 'solo');
      const [target, query] = soloLink.getAttribute('href').split('?');
      assert.equal(target, `mailto:${address}`, `${name} founding`);
      assert.equal(soloLink.getAttribute('rel'), null, `${name} founding`);
      const subject = new URLSearchParams(query).get('subject');
      assert.ok(subject.includes('Solo') && subject.includes('$99/yr'), `${name} founding subject ${subject}`);
    }
  }],
  [/^\/studio\/ shows the founding offer only when fulfillment reports available$/, async (context, match, rows) => {
    const built = await site('preview');
    const cspLine = built.read('_headers').split('\n').find(line => line.trim().startsWith('Content-Security-Policy:'));
    assert.ok(cspLine, 'Content-Security-Policy header');
    const connectSrc = cspLine.split(';').map(part => part.trim()).find(part => part.startsWith('connect-src '));
    assert.ok(connectSrc?.split(/\s+/).includes('https://fulfillment.optimum.ba'), `connect-src ${connectSrc}`);
    const handlers = {
      open: { fetch: async () => ({ status: 200, json: async () => ({ available: true }) }) },
      closed: { fetch: async () => ({ status: 200, json: async () => ({ available: false }) }) },
      unreachable: { fetch: async () => { throw new Error('offline'); } },
      timeout: { fetch: () => new Promise(() => {}), fastTimeout: true },
      'non-200': { fetch: async () => ({ status: 503, json: async () => ({ available: true }) }) },
      invalid: { fetch: async () => ({ status: 200, json: async () => { throw new SyntaxError('invalid json'); } }) },
    };
    for (const { case: scenario } of records(rows)) {
      const { fetch, fastTimeout } = handlers[scenario];
      const { page, requests } = await runStudioScript(built, fetch, { fastTimeout });
      assert.equal(requests.length, 1, scenario);
      assert.equal(requests[0].url, foundingEndpoint, scenario);
      if (scenario === 'open') {
        assertSoloFoundingOpen(page, tierCheckout.founding, true);
      } else {
        assertSoloRegular(page, tierCheckout.solo, true);
        if (scenario === 'timeout') assert.equal(requests[0].options.signal.aborted, true, 'timeout aborted');
      }
    }
  }],
  [/^clicking Buy Solo resolves founding availability live$/, async () => {
    const built = await site('preview');
    for (const [secondFetch, expectedHref, expectOpen] of [
      [async () => ({ status: 200, json: async () => ({ available: false }) }), tierCheckout.solo, false],
      [async () => ({ status: 200, json: async () => ({ available: true }) }), tierCheckout.founding, true],
      [async () => { throw new Error('offline'); }, tierCheckout.solo, false],
    ]) {
      let calls = 0;
      const { page, navigated, requests } = await runStudioScript(built, (...args) => {
        calls += 1;
        if (calls === 1) return Promise.resolve({ status: 200, json: async () => ({ available: true }) });
        return secondFetch(...args);
      });
      assertSoloFoundingOpen(page, tierCheckout.founding, true);
      let prevented = false;
      await cta(page, 'solo').listeners.click({ preventDefault() { prevented = true; } });
      assert.equal(prevented, true);
      assert.equal(requests.length, 2);
      assert.equal(requests[1].url, foundingEndpoint);
      assert.deepEqual(navigated, [expectedHref]);
      if (expectOpen) assertSoloFoundingOpen(page, tierCheckout.founding, true);
      else assertSoloRegular(page, tierCheckout.solo, true);
    }
  }],
];
