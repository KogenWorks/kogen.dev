const voids = new Set(['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'source', 'track', 'wbr', 'path', 'rect', 'circle']);
const entities = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };

export const decode = value => value.replace(/&(#x[0-9a-f]+|#\d+|\w+);/gi, (match, name) => {
  if (name[0] !== '#') return entities[name] ?? match;
  return String.fromCodePoint(name[1] === 'x' || name[1] === 'X' ? parseInt(name.slice(2), 16) : Number(name.slice(1)));
});

export class Node {
  constructor(tagName, attributes = {}) {
    this.tagName = tagName;
    this.attributes = attributes;
    this.childNodes = [];
    this.parentNode = null;
    this.listeners = {};
  }

  getAttribute(name) { return this.attributes[name] ?? null; }
  setAttribute(name, value) { this.attributes[name] = String(value); }
  get className() { return this.attributes.class ?? ''; }
  set className(value) { this.attributes.class = value; }
  get classList() { return this.className.split(/\s+/).filter(Boolean); }
  get textContent() { return this.childNodes.map(child => (typeof child === 'string' ? child : child.textContent)).join(''); }
  set textContent(value) { this.childNodes = [String(value)]; }
  get text() { return this.textContent.replace(/\s+/g, ' ').trim(); }

  appendChild(child) {
    child.parentNode?.childNodes.splice(child.parentNode.childNodes.indexOf(child), 1);
    child.parentNode = this;
    this.childNodes.push(child);
    return child;
  }

  insertBefore(child, before) {
    child.parentNode = this;
    this.childNodes.splice(this.childNodes.indexOf(before), 0, child);
    return child;
  }

  addEventListener(type, listener) { this.listeners[type] = listener; }

  *walk() {
    for (const child of this.childNodes) {
      if (typeof child === 'string') continue;
      yield child;
      yield* child.walk();
    }
  }

  matches(selector) {
    const parts = selector.trim().split(/\s+/);
    const simple = (node, part) => {
      const [, tag, rest] = part.match(/^([\w-]*)((?:[.#][\w-]+)*)$/);
      if (tag && node.tagName !== tag) return false;
      return (rest.match(/[.#][\w-]+/g) ?? []).every(piece => (piece[0] === '.' ? node.classList.includes(piece.slice(1)) : node.attributes.id === piece.slice(1)));
    };
    if (!simple(this, parts.pop())) return false;
    for (let node = this.parentNode; node && parts.length; node = node.parentNode) {
      if (simple(node, parts.at(-1))) parts.pop();
    }
    return parts.length === 0;
  }

  querySelectorAll(selector) {
    const selectors = selector.split(',');
    return [...this.walk()].filter(node => selectors.some(item => node.matches(item)));
  }

  querySelector(selector) { return this.querySelectorAll(selector)[0] ?? null; }
  all(selector) { return this.querySelectorAll(selector); }

  one(selector) {
    const found = this.all(selector);
    if (found.length !== 1) throw new Error(`expected one ${selector}, found ${found.length}`);
    return found[0];
  }
}

export function parse(source) {
  const root = new Node('#root');
  let current = root;
  const token = /<!--[\s\S]*?-->|<![^>]*>|<\/([\w:-]+)\s*>|<([\w:-]+)((?:\s+[^\s"'>/=]+(?:\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+))?)*)\s*(\/?)>|[^<]+|</g;
  for (let match; (match = token.exec(source));) {
    const [all, closing, opening, rawAttributes, selfClosing] = match;
    if (closing) {
      let node = current;
      while (node !== root && node.tagName !== closing.toLowerCase()) node = node.parentNode;
      if (node !== root) current = node.parentNode;
    } else if (opening) {
      const attributes = {};
      for (const [, name, double, single, bare] of rawAttributes.matchAll(/([^\s"'>/=]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+)))?/g)) {
        attributes[name.toLowerCase()] = decode(double ?? single ?? bare ?? '');
      }
      const node = current.appendChild(new Node(opening.toLowerCase(), attributes));
      if (node.tagName === 'script' || node.tagName === 'style') {
        const end = source.indexOf(`</${node.tagName}`, token.lastIndex);
        node.childNodes.push(source.slice(token.lastIndex, end));
        token.lastIndex = source.indexOf('>', end) + 1;
      } else if (!selfClosing && !voids.has(node.tagName)) {
        current = node;
      }
    } else if (!all.startsWith('<!')) {
      current.childNodes.push(decode(all));
    }
  }
  return root;
}
