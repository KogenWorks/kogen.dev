import { execFile } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { parse } from './html.mjs';
import { fixtures, variants } from './fixtures.mjs';

const run = promisify(execFile);
export const root = fileURLToPath(new URL('../../', import.meta.url));
export const work = process.env.SPEC_WORK;
const python = process.env.SPEC_PYTHON;

export function write(base, files) {
  for (const [path, content] of Object.entries(files)) {
    mkdirSync(dirname(join(base, path)), { recursive: true });
    writeFileSync(join(base, path), content);
  }
  return base;
}

export const scratch = (files = {}) => write(mkdtempSync(join(work, 'case-')), files);

export async function command(args, { cwd = root, env = {}, bin = process.execPath } = {}) {
  try {
    const { stdout, stderr } = await run(bin, args, { cwd, env: { ...process.env, ...env }, maxBuffer: 1 << 24 });
    return { code: 0, output: stdout + stderr };
  } catch (error) {
    return { code: error.code, output: `${error.stdout}${error.stderr}` };
  }
}

async function build(name) {
  const { env, generate } = variants[name];
  const site = join(work, name);
  for (const path of ['src', 'public', 'scripts', 'lib', 'functions', 'astro.config.mjs', 'tsconfig.json', 'package.json', 'agent-site.json']) {
    cpSync(join(root, path), join(site, path), { recursive: true, dereference: true });
  }
  mkdirSync(join(site, 'node_modules'));
  for (const entry of readdirSync(join(root, 'node_modules'))) {
    if (!['.astro', '.vite', '.cache'].includes(entry)) symlinkSync(join(root, 'node_modules', entry), join(site, 'node_modules', entry));
  }
  rmSync(join(site, 'src/content'), { recursive: true });
  write(site, fixtures());
  const steps = [() => command(['node_modules/astro/bin/astro.mjs', 'build'], { cwd: site, env })];
  if (generate) steps.push(() => command(['scripts/build-agent-content.py'], { cwd: site, env, bin: python }));
  for (const step of steps) {
    const { code, output } = await step();
    if (code !== 0) throw new Error(`${name} build failed:\n${output}`);
  }
  return new Site(join(site, 'dist'));
}

class Site {
  constructor(dist) {
    this.dist = dist;
    this.files = readdirSync(dist, { recursive: true, withFileTypes: true }).filter(entry => entry.isFile()).map(entry => relative(dist, join(entry.parentPath, entry.name)));
    this.cache = new Map();
  }

  has(path) { return existsSync(join(this.dist, path)); }
  read(path) { return readFileSync(join(this.dist, path), 'utf8'); }
  bytes(path) { return readFileSync(join(this.dist, path)); }

  page(route) {
    if (!this.cache.has(route)) this.cache.set(route, parse(this.read(route === '/404.html' ? '404.html' : `${route.slice(1)}index.html`)));
    return this.cache.get(route);
  }

  get routes() {
    return this.files.filter(file => file === 'index.html' || file.endsWith('/index.html')).map(file => `/${file.slice(0, -'index.html'.length)}`).sort();
  }
}

const builds = new Map();
export function site(name = 'production') {
  if (!builds.has(name)) builds.set(name, build(name));
  return builds.get(name);
}
