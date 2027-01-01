import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { once } from 'node:events';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';

const { Given, Then } = createRequire(import.meta.url)('@cucumber/cucumber');

const prefix = 'kogen-dev-clarify-byok-keys: ';

const parser = `
import json, sys
from html.parser import HTMLParser

VOID = {'area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'source', 'track', 'wbr'}

class Page(HTMLParser):
    def __init__(self):
        super().__init__()
        self.stack = []
        self.elements = []

    def handle_starttag(self, tag, attrs):
        element = {'tag': tag, 'text': '', 'within': [e['id'] for e in self.stack], 'id': dict(attrs).get('id')}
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
page.feed(sys.stdin.read())
print(json.dumps(page.elements))
`;

const flat = (text) => text.replace(/\s+/g, ' ').trim();

async function fetchBuiltStudioPage() {
  const server = createServer(async (request, response) => {
    if (request.url !== '/studio/') {
      response.writeHead(404).end();
      return;
    }
    response.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    response.end(await readFile('dist/studio/index.html'));
  });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  try {
    const response = await fetch(`http://127.0.0.1:${server.address().port}/studio/`);
    assert.equal(response.status, 200);
    return await response.text();
  } finally {
    server.close();
  }
}

const planText = (elements, plan) => {
  const id = `tier-${plan.toLowerCase()}`;
  return elements.filter((e) => e.within.includes(id));
};

Given(`${prefix}a buyer opens the built Studio page`, { timeout: 110_000 }, async function () {
  execFileSync('npm', ['run', 'build'], { stdio: 'pipe', timeout: 100_000 });
  const html = await fetchBuiltStudioPage();
  this.byokElements = JSON.parse(execFileSync('python3', ['-c', parser], { input: html, encoding: 'utf8' }));
});

Then(`${prefix}the {string} plan lists {string}`, function (plan, expected) {
  const items = planText(this.byokElements, plan).filter((e) => e.tag === 'li').map((e) => flat(e.text));
  assert.ok(items.includes(expected), `${plan} plan lists: ${items.join(' | ')}`);
});

Then(`${prefix}the {string} plan does not mention {string}`, function (plan, removed) {
  const texts = planText(this.byokElements, plan).map((e) => flat(e.text));
  assert.notEqual(texts.length, 0, `${plan} plan is missing`);
  assert.ok(!texts.some((text) => text.includes(removed)), `${plan} plan still says ${removed}`);
});

Then(`${prefix}the licensing text says {string}`, function (expected) {
  const paragraphs = this.byokElements.filter((e) => e.tag === 'p' && e.within.includes('licensing')).map((e) => flat(e.text));
  assert.ok(paragraphs.some((text) => text.includes(expected)), `licensing paragraphs: ${paragraphs.join(' | ')}`);
});
