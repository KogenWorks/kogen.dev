import { createRequire } from 'node:module';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { delimiter, dirname, join } from 'node:path';
import assert from 'node:assert/strict';

const require = createRequire(import.meta.url);
const { Given, When, Then } = require('@cucumber/cucumber');

const P = 'kogen-dev-studio-page-v2';

const SEAT_LINE = 'Up to 5 seats per workspace. Need more? Email almir@optimum.ba.';
const REFUND_LINE = 'All sales are final. No refunds once your license key is issued.';

const TEST_CHECKOUT_URLS = {
  PUBLIC_STUDIO_CHECKOUT_FOUNDING_URL: 'https://checkout.example.test/studio/founding',
  PUBLIC_STUDIO_CHECKOUT_SOLO_URL: 'https://checkout.example.test/studio/solo',
  PUBLIC_STUDIO_CHECKOUT_TEAM_URL: 'https://checkout.example.test/studio/team',
  PUBLIC_STUDIO_CHECKOUT_SETUP_URL: 'https://checkout.example.test/studio/setup',
};

function readText(path) {
  assert.ok(existsSync(path), `${P}: expected file ${path} to exist`);
  return readFileSync(path, 'utf8');
}

function runCommand(cmd, args, extraEnv = {}) {
  const env = { ...process.env, PATH: `${dirname(process.execPath)}${delimiter}${process.env.PATH}` };
  for (const [key, value] of Object.entries(extraEnv)) {
    if (value === undefined) delete env[key];
    else env[key] = value;
  }
  const result = spawnSync(cmd, args, {
    cwd: process.cwd(),
    encoding: 'utf8',
    timeout: 110000,
    env,
  });
  return {
    command: `${cmd} ${args.join(' ')}`,
    status: result.status,
    signal: result.signal,
    error: result.error ? String(result.error) : '',
    output: `${result.stdout || ''}${result.stderr || ''}`,
  };
}

function mainElement(html, label) {
  const match = html.match(/<main\b[\s\S]*?<\/main>/);
  assert.ok(match, `${P}: ${label} has no <main> element`);
  return match[0];
}

Given('kogen-dev-studio-page-v2: the locked Studio brand assets exist under {string}', function (dir) {
  const required = [
    'brand-studio-m1-mark-light.svg',
    'brand-studio-m1-mark-dark.svg',
    'brand-studio-m1-lockup-light.svg',
    'brand-studio-m1-lockup-dark.svg',
    'brand-studio-m1-favicon.svg',
    'brand-studio-m1-og.png',
  ];
  for (const name of required) {
    assert.ok(existsSync(join(dir, name)), `${P}: locked brand asset ${join(dir, name)} is missing`);
  }
});

Then(
  'kogen-dev-studio-page-v2: {string} exists and renders {string}, {string}, and {string}',
  function (path, markAsset, lockupAsset, ogAsset) {
    const content = readText(path);
    for (const asset of [markAsset, lockupAsset, ogAsset]) {
      assert.ok(content.includes(asset), `${P}: ${path} does not reference ${asset}`);
    }
  },
);

Then(
  'kogen-dev-studio-page-v2: {string} states the product summary terms {string}, {string}, {string}, and the pricing tiers {string}, {string}, {string}, and {string}',
  function (path, t1, t2, t3, p1, p2, p3, p4) {
    const content = readText(path);
    const missing = [t1, t2, t3, p1, p2, p3, p4].filter((needle) => !content.includes(needle));
    assert.deepEqual(missing, [], `${P}: ${path} is missing required terms: ${missing.join(', ')}`);
  },
);

Then(
  'kogen-dev-studio-page-v2: {string} contains the verbatim seat and refund lines and license delivery addresses {string} and {string}',
  function (path, licenseEmail, replyEmail) {
    const content = readText(path);
    assert.ok(content.includes(SEAT_LINE), `${P}: ${path} is missing verbatim line: ${SEAT_LINE}`);
    assert.ok(content.includes(REFUND_LINE), `${P}: ${path} is missing verbatim line: ${REFUND_LINE}`);
    assert.ok(content.includes(licenseEmail), `${P}: ${path} is missing ${licenseEmail}`);
    assert.ok(content.includes(replyEmail), `${P}: ${path} is missing ${replyEmail}`);
  },
);

Then(
  'kogen-dev-studio-page-v2: {string} contains no forbidden terms {string}, {string}, {string}, {string}, {string}, or a live {string} issues intake link',
  function (path, f1, f2, f3, f4, f5, stackDomain) {
    const content = readText(path);
    const lower = content.toLowerCase();
    const found = [f1, f2, f3, f4, f5].filter((needle) => lower.includes(needle.toLowerCase()));
    assert.deepEqual(found, [], `${P}: ${path} contains forbidden terms: ${found.join(', ')}`);
    const escapedDomain = stackDomain.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const intakePattern = new RegExp(`${escapedDomain}.*issue`, 'i');
    assert.ok(!intakePattern.test(content), `${P}: ${path} must not include a live ${stackDomain} issues intake CTA`);
  },
);

Given('kogen-dev-studio-page-v2: the repository root is ready for environment documentation', function () {
  assert.ok(existsSync('package.json'), `${P}: package.json is missing`);
});

Then(
  'kogen-dev-studio-page-v2: {string} exists and documents {string}, {string}, {string}, and {string}',
  function (path, v1, v2, v3, v4) {
    const content = readText(path);
    const missing = [v1, v2, v3, v4].filter((name) => !content.includes(name));
    assert.deepEqual(missing, [], `${P}: ${path} is missing environment variables: ${missing.join(', ')}`);
  },
);

Given('kogen-dev-studio-page-v2: the layout, footer, and sitemap sources exist', function () {
  for (const path of ['src/layouts/Base.astro', 'src/components/SiteInformationLinks.astro', 'src/pages/sitemap.xml.ts']) {
    assert.ok(existsSync(path), `${P}: expected ${path} to exist`);
  }
});

Then('kogen-dev-studio-page-v2: {string} and {string} link to {string}', function (layoutPath, footerPath, href) {
  const needle = `href="${href}"`;
  assert.ok(readText(layoutPath).includes(needle), `${P}: ${layoutPath} does not contain ${needle}`);
  assert.ok(readText(footerPath).includes(needle), `${P}: ${footerPath} does not contain ${needle}`);
});

Then('kogen-dev-studio-page-v2: {string} lists {string}', function (sitemapPath, route) {
  const content = readText(sitemapPath);
  assert.ok(
    content.includes(`'${route}'`) || content.includes(`"${route}"`),
    `${P}: ${sitemapPath} does not list ${route}`,
  );
});

Given('kogen-dev-studio-page-v2: the production build is ready to run', function () {
  assert.ok(existsSync('package.json'), `${P}: package.json is missing`);
});

When(
  'kogen-dev-studio-page-v2: I run the production build without Studio checkout URL environment variables',
  { timeout: 120000 },
  function () {
    this.buildRun = runCommand('npm', ['run', 'build'], {
      PUBLIC_STUDIO_CHECKOUT_FOUNDING_URL: undefined,
      PUBLIC_STUDIO_CHECKOUT_SOLO_URL: '',
      PUBLIC_STUDIO_CHECKOUT_TEAM_URL: '   ',
      PUBLIC_STUDIO_CHECKOUT_SETUP_URL: undefined,
    });
  },
);

Then('kogen-dev-studio-page-v2: the production build exits 0', function () {
  assert.equal(
    this.buildRun.status,
    0,
    `${P}: ${this.buildRun.command} exited ${this.buildRun.status} (signal ${this.buildRun.signal} ${this.buildRun.error}). Output:\n${this.buildRun.output.slice(-2000)}`,
  );
});

Then('kogen-dev-studio-page-v2: {string}, {string}, and {string} exist', function (p1, p2, p3) {
  const missing = [p1, p2, p3].filter((path) => !existsSync(path));
  assert.deepEqual(missing, [], `${P}: missing built files: ${missing.join(', ')}`);
});

Then('kogen-dev-studio-page-v2: {string} contains {string}', function (path, needle) {
  assert.ok(readText(path).includes(needle), `${P}: ${path} does not contain ${needle}`);
});

Then(
  'kogen-dev-studio-page-v2: {string} renders Studio M1 brand assets, header and footer links to {string}, and four {string} checkout fallback links',
  function (htmlPath, studioHref, mailtoPrefix) {
    const html = readText(htmlPath);
    assert.ok(html.includes('/brand/brand-studio-m1-mark-light.svg'), `${P}: ${htmlPath} missing Studio M1 mark`);
    assert.ok(html.includes('/brand/brand-studio-m1-lockup-light.svg'), `${P}: ${htmlPath} missing Studio M1 lockup`);
    assert.ok(
      html.includes('property="og:image" content="https://kogen.dev/brand/brand-studio-m1-og.png"'),
      `${P}: ${htmlPath} missing Studio M1 og:image`,
    );

    const headerNav = html.match(/<nav aria-label="Main navigation">([\s\S]*?)<\/nav>/);
    assert.ok(headerNav && headerNav[1].includes(`href="${studioHref}"`), `${P}: header nav missing ${studioHref}`);
    const footerNav = html.match(/<nav aria-label="Site information"[^>]*>([\s\S]*?)<\/nav>/);
    assert.ok(footerNav && footerNav[1].includes(`href="${studioHref}"`), `${P}: footer nav missing ${studioHref}`);

    const main = mainElement(html, htmlPath);
    const hrefs = [...main.matchAll(/<a\b[^>]*\bhref="([^"]*)"/g)].map((m) => m[1]);
    const mailtoLinks = hrefs.filter((href) => href.startsWith(mailtoPrefix));
    assert.ok(
      mailtoLinks.length >= 4,
      `${P}: expected at least 4 ${mailtoPrefix} fallback links in <main> of ${htmlPath}, found ${mailtoLinks.length}: ${mailtoLinks.join(', ')}`,
    );
    assert.ok(!main.toLowerCase().includes('buy.stripe.com'), `${P}: ${htmlPath} must not contain buy.stripe.com`);
  },
);

Given('kogen-dev-studio-page-v2: the Astro build is ready to run with configured Studio checkout URLs', function () {
  assert.ok(existsSync('node_modules/astro/bin/astro.mjs'), `${P}: astro binary is missing`);
});

When(
  'kogen-dev-studio-page-v2: I run the Astro build into a temporary directory with all four Studio checkout URLs set',
  { timeout: 120000 },
  function () {
    const outDir = mkdtempSync(join(tmpdir(), 'kogen-studio-checkout-'));
    try {
      this.configuredBuild = runCommand(
        process.execPath,
        ['node_modules/astro/bin/astro.mjs', 'build', '--outDir', outDir],
        TEST_CHECKOUT_URLS,
      );
      const studioFile = join(outDir, 'studio', 'index.html');
      this.configuredStudioHtml = existsSync(studioFile) ? readFileSync(studioFile, 'utf8') : null;
    } finally {
      rmSync(outDir, { recursive: true, force: true });
    }
  },
);

Then(
  'kogen-dev-studio-page-v2: the built Studio page links to all four configured checkout URLs instead of mailto fallbacks',
  function () {
    assert.equal(
      this.configuredBuild.status,
      0,
      `${P}: ${this.configuredBuild.command} exited ${this.configuredBuild.status}. Output:\n${this.configuredBuild.output.slice(-2000)}`,
    );
    assert.ok(this.configuredStudioHtml, `${P}: built studio/index.html was not generated in temporary outDir`);
    const main = mainElement(this.configuredStudioHtml, 'configured studio/index.html');
    for (const [envName, url] of Object.entries(TEST_CHECKOUT_URLS)) {
      assert.ok(
        main.includes(`href="${url}"`),
        `${P}: configured studio/index.html <main> did not render ${envName} (${url})`,
      );
    }
    const mailtoFallbacks = [...main.matchAll(/<a\b[^>]*\bhref="(mailto:almir@optimum\.ba\?subject=[^"]*)"/g)].map((m) => m[1]);
    assert.deepEqual(
      mailtoFallbacks,
      [],
      `${P}: configured studio/index.html <main> still has mailto checkout fallbacks: ${mailtoFallbacks.join(', ')}`,
    );
  },
);
