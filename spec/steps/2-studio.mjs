import assert from 'node:assert/strict';
import { site } from '../lib/world.mjs';
import { records } from '../lib/gherkin.mjs';
import { checkoutValues } from '../lib/fixtures.mjs';

const studio = async name => (await site(name)).page('/studio/');
const tiers = ['founding', 'solo', 'team', 'setup'];
const cta = (page, card) => page.one(`#tier-${card}`).one('a');

export default [
  [/^the \/studio\/ cards show these prices and no other dollar amount$/, async (context, match, rows) => {
    const page = await studio();
    const prices = records(rows);
    assert.equal(page.all('article.studio-tier').length, prices.length);
    for (const { card, price } of prices) assert.equal(page.one(`#tier-${card}`).one('.studio-price').text, price, card);
    const shown = [page.one('body').textContent, ...page.all('meta').map(node => node.getAttribute('content') ?? ''), ...page.all('a').map(node => decodeURIComponent(node.getAttribute('href')))];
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
  [/^configured checkout variables become the card links$/, async (context, match, rows) => {
    const page = await studio('preview');
    for (const { card } of records(rows)) {
      const link = cta(page, card);
      assert.equal(link.getAttribute('href'), checkoutValues[tiers.indexOf(card)].trim(), card);
      assert.equal(link.getAttribute('rel'), 'noopener noreferrer', card);
    }
  }],
  [/^unset or blank checkout variables give each card a mail link to "(.+)"$/, async (context, [, address]) => {
    for (const name of ['production', 'blank']) {
      const page = await studio(name);
      for (const card of tiers) {
        const [target, query] = cta(page, card).getAttribute('href').split('?');
        assert.equal(target, `mailto:${address}`, `${name} ${card}`);
        const subject = new URLSearchParams(query).get('subject');
        const tier = page.one(`#tier-${card}`);
        for (const part of [tier.one('h3').text, tier.one('.studio-price').text]) assert.ok(subject.includes(part), `${name} ${card} subject ${subject}`);
      }
    }
  }],
];
