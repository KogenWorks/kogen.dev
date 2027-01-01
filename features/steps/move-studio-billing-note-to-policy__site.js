import { createRequire } from 'node:module';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { parse } from '../../spec/lib/html.mjs';

const require = createRequire(import.meta.url);
const { Given, Then } = require('@cucumber/cucumber');

const P = 'move-studio-billing-note-to-policy';

const checkoutEnvironment = {
  PUBLIC_STUDIO_CHECKOUT_FOUNDING_URL: 'https://checkout.example.test/studio/founding',
  PUBLIC_STUDIO_CHECKOUT_SOLO_URL: 'https://checkout.example.test/studio/solo',
  PUBLIC_STUDIO_CHECKOUT_TEAM_URL: 'https://checkout.example.test/studio/team',
  PUBLIC_STUDIO_CHECKOUT_SETUP_URL: 'https://checkout.example.test/studio/setup',
};

let builtStudioHtml;

function buildStudioHtml() {
  const outDir = mkdtempSync(join(tmpdir(), `${P}-`));
  try {
    execFileSync(process.execPath, ['node_modules/astro/bin/astro.mjs', 'build', '--outDir', outDir], {
      env: { ...process.env, ...checkoutEnvironment },
      stdio: 'pipe',
    });
    return readFileSync(join(outDir, 'studio', 'index.html'), 'utf8');
  } finally {
    rmSync(outDir, { recursive: true, force: true });
  }
}

const childElements = node => node.childNodes.filter(child => typeof child !== 'string');

Given(`${P}: a visitor opens the built Studio page`, { timeout: 120000 }, function () {
  builtStudioHtml ??= buildStudioHtml();
  this.billingNotePricing = parse(builtStudioHtml).one('#pricing');
});

Then(`${P}: the {string} heading is followed directly by the tier cards`, function (heading) {
  const [headingBlock, nextBlock] = childElements(this.billingNotePricing);
  assert.equal(headingBlock.text, heading);
  assert.ok(nextBlock.classList.includes('studio-tiers'), `expected tier cards, found ${nextBlock.className}`);
});

Then(`${P}: the fine-print block below the tier cards reads:`, function (table) {
  const blocks = childElements(this.billingNotePricing);
  const policy = this.billingNotePricing.one('.studio-policy');
  assert.ok(blocks.indexOf(policy) > blocks.indexOf(this.billingNotePricing.one('.studio-tiers')));
  assert.deepEqual(childElements(policy).map(line => line.text), table.raw().map(([line]) => line));
});

Then(`${P}: the tier cards are:`, function (table) {
  const cards = this.billingNotePricing.all('.studio-tier').map(card => {
    const button = card.one('a.studio-cta');
    return {
      name: card.one('h3').text,
      price: card.one('.studio-price').text,
      button: button.text,
      link: button.getAttribute('href'),
    };
  });
  assert.deepEqual(cards, table.hashes());
});
