// Generates PNG app icons (incl. maskable + Apple touch icon) from the SVG sources.
// Usage: node scripts/generate-icons.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const publicDir = path.join(root, 'public');
const source = fs.readFileSync(path.join(publicDir, 'icon-512.svg'), 'utf8');

// Maskable icons need a full-bleed background with the artwork inside the ~80% safe zone.
const inner = source
  .replace(/<svg[^>]*>/, '')
  .replace('</svg>', '')
  .replace(/<rect[^>]*\/>/, '');
const maskableSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512">
  <rect width="512" height="512" fill="#0a0a08"/>
  <g transform="translate(51.2 51.2) scale(0.8)">${inner}</g>
</svg>`;

const jobs = [
  { svg: source, size: 192, out: 'icon-192.png' },
  { svg: source, size: 512, out: 'icon-512.png' },
  { svg: source, size: 180, out: 'apple-touch-icon.png' },
  { svg: maskableSvg, size: 512, out: 'icon-maskable-512.png' },
];

for (const { svg, size, out } of jobs) {
  await sharp(Buffer.from(svg)).resize(size, size).png().toFile(path.join(publicDir, out));
  console.log(`wrote public/${out} (${size}x${size})`);
}
