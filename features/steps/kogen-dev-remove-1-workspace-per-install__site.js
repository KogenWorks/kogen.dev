import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';

const { When, Then } = createRequire(import.meta.url)('@cucumber/cucumber');

const prefix = 'kogen-dev-remove-1-workspace-per-install: ';

const parser = `
import json
from html.parser import HTMLParser

class Page(HTMLParser):
    def __init__(self):
        super().__init__()
        self.open = []
        self.blocks = {}
        self.rest = []

    def block(self, tag, attrs):
        if tag == 'p' and attrs.get('class') == 'lead':
            return 'lead'
        if tag == 'pre':
            return 'panel'
        tier = next((i for _, i, _ in self.open if i in ('tier-solo', 'tier-team')), None)
        if tag == 'ul' and tier:
            return tier

    def current(self):
        return next((b for _, _, b in reversed(self.open) if b), None)

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        block = self.current() or self.block(tag, attrs)
        if attrs.get('name') == 'kogen-build':
            attrs.pop('content')
        if not block:
            kept = {k: v for k, v in attrs.items() if k in ('class', 'id', 'alt', 'content', 'aria-label', 'name', 'property')}
            self.rest.append([tag, sorted(kept.items())])
        elif tag == 'li':
            self.blocks.setdefault(block, []).append('')
        if tag not in ('area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'source', 'track', 'wbr'):
            self.open.append((tag, attrs.get('id'), block))

    def handle_endtag(self, tag):
        for index in range(len(self.open) - 1, -1, -1):
            if self.open[index][0] == tag:
                del self.open[index:]
                return

    def handle_data(self, data):
        block = self.current()
        if any(tag in ('style', 'script') for tag, _, _ in self.open):
            return
        if not block:
            if data.split():
                self.rest.append(' '.join(data.split()))
        elif block.startswith('tier-'):
            if self.open[-1][0] == 'li':
                self.blocks[block][-1] += data
        else:
            self.blocks.setdefault(block, []).append(data)

page = Page()
with open('dist/studio/index.html', encoding='utf-8') as source:
    page.feed(source.read())
print(json.dumps({'blocks': page.blocks, 'rest': page.rest}))
`;

const flat = (text) => text.replace(/\s+/g, ' ').trim();

When(`${prefix}the site is built`, { timeout: 110_000 }, function () {
  execFileSync('npm', ['run', 'build'], { stdio: 'pipe', timeout: 100_000 });
  this.studioCopy = JSON.parse(execFileSync('python3', ['-c', parser], { encoding: 'utf8' }));
});

Then(`${prefix}neither the \\/studio\\/ page nor its Markdown copy contains {string}`, function (claim) {
  for (const file of ['dist/studio/index.html', 'dist/studio.md']) {
    const published = flat(readFileSync(file, 'utf8')).toLowerCase();
    assert.ok(!published.includes(claim.toLowerCase()), `${file} still contains "${claim}"`);
  }
});

Then(`${prefix}the hero lead is {string}`, function (expected) {
  assert.equal(flat(this.studioCopy.blocks.lead.join('')), expected);
});

Then(`${prefix}the install panel reads`, function (expected) {
  assert.equal(this.studioCopy.blocks.panel.join(''), expected);
});

Then(`${prefix}the {string} plan lists exactly`, function (plan, table) {
  assert.deepEqual(this.studioCopy.blocks[`tier-${plan}`].map(flat), table.raw().flat());
});

Then(`${prefix}everything outside those four blocks has fingerprint {string}`, function (expected) {
  const actual = createHash('sha256').update(JSON.stringify(this.studioCopy.rest)).digest('hex');
  assert.equal(actual, expected);
});
