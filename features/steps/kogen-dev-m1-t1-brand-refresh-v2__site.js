import { createRequire } from 'node:module';
import { spawnSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { delimiter, dirname, join } from 'node:path';
import assert from 'node:assert/strict';

const require = createRequire(import.meta.url);
const { Given, When, Then } = require('@cucumber/cucumber');

const P = 'kogen-dev-m1-t1-brand-refresh-v2';

function readText(path) {
  assert.ok(existsSync(path), `${P}: expected file ${path} to exist`);
  return readFileSync(path, 'utf8');
}

function listFilesRecursive(dir) {
  const results = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) results.push(...listFilesRecursive(full));
    else if (entry.isFile()) results.push(full);
  }
  return results;
}

function runCommand(cmd, args) {
  const result = spawnSync(cmd, args, {
    cwd: process.cwd(),
    encoding: 'utf8',
    timeout: 110000,
    env: { ...process.env, PATH: `${dirname(process.execPath)}${delimiter}${process.env.PATH}` },
  });
  return {
    command: `${cmd} ${args.join(' ')}`,
    status: result.status,
    signal: result.signal,
    error: result.error ? String(result.error) : '',
    output: `${result.stdout || ''}${result.stderr || ''}`,
  };
}

Given('kogen-dev-m1-t1-brand-refresh-v2: the stylesheet {string} is read', function (path) {
  this.filePath = path;
  this.fileContent = readText(path);
});

Then(
  'kogen-dev-m1-t1-brand-refresh-v2: the file defines all required palette tokens {string}, {string}, {string}, {string}, {string}, {string}, {string}, and {string}',
  function (c1, c2, c3, c4, c5, c6, c7, c8) {
    const lower = this.fileContent.toLowerCase();
    const missing = [c1, c2, c3, c4, c5, c6, c7, c8].filter(token => !lower.includes(token.toLowerCase()));
    assert.deepEqual(missing, [], `${P}: ${this.filePath} is missing palette tokens: ${missing.join(', ')}`);
  },
);

Then(
  'kogen-dev-m1-t1-brand-refresh-v2: the file contains none of the legacy palette values {string}, {string}, {string}, or {string}',
  function (c1, c2, c3, c4) {
    const lower = this.fileContent.toLowerCase();
    const present = [c1, c2, c3, c4].filter(token => lower.includes(token.toLowerCase()));
    assert.deepEqual(present, [], `${P}: ${this.filePath} still contains legacy palette values: ${present.join(', ')}`);
  },
);

Given('kogen-dev-m1-t1-brand-refresh-v2: the source files {string} and {string} are read', function (first, second) {
  this.files = {
    [first]: readText(first),
    [second]: readText(second),
  };
});

Then('kogen-dev-m1-t1-brand-refresh-v2: both files reference {string}', function (needle) {
  for (const [path, content] of Object.entries(this.files)) {
    assert.ok(content.includes(needle), `${P}: ${path} does not reference ${needle}`);
  }
});

Then('kogen-dev-m1-t1-brand-refresh-v2: both files link the favicon {string}', function (href) {
  const expected = `href="${href}"`;
  for (const [path, content] of Object.entries(this.files)) {
    assert.ok(content.includes(expected), `${P}: ${path} does not contain ${expected}`);
  }
});

Then('kogen-dev-m1-t1-brand-refresh-v2: both files reference an M1 mark or lockup asset matching {string}', function (pattern) {
  const regex = new RegExp(pattern);
  for (const [path, content] of Object.entries(this.files)) {
    assert.ok(regex.test(content), `${P}: ${path} does not match /${pattern}/`);
  }
});

Then('kogen-dev-m1-t1-brand-refresh-v2: neither file references {string}', function (needle) {
  for (const [path, content] of Object.entries(this.files)) {
    assert.ok(!content.includes(needle), `${P}: ${path} must not reference ${needle}`);
  }
});

Then('kogen-dev-m1-t1-brand-refresh-v2: {string} contains the Graphite ink color {string}', function (path, hex) {
  const content = this.files?.[path] ?? readText(path);
  assert.ok(content.toLowerCase().includes(hex.toLowerCase()), `${P}: ${path} does not contain ${hex}`);
});

Given('kogen-dev-m1-t1-brand-refresh-v2: the source file {string} is read', function (path) {
  this.filePath = path;
  this.fileContent = readText(path);
});

Then('kogen-dev-m1-t1-brand-refresh-v2: {string} references {string} inside a figure with a figcaption', function (path, asset) {
  const content = this.filePath === path ? this.fileContent : readText(path);
  const figureMatch = content.match(/<figure\b[^>]*>([\s\S]*?)<\/figure>/i);
  assert.ok(figureMatch, `${P}: ${path} has no <figure> element`);
  assert.ok(figureMatch[1].includes(asset), `${P}: <figure> in ${path} does not reference ${asset}`);
  const captionMatch = figureMatch[1].match(/<figcaption\b[^>]*>([\s\S]*?)<\/figcaption>/i);
  assert.ok(captionMatch && captionMatch[1].trim().length > 0, `${P}: <figure> in ${path} has no non-empty <figcaption>`);
});

Given('kogen-dev-m1-t1-brand-refresh-v2: the production build and image check tests are ready to run', function () {
  assert.ok(existsSync('package.json'), `${P}: package.json is missing`);
  assert.ok(existsSync('tests/check-images.test.mjs'), `${P}: tests/check-images.test.mjs is missing`);
});

When('kogen-dev-m1-t1-brand-refresh-v2: I run the production build and {string}', { timeout: 120000 }, function (testPath) {
  this.buildRun = runCommand('npm', ['run', 'build']);
  this.testRun = runCommand(process.execPath, ['--test', testPath]);
});

Then('kogen-dev-m1-t1-brand-refresh-v2: the production build and image check tests both exit 0', function () {
  assert.equal(
    this.buildRun.status,
    0,
    `${P}: ${this.buildRun.command} exited ${this.buildRun.status} (signal ${this.buildRun.signal} ${this.buildRun.error}). Output:\n${this.buildRun.output.slice(-2000)}`,
  );
  assert.equal(
    this.testRun.status,
    0,
    `${P}: ${this.testRun.command} exited ${this.testRun.status} (signal ${this.testRun.signal} ${this.testRun.error}). Output:\n${this.testRun.output.slice(-2000)}`,
  );
  const testsMatch = this.testRun.output.match(/(?:ℹ|#)\s*tests\s+(\d+)/);
  const failMatch = this.testRun.output.match(/(?:ℹ|#)\s*fail\s+(\d+)/);
  assert.ok(testsMatch && Number(testsMatch[1]) > 0, `${P}: ${this.testRun.command} executed 0 tests:\n${this.testRun.output}`);
  assert.ok(failMatch && Number(failMatch[1]) === 0, `${P}: ${this.testRun.command} reported failures:\n${this.testRun.output}`);
});

Then(
  'kogen-dev-m1-t1-brand-refresh-v2: {string} declares og:image {string} at {int} by {int} and matching twitter:image',
  function (htmlPath, imageUrl, width, height) {
    const html = readText(htmlPath);
    assert.ok(html.includes(`property="og:image" content="${imageUrl}"`), `${P}: ${htmlPath} missing og:image=${imageUrl}`);
    assert.ok(html.includes(`property="og:image:width" content="${width}"`), `${P}: ${htmlPath} missing og:image:width=${width}`);
    assert.ok(html.includes(`property="og:image:height" content="${height}"`), `${P}: ${htmlPath} missing og:image:height=${height}`);
    assert.ok(html.includes(`name="twitter:image" content="${imageUrl}"`), `${P}: ${htmlPath} missing twitter:image=${imageUrl}`);
  },
);

Then('kogen-dev-m1-t1-brand-refresh-v2: {string} renders {string} and {string} renders {string}', function (firstPath, firstAsset, secondPath, secondAsset) {
  assert.ok(readText(firstPath).includes(firstAsset), `${P}: ${firstPath} does not render ${firstAsset}`);
  assert.ok(readText(secondPath).includes(secondAsset), `${P}: ${secondPath} does not render ${secondAsset}`);
});

Then('kogen-dev-m1-t1-brand-refresh-v2: no file under {string} contains the spelling {string}', function (dir, forbidden) {
  const regex = new RegExp(forbidden, 'i');
  const hits = [];
  for (const file of listFilesRecursive(dir)) {
    if (regex.test(readFileSync(file, 'utf8'))) hits.push(file);
  }
  assert.deepEqual(hits, [], `${P}: found "${forbidden}" in: ${hits.join(', ')}`);
});
