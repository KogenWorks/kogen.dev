import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import sharp from 'sharp';

const escapeXml = (value: string) => value
  .replaceAll('&', '&amp;')
  .replaceAll('<', '&lt;')
  .replaceAll('>', '&gt;')
  .replaceAll('"', '&quot;');

function wrapTitle(title: string, target = 21) {
  const lines: string[] = [];
  for (const word of title.split(/\s+/)) {
    const current = lines.at(-1);
    if (!current || (current.length + word.length + 1 > target && lines.length < 3)) {
      lines.push(word);
    } else if (current.length + word.length + 1 > target) {
      throw new Error(`Social card title exceeds three lines: ${title}`);
    } else {
      lines[lines.length - 1] = `${current} ${word}`;
    }
  }
  return lines.slice(0, 3);
}

let brandImages: Promise<{ mark: string; lockup: string }> | undefined;

function loadBrandImages() {
  brandImages ??= Promise.all([
    readFile(resolve('public/brand/brand-kogen-m1-mark-light.svg')),
    readFile(resolve('public/brand/brand-kogen-m1-lockup-light.svg')),
  ]).then(([mark, lockup]) => ({ mark: mark.toString('base64'), lockup: lockup.toString('base64') }),
    (error) => {
      brandImages = undefined;
      throw error;
    });
  return brandImages;
}

export async function socialCard({ title, label, date }: { title: string; label: string; date?: string }) {
  const { mark, lockup } = await loadBrandImages();
  const lines = wrapTitle(title);
  const titleSize = lines.length > 2 ? 58 : 66;
  const titleLines = lines.map((line, index) =>
    `<tspan x="72" dy="${index === 0 ? 0 : Math.round(titleSize * 1.12)}">${escapeXml(line)}</tspan>`
  ).join('');
  const footer = date ? `${date} · kogen.dev` : 'kogen.dev';
  const svg = `
    <svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
      <rect width="1200" height="630" fill="#FFFFFF"/>
      <rect width="1200" height="8" fill="#CF4519"/>
      <image href="data:image/svg+xml;base64,${lockup}" x="72" y="54" width="180" height="48"/>
      <text x="276" y="88" fill="#525866" font-family="Arial, sans-serif" font-size="23" letter-spacing="3">${escapeXml(label.toUpperCase())}</text>
      <text x="72" y="232" fill="#16181D" font-family="Arial, sans-serif" font-size="${titleSize}" font-weight="700" letter-spacing="-1.4">${titleLines}</text>
      <text x="72" y="548" fill="#525866" font-family="Arial, sans-serif" font-size="23">${escapeXml(footer)}</text>
      <image href="data:image/svg+xml;base64,${mark}" x="832" y="156" width="296" height="296"/>
      <path d="M72 586H1128" stroke="#E3E1DC" stroke-width="2"/>
    </svg>`;
  return sharp(Buffer.from(svg)).png({ compressionLevel: 1 }).toBuffer();
}
