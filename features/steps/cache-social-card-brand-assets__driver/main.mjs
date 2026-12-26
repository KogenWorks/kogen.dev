// Driver for the cache-social-card-brand-assets acceptance steps.
// Usage: node main.mjs <count|failfirst|render> <path of the social card module>
// "render" reads a JSON array of {title,label,date} from stdin.
// Prints one JSON object on stdout. Run it with the repository root as the working directory.
import fs from 'node:fs';
import { syncBuiltinESMExports } from 'node:module';
import { createHash } from 'node:crypto';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
import sharp from 'sharp';

const [mode, modulePath] = process.argv.slice(2);
const BRAND = { kit: 'public/brand/brand-kogen-m1-mark-light.svg', wordmark: 'public/brand/brand-kogen-m1-lockup-light.svg' };
const counts = { kit: 0, wordmark: 0 };
let failNextKitRead = mode === 'failfirst';

const originalPromisesRead = fs.promises.readFile;
const originalCallbackRead = fs.readFile;
const originalSyncRead = fs.readFileSync;

function inspect(target) {
  const path = (target instanceof URL ? fileURLToPath(target) : String(target)).replaceAll('\\', '/');
  for (const key of Object.keys(BRAND)) {
    if (path.endsWith(BRAND[key])) {
      counts[key] += 1;
      if (key === 'kit' && failNextKitRead) {
        failNextKitRead = false;
        return Object.assign(new Error('injected brand file read failure'), { code: 'EIO' });
      }
    }
  }
  return null;
}

fs.promises.readFile = async function (target, ...rest) {
  const error = inspect(target);
  if (error) throw error;
  return originalPromisesRead.call(fs.promises, target, ...rest);
};
fs.readFileSync = function (target, ...rest) {
  const error = inspect(target);
  if (error) throw error;
  return originalSyncRead.call(fs, target, ...rest);
};
fs.readFile = function (target, ...rest) {
  const error = inspect(target);
  if (error) return process.nextTick(rest.at(-1), error);
  return originalCallbackRead.call(fs, target, ...rest);
};
syncBuiltinESMExports();

const { socialCard } = await import(pathToFileURL(resolve(modulePath)).href);
const snapshot = () => ({ ...counts });
const out = { afterImport: snapshot() };

async function describePng(buffer) {
  const meta = await sharp(buffer).metadata();
  return { format: meta.format, width: meta.width, height: meta.height };
}

if (mode === 'count') {
  const titles = ['Alpha card', 'Bravo card', 'Charlie card', 'Delta card', 'Echo card'];
  const pngs = await Promise.all(titles.map(title => socialCard({ title, label: 'Note', date: '1 January 2026' })));
  out.pngs = await Promise.all(pngs.map(describePng));
  out.final = snapshot();
} else if (mode === 'failfirst') {
  const card = { title: 'Retry after failure', label: 'Note', date: '1 January 2026' };
  try {
    await socialCard(card);
    out.firstRejected = false;
  } catch (error) {
    out.firstRejected = true;
    out.firstError = String(error?.message ?? error);
  }
  try {
    out.second = await describePng(await socialCard(card));
  } catch (error) {
    out.second = { error: String(error?.message ?? error) };
  }
  out.afterSecond = snapshot();
  try {
    await socialCard(card);
    out.thirdOk = true;
  } catch (error) {
    out.thirdOk = false;
  }
  out.afterThird = snapshot();
} else if (mode === 'render') {
  const cards = JSON.parse(fs.readFileSync(0, 'utf8'));
  out.results = [];
  for (const card of cards) {
    try {
      const png = await socialCard(card);
      out.results.push({ title: card.title, sha256: createHash('sha256').update(png).digest('hex'), ...(await describePng(png)) });
    } catch (error) {
      out.results.push({ title: card.title, error: String(error?.message ?? error) });
    }
  }
  out.final = snapshot();
} else {
  throw new Error(`unknown mode ${mode}`);
}
process.stdout.write(JSON.stringify(out));
