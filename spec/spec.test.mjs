import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { parseFeature } from './lib/gherkin.mjs';

const folder = name => new URL(`./${name}/`, import.meta.url);
const read = name => readdirSync(folder(name)).sort().map(file => [file, readFileSync(new URL(file, folder(name)), 'utf8')]);
const scenarios = read('features').flatMap(([file, text]) => parseFeature(text, file));
const promises = read('prose').flatMap(([, text]) => [...text.matchAll(/^## ([A-Z]+-\d+)\b/gm)].map(match => match[1]));
const bindings = (await Promise.all(readdirSync(folder('steps')).sort().map(file => import(new URL(file, folder('steps')))))).flatMap(module => module.default);
const matches = step => bindings.filter(([pattern]) => pattern.test(step.text));

test('every promise has exactly one scenario', () => {
  assert.deepEqual(scenarios.map(entry => entry.name.split(' ')[0]).sort(), [...promises].sort());
  assert.equal(new Set(promises).size, promises.length);
});

test('every step is bound once and every binding is used', () => {
  const steps = scenarios.flatMap(entry => entry.steps);
  for (const step of steps) assert.equal(matches(step).length, 1, `${step.where}: ${step.text}`);
  for (const [pattern] of bindings) assert.ok(steps.some(step => pattern.test(step.text)), `unused ${pattern}`);
});

for (const scenario of scenarios) {
  test(scenario.name, async () => {
    const context = {};
    for (const step of scenario.steps) {
      const [pattern, run] = matches(step)[0];
      await run(context, step.text.match(pattern), step.rows);
    }
  });
}
