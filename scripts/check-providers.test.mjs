import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const real = JSON.parse(readFileSync('src/data/providers.json', 'utf8')).providers;
const entry = (name) => real.find((provider) => provider.name === name);

test('provider check reports each duplicated name once per file', () => {
  const dir = mkdtempSync(join(tmpdir(), 'provider-check-'));
  try {
    const data = join(dir, 'providers.json');
    const names = join(dir, 'cli-provider-names.txt');
    const check = (providerNames, cliNames, status) => {
      writeFileSync(data, JSON.stringify({ providers: providerNames.map(entry) }));
      writeFileSync(names, `${cliNames.join('\n')}\n`);
      const result = spawnSync(process.execPath, ['scripts/check-providers.mjs', data, names], { encoding: 'utf8' });
      assert.equal(result.status, status, result.stderr || result.stdout);
      assert.equal(result.stderr, '');
      return result.stdout.split('\n').filter(Boolean);
    };

    assert.deepEqual(check(['ChatGPT through Kogen Loop', 'Claude through Antigravity'], ['ChatGPT through Kogen Loop', 'Claude through Antigravity'], 0), []);

    assert.deepEqual(check(['ChatGPT through Kogen Loop', 'ChatGPT through Kogen Loop'], ['ChatGPT through Kogen Loop'], 1), [
      `provider ChatGPT through Kogen Loop is listed more than once in ${data}`,
    ]);
    assert.deepEqual(check(['ChatGPT through Kogen Loop'], ['ChatGPT through Kogen Loop', 'ChatGPT through Kogen Loop'], 1), [
      `CLI provider name ChatGPT through Kogen Loop is listed more than once in ${names}`,
    ]);

    const both = ['ChatGPT through Kogen Loop', 'Claude through Antigravity', 'ChatGPT through Kogen Loop', 'Claude through Antigravity', 'Claude through Antigravity'];
    assert.deepEqual(check(both, both, 1), [
      `provider ChatGPT through Kogen Loop is listed more than once in ${data}`,
      `provider Claude through Antigravity is listed more than once in ${data}`,
      `CLI provider name ChatGPT through Kogen Loop is listed more than once in ${names}`,
      `CLI provider name Claude through Antigravity is listed more than once in ${names}`,
    ]);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('provider check accepts the real provider files', () => {
  const result = spawnSync(process.execPath, ['scripts/check-providers.mjs'], { encoding: 'utf8' });
  assert.equal(result.status, 0, result.stdout);
  assert.equal(result.stdout, '');
  assert.equal(result.stderr, '');
});

test('provider check requires real YYYY-MM-DD dates only for connection tested roles', () => {
  const dir = mkdtempSync(join(tmpdir(), 'provider-check-'));
  try {
    const data = join(dir, 'providers.json');
    const names = join(dir, 'cli-provider-names.txt');
    const provider = (name, role, date, state = 'connection tested') => {
      const copy = structuredClone(entry(name));
      copy.roles[role] = { ...entry('Claude through Antigravity').roles.build, state, date };
      return copy;
    };
    const check = (providers, status) => {
      writeFileSync(data, JSON.stringify({ providers }));
      writeFileSync(names, `${providers.map(({ name }) => name).join('\n')}\n`);
      const result = spawnSync(process.execPath, ['scripts/check-providers.mjs', data, names], { encoding: 'utf8' });
      assert.equal(result.status, status, result.stderr || result.stdout);
      assert.equal(result.stderr, '');
      return result.stdout.split('\n').filter(Boolean);
    };
    const badLine = (date) => `provider Claude through Antigravity: role build has a date that is not YYYY-MM-DD: ${date}`;
    for (const date of ['18 Nov 2026', '2026-02-30', '2026-2-03', '2026-11-18 ', '2026-13-01', '2026-11-00', '2025-02-29', '1900-02-29']) {
      assert.deepEqual(check([provider('Claude through Antigravity', 'build', date)], 1), [badLine(date)]);
    }
    for (const date of ['2026-11-18', '2026-02-28', '2024-02-29', '2000-02-29']) {
      assert.deepEqual(check([provider('Claude through Antigravity', 'build', date)], 0), []);
    }
    assert.deepEqual(check([
      provider('Claude through Antigravity', 'build', '18 Nov 2026'),
      provider('Claude through Claude Code', 'review', '2026-02-30'),
    ], 1), [
      badLine('18 Nov 2026'),
      'provider Claude through Claude Code: role review has a date that is not YYYY-MM-DD: 2026-02-30',
    ]);
    for (const date of [undefined, '', '   ']) {
      assert.deepEqual(check([provider('Claude through Antigravity', 'build', date)], 1), [
        'provider Claude through Antigravity: role build is connection tested without date',
      ]);
    }
    assert.deepEqual(check([provider('Claude through Antigravity', 'build', '18 Nov 2026', 'configurable')], 0), []);
    const verified = structuredClone(entry('ChatGPT through Kogen Loop'));
    verified.roles.build.date = '18 Nov 2026';
    assert.deepEqual(check([verified], 0), []);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('provider check reports missing or unusable display fields, one line each', () => {
  const dir = mkdtempSync(join(tmpdir(), 'provider-check-'));
  try {
    const data = join(dir, 'providers.json');
    const names = join(dir, 'cli-provider-names.txt');
    const provider = (name, change = () => {}) => {
      const copy = structuredClone(entry(name));
      change(copy);
      return copy;
    };
    const check = (providers, status) => {
      writeFileSync(data, JSON.stringify({ providers }));
      writeFileSync(names, `${providers.map(({ name }) => name).join('\n')}\n`);
      const result = spawnSync(process.execPath, ['scripts/check-providers.mjs', data, names], { encoding: 'utf8' });
      assert.equal(result.status, status, result.stderr || result.stdout);
      assert.equal(result.stderr, '');
      return result.stdout.split('\n').filter(Boolean);
    };
    const hrefLine = (name, href) => `provider ${name}: instructions href is not an absolute https or relative-root URL: ${href}`;

    // A missing, null, non-object or array instructions value is one line, with no sub-field lines.
    for (const value of [undefined, null, 'docs', []]) {
      assert.deepEqual(check([provider('Claude through Kogen Loop', (p) => { p.instructions = value; })], 1), [
        'provider Claude through Kogen Loop: instructions is missing',
      ]);
    }

    // Every problem prints in one run, in provider order.
    assert.deepEqual(check([
      provider('ChatGPT through Kogen Loop', (p) => { p.account = ''; }),
      provider('Claude through Antigravity', (p) => { delete p.kind; }),
      provider('Claude through Kogen Loop', (p) => { p.instructions.label = '   '; }),
      provider('Claude through Claude Code', (p) => { p.account = 42; p.kind = '  '; }),
    ], 1), [
      'provider ChatGPT through Kogen Loop: account is missing or blank',
      'provider Claude through Antigravity: kind is missing or blank',
      'provider Claude through Kogen Loop: instructions label is missing or blank',
      'provider Claude through Claude Code: account is missing or blank',
      'provider Claude through Claude Code: kind is missing or blank',
    ]);

    // Link rules: docs and http are reported; https and relative-root links pass.
    const withHref = (name, href) => provider(name, (p) => { p.instructions.href = href; });
    assert.deepEqual(check([
      withHref('ChatGPT through Kogen Loop', 'docs'),
      withHref('Claude through Antigravity', 'http://example.com/setup'),
      withHref('Claude through Kogen Loop', 'https://example.com/setup'),
      withHref('Claude through Claude Code', '/get-started/#claude-subscription'),
      provider('Gemini through Antigravity', (p) => { delete p.instructions.href; }),
    ], 1), [
      hrefLine('ChatGPT through Kogen Loop', 'docs'),
      hrefLine('Claude through Antigravity', 'http://example.com/setup'),
      'provider Gemini through Antigravity: instructions href is missing or blank',
    ]);
    for (const href of ['ftp://example.com/', 'https://', '//example.com/x', 'https://example.com/a b', '/a b']) {
      assert.deepEqual(check([withHref('ChatGPT through Kogen Loop', href)], 1), [hrefLine('ChatGPT through Kogen Loop', href)]);
    }
    for (const href of ['/', '/get-started/', '/get-started/#antigravity', 'https://example.com/']) {
      assert.deepEqual(check([withHref('ChatGPT through Kogen Loop', href)], 0), []);
    }
    assert.deepEqual(check([withHref('ChatGPT through Kogen Loop', '   ')], 1), ['provider ChatGPT through Kogen Loop: instructions href is missing or blank']);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
