// Usage: node scripts/check-providers.mjs [providers.json] [cli-provider-names.txt]
import { readFileSync } from 'node:fs';

const dataPath = process.argv[2] ?? 'src/data/providers.json';
const namesPath = process.argv[3] ?? 'src/data/cli-provider-names.txt';
const problems = [];

let providers = [];
let names = [];
try {
  const data = JSON.parse(readFileSync(dataPath, 'utf8'));
  providers = Array.isArray(data?.providers) ? data.providers : [];
  if (!Array.isArray(data?.providers)) problems.push(`${dataPath}: "providers" is not a list`);
  names = readFileSync(namesPath, 'utf8').split('\n').map((line) => line.trim()).filter(Boolean);
} catch (error) {
  problems.push(`cannot read provider files: ${error.message}`);
}

const providerNames = providers.map((provider) => provider?.name);
for (const name of names) {
  if (!providerNames.includes(name)) problems.push(`CLI provider name ${name} has no provider in ${dataPath}`);
}
for (const name of providerNames) {
  if (!names.includes(name)) problems.push(`provider ${name} is not a CLI provider name in ${namesPath}`);
}
const repeated = (list) => [...new Set(list.filter((name, index) => list.indexOf(name) !== index))];
for (const name of repeated(providerNames.filter((name) => typeof name === 'string'))) {
  problems.push(`provider ${name} is listed more than once in ${dataPath}`);
}
for (const name of repeated(names)) {
  problems.push(`CLI provider name ${name} is listed more than once in ${namesPath}`);
}
const states = ['configurable', 'connection tested', 'role verified'];
const filled = (value) => typeof value === 'string' && value.trim() !== '';
const calendarDate = (value) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
};
const usableHref = (href) => {
  if (/\s/.test(href)) return false;
  if (href.startsWith('/')) return !href.startsWith('//');
  if (!href.startsWith('https://')) return false;
  try {
    return new URL(href).hostname !== '';
  } catch {
    return false;
  }
};
for (const provider of providers) {
  const label = `provider ${provider?.name}`;
  for (const [field, value] of [['account', provider?.account], ['kind', provider?.kind]]) {
    if (!filled(value)) problems.push(`${label}: ${field} is missing or blank`);
  }
  const instructions = provider?.instructions;
  if (!instructions || typeof instructions !== 'object' || Array.isArray(instructions)) {
    problems.push(`${label}: instructions is missing`);
  } else {
    if (!filled(instructions.label)) problems.push(`${label}: instructions label is missing or blank`);
    if (!filled(instructions.href)) {
      problems.push(`${label}: instructions href is missing or blank`);
    } else if (!usableHref(instructions.href)) {
      problems.push(`${label}: instructions href is not an absolute https or relative-root URL: ${instructions.href}`);
    }
  }
  for (const role of ['shape', 'build', 'review']) {
    const entry = provider?.roles?.[role];
    const where = `provider ${provider?.name}: role ${role}`;
    if (!entry || typeof entry !== 'object') {
      problems.push(`${where} is missing`);
      continue;
    }
    if (!states.includes(entry.state)) problems.push(`${where} has no valid state`);
    if (entry.state === 'role verified') {
      for (const field of ['model', 'effort', 'record']) {
        if (!filled(entry[field])) problems.push(`${where} is role verified without ${field}`);
      }
    }
    if (entry.state === 'connection tested') {
      for (const field of ['model', 'effort', 'date']) {
        if (!filled(entry[field])) problems.push(`${where} is connection tested without ${field}`);
      }
      if (filled(entry.date) && !calendarDate(entry.date)) {
        problems.push(`${where} has a date that is not YYYY-MM-DD: ${entry.date}`);
      }
    }
  }
}

if (problems.length > 0) {
  for (const problem of problems) console.log(problem);
  process.exit(1);
}
