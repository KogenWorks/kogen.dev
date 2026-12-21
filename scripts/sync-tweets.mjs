import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { extname, join } from 'node:path';
import { fetchVxTweet } from '../src/lib/vxtwitter.mjs';

const contentDir = 'src/content';
const cachePath = 'src/data/tweets.json';
const refresh = process.argv.includes('--refresh');

function mdxFiles(dir) {
  const files = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) files.push(...mdxFiles(path));
    else if (entry.isFile() && extname(entry.name) === '.mdx') files.push(path);
  }
  return files;
}

const ids = [...new Set(
  ['notes', 'announcements']
    .flatMap((c) => mdxFiles(join(contentDir, c)))
    .flatMap((file) => [...readFileSync(file, 'utf8').matchAll(/<Tweet\s+id="(\d+)"/g)].map((m) => m[1])),
)].sort();

let existing = {};
try {
  existing = JSON.parse(readFileSync(cachePath, 'utf8'));
} catch {
  existing = {};
}

const next = {};
for (const id of ids) {
  if (!refresh && existing[id]) {
    next[id] = existing[id];
  } else {
    next[id] = await fetchVxTweet(id);
  }
}

writeFileSync(cachePath, `${JSON.stringify(next, null, 2)}\n`);
console.log(`Synced ${ids.length} tweets to ${cachePath}`);
