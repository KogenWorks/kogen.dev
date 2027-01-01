import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';

const { When, Then } = createRequire(import.meta.url)('@cucumber/cucumber');

const prefix = 'drop-ed25519-from-studio-page-copy: ';

const parser = `
import json
from html.parser import HTMLParser

VOID = {'area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'source', 'track', 'wbr'}

class Page(HTMLParser):
    def __init__(self):
        super().__init__()
        self.stack = []
        self.elements = []

    def handle_starttag(self, tag, attrs):
        element = {'tag': tag, 'attrs': dict(attrs), 'text': '', 'within': [e['attrs'].get('id') for e in self.stack]}
        self.elements.append(element)
        if tag not in VOID:
            self.stack.append(element)

    def handle_endtag(self, tag):
        for index in range(len(self.stack) - 1, -1, -1):
            if self.stack[index]['tag'] == tag:
                del self.stack[index:]
                return

    def handle_data(self, data):
        for element in self.stack:
            element['text'] += data

page = Page()
with open('dist/studio/index.html', encoding='utf-8') as source:
    page.feed(source.read())
print(json.dumps(page.elements))
`;

const flat = (text) => text.replace(/\s+/g, ' ').trim();

When(`${prefix}the site is built`, { timeout: 110_000 }, function () {
  execFileSync('npm', ['run', 'build'], { stdio: 'pipe', timeout: 100_000 });
  this.elements = JSON.parse(execFileSync('python3', ['-c', parser], { encoding: 'utf8' }));
});

Then(`${prefix}the page description is {string}`, function (expected) {
  const meta = this.elements.find((e) => e.tag === 'meta' && e.attrs.name === 'description');
  assert.equal(meta?.attrs.content, expected);
});

Then(`${prefix}the {string} plan lists {string}`, function (plan, expected) {
  const id = `tier-${plan.toLowerCase()}`;
  const items = this.elements.filter((e) => e.tag === 'li' && e.within.includes(id)).map((e) => flat(e.text));
  assert.ok(items.includes(expected), `${plan} plan lists: ${items.join(' | ')}`);
});

Then(`${prefix}the hero lead is {string}`, function (expected) {
  const lead = this.elements.find((e) => e.tag === 'p' && e.attrs.class === 'lead');
  assert.equal(flat(lead?.text ?? ''), expected);
});

Then(`${prefix}the install panel shows the line {string}`, function (expected) {
  const lines = this.elements.filter((e) => e.tag === 'pre').flatMap((e) => e.text.split('\n'));
  assert.ok(lines.includes(expected), `panel lines: ${lines.join(' | ')}`);
});

Then(`${prefix}the license delivery text starts {string}`, function (expected) {
  const paragraphs = this.elements.filter((e) => e.tag === 'p' && e.within.includes('licensing')).map((e) => flat(e.text));
  assert.ok(paragraphs.some((text) => text.startsWith(expected)), `licensing paragraphs: ${paragraphs.join(' | ')}`);
});

Then(`${prefix}the license record {string} is {string}`, function (term, expected) {
  const entries = this.elements.filter((e) => e.tag === 'dt' || e.tag === 'dd').map((e) => flat(e.text));
  const index = entries.indexOf(term);
  assert.notEqual(index, -1, `license record has no ${term}`);
  assert.equal(entries[index + 1], expected);
});
