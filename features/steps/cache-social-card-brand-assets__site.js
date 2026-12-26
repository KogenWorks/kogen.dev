import { createRequire } from 'node:module';
import { spawnSync } from 'node:child_process';
import { copyFileSync, cpSync, mkdtempSync, readdirSync, readFileSync, rmSync, symlinkSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, delimiter, dirname, join } from 'node:path';
import assert from 'node:assert/strict';

const require = createRequire(import.meta.url);
const { Given, When, Then } = require('@cucumber/cucumber');

const P = 'cache-social-card-brand-assets';
const MODULE = 'src/lib/social-card.ts';
const BASELINE = '.kogen/intents/cache-social-card-brand-assets/baseline-social-card.ts';
const DRIVER = 'features/steps/cache-social-card-brand-assets__driver/main.mjs';
const KIT = 'public/brand/brand-kogen-m1-mark-light.svg';
const WORDMARK = 'public/brand/brand-kogen-m1-lockup-light.svg';
const READ_CALL = /\b(?:readFile|readFileSync|createReadStream|openSync|open|readSync)\s*\(/;

const SOCIAL_DIRS = ['dist/notes/social', 'dist/announcements/social'];
const tempDirs = [];

process.on('exit', () => {
  for (const dir of tempDirs) rmSync(dir, { recursive: true, force: true });
});

function pngNames(dir) {
  return readdirSync(dir).filter(name => name.endsWith('.png')).sort();
}

// Copies the repository (without node_modules, .git, dist and .kogen) to a temporary directory, optionally puts the
// social card module from before this change in place, runs npm run build there and returns the directory.
function buildCopy(label, useBaselineModule) {
  const dir = mkdtempSync(join(tmpdir(), `${P}-${label}-`));
  tempDirs.push(dir);
  const root = process.cwd();
  cpSync(root, dir, {
    recursive: true,
    filter: source => !['node_modules', '.git', 'dist', '.kogen', '.astro'].includes(basename(source)) || source !== join(root, basename(source)),
  });
  symlinkSync(join(root, 'node_modules'), join(dir, 'node_modules'));
  if (useBaselineModule) copyFileSync(join(root, BASELINE), join(dir, MODULE));
  const result = spawnSync('npm', ['run', 'build'], {
    cwd: dir,
    encoding: 'utf8',
    timeout: 100000,
    env: { ...process.env, PATH: `${dirname(process.execPath)}${delimiter}${process.env.PATH}` },
  });
  assert.equal(result.status, 0, `${P}: npm run build in the ${label} copy exited ${result.status} (signal ${result.signal}${result.error ? `, ${result.error}` : ''}). Output:\n${(result.stdout || '').slice(-2000)}${(result.stderr || '').slice(-2000)}`);
  return dir;
}

function runDriver(mode, modulePath, input) {
  const result = spawnSync(process.execPath, [DRIVER, mode, modulePath], {
    cwd: process.cwd(),
    encoding: 'utf8',
    timeout: 100000,
    input: input === undefined ? '' : JSON.stringify(input),
  });
  const command = `node ${DRIVER} ${mode} ${modulePath}`;
  assert.equal(result.status, 0, `${P}: ${command} exited ${result.status} (signal ${result.signal}${result.error ? `, ${result.error}` : ''}). Output:\n${result.stdout}${result.stderr}`);
  try {
    return JSON.parse(result.stdout);
  } catch {
    assert.fail(`${P}: ${command} did not print JSON. Output:\n${result.stdout}${result.stderr}`);
  }
}

// Returns the source of the exported card-rendering function split into its body and the rest of the module.
function splitRenderer(source) {
  const start = source.search(/export\s+(?:async\s+)?function\s+socialCard\b|export\s+const\s+socialCard\b/);
  assert.ok(start >= 0, `${P}: ${MODULE} has no exported socialCard function`);
  let i = source.indexOf('(', start);
  let depth = 0;
  for (; i < source.length; i += 1) {
    if (source[i] === '(') depth += 1;
    if (source[i] === ')') {
      depth -= 1;
      if (depth === 0) break;
    }
  }
  const open = source.indexOf('{', i);
  assert.ok(open >= 0, `${P}: cannot find the body of socialCard in ${MODULE}`);
  depth = 0;
  let close = open;
  for (; close < source.length; close += 1) {
    if (source[close] === '{') depth += 1;
    if (source[close] === '}') {
      depth -= 1;
      if (depth === 0) break;
    }
  }
  return { body: source.slice(open, close + 1), rest: source.slice(0, open) + source.slice(close + 1) };
}

function frontmatterTitle(file) {
  const match = readFileSync(file, 'utf8').match(/^title:\s*(.+?)\s*$/m);
  if (!match) return null;
  return match[1].replace(/^(["'])(.*)\1$/, '$2');
}

function contentCards() {
  const cards = [];
  for (const [dir, card] of [['notes', { label: 'Note', date: '8 December 2026' }], ['announcements', { label: 'Announcement' }]]) {
    for (const name of readdirSync(join('src/content', dir)).filter(n => /\.mdx?$/.test(n)).sort()) {
      const title = frontmatterTitle(join('src/content', dir, name));
      if (title) cards.push({ title, ...card });
    }
  }
  cards.push({ title: 'Fish & <chips> "quoted" and a much longer title that wraps over three lines', label: 'Note', date: 'Draft' });
  return cards;
}

Given('cache-social-card-brand-assets: the source of src\\/lib\\/social-card.ts', function () {
  this.source = readFileSync(MODULE, 'utf8');
});

Then('cache-social-card-brand-assets: the exported card-rendering function body contains no file read', function () {
  const { body } = splitRenderer(this.source);
  const match = body.match(READ_CALL);
  assert.ok(!match, `${P}: the body of socialCard in ${MODULE} still contains the file read call "${match?.[0]}"`);
});

Then('cache-social-card-brand-assets: the module reads both brand files outside that function', function () {
  const { rest } = splitRenderer(this.source);
  assert.ok(READ_CALL.test(rest), `${P}: ${MODULE} has no file read call outside socialCard`);
  assert.ok(rest.includes('brand-kogen-m1-mark-light.svg'), `${P}: ${MODULE} does not read ${KIT} outside socialCard`);
  assert.ok(rest.includes('brand-kogen-m1-lockup-light.svg'), `${P}: ${MODULE} does not read ${WORDMARK} outside socialCard`);
});

When('cache-social-card-brand-assets: I import src\\/lib\\/social-card.ts with brand file reads counted and render five cards with different titles at the same time', function () {
  this.run = runDriver('count', MODULE);
});

Then('cache-social-card-brand-assets: no brand file has been read before the first card is rendered', function () {
  assert.deepEqual(this.run.afterImport, { kit: 0, wordmark: 0 }, `${P}: importing ${MODULE} already read brand files (counts after import)`);
});

Then('cache-social-card-brand-assets: all five cards are 1200 by 630 PNG images', function () {
  assert.equal(this.run.pngs.length, 5, `${P}: expected five rendered cards, got ${JSON.stringify(this.run)}`);
  for (const png of this.run.pngs) assert.deepEqual(png, { format: 'png', width: 1200, height: 630 }, `${P}: unexpected card image ${JSON.stringify(png)}`);
});

Then('cache-social-card-brand-assets: public\\/brand\\/brand-kogen-m1-mark-light.svg was read exactly once and public\\/brand\\/brand-kogen-m1-lockup-light.svg was read exactly once', function () {
  assert.deepEqual(this.run.final, { kit: 1, wordmark: 1 }, `${P}: reads of ${KIT} (kit) and ${WORDMARK} (wordmark) while rendering five concurrent cards`);
});

When('cache-social-card-brand-assets: I import src\\/lib\\/social-card.ts with the first read of public\\/brand\\/brand-kogen-m1-mark-light.svg failing and render a card, then render it again twice', function () {
  this.run = runDriver('failfirst', MODULE);
});

Then('cache-social-card-brand-assets: the first render is rejected', function () {
  assert.equal(this.run.firstRejected, true, `${P}: the render did not reject although the first read of ${KIT} failed: ${JSON.stringify(this.run)}`);
});

Then('cache-social-card-brand-assets: the second render returns a valid 1200 by 630 PNG', function () {
  assert.deepEqual(this.run.second, { format: 'png', width: 1200, height: 630 }, `${P}: the render after the failed read did not return a valid PNG: ${JSON.stringify(this.run)}`);
});

Then('cache-social-card-brand-assets: the third render succeeds without reading either brand file again', function () {
  assert.equal(this.run.thirdOk, true, `${P}: the third render failed: ${JSON.stringify(this.run)}`);
  assert.deepEqual(this.run.afterThird, this.run.afterSecond, `${P}: the third render read brand files again; counts after the second render ${JSON.stringify(this.run.afterSecond)}, after the third ${JSON.stringify(this.run.afterThird)}`);
});

When('cache-social-card-brand-assets: I run npm run build on a copy of the repository as it is and on a copy that uses the social card module from before this change', function () {
  this.after = buildCopy('after', false);
  this.before = buildCopy('before', true);
});

Then('cache-social-card-brand-assets: every PNG under dist\\/notes\\/social and dist\\/announcements\\/social is 1200 by 630 and byte-identical to the one built from the module before this change', function () {
  for (const dir of SOCIAL_DIRS) {
    const names = pngNames(join(this.before, dir));
    assert.ok(names.length > 0, `${P}: the build from the module before this change produced no PNG under ${dir}`);
    assert.deepEqual(pngNames(join(this.after, dir)), names, `${P}: ${dir} holds different PNG files than the build from the module before this change`);
    for (const name of names) {
      const before = readFileSync(join(this.before, dir, name));
      const after = readFileSync(join(this.after, dir, name));
      assert.deepEqual([after.readUInt32BE(16), after.readUInt32BE(20)], [1200, 630], `${P}: ${dir}/${name} is not a 1200 by 630 PNG`);
      assert.ok(after.equals(before), `${P}: ${dir}/${name} differs from the PNG built from the module before this change (${after.length} bytes against ${before.length})`);
    }
  }
});

When('cache-social-card-brand-assets: I render a card for every note and announcement title with src\\/lib\\/social-card.ts and count brand file reads', function () {
  const cards = contentCards();
  assert.ok(cards.length > 1, `${P}: expected note and announcement titles under src/content, found ${cards.length - 1}`);
  this.cards = cards;
  this.render = runDriver('render', MODULE, cards);
});

Then('cache-social-card-brand-assets: those renders read each brand file at most once', function () {
  assert.equal(this.render.results.filter(r => r.sha256).length > 0, true, `${P}: no card was rendered: ${JSON.stringify(this.render.results[0])}`);
  assert.ok(this.render.final.kit <= 1 && this.render.final.wordmark <= 1, `${P}: rendering ${this.cards.length} cards read ${KIT} ${this.render.final.kit} times and ${WORDMARK} ${this.render.final.wordmark} times`);
});
