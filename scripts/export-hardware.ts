// Renders the hardware illustrations (src/hardware/art.ts) to PNG files in docs/hardware/.
// Run: npm run hardware
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Resvg } from '@resvg/resvg-js';
import { ART, FLOW_DIAGRAM } from '../src/hardware/art.ts';
import { DEVICES } from '../src/hardware/devices.ts';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const out = resolve(root, 'docs/hardware');
mkdirSync(out, { recursive: true });
const render = (svg: string, width: number) =>
  new Resvg(svg, { fitTo: { mode: 'width', value: width }, font: { loadSystemFonts: true, defaultFontFamily: 'Helvetica' } }).render().asPng();

for (const [id, svg] of Object.entries(ART)) writeFileSync(resolve(out, `${id}.png`), render(svg, 1200));
writeFileSync(resolve(out, 'flow.png'), render(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1040 266"><rect width="1040" height="266" rx="18" fill="#1E1A14"/><g transform="translate(20 -44)">${FLOW_DIAGRAM}</g></svg>`, 2080));

// one contact sheet with every device and its name
const cols = 4, cw = 400, ch = 340, pad = 24;
const rows = Math.ceil(DEVICES.length / cols);
const W = cols * cw + (cols + 1) * pad, H = rows * ch + (rows + 1) * pad + 70;
const cells = DEVICES.map((d, i) => {
  const x = pad + (i % cols) * (cw + pad), y = 70 + pad + Math.floor(i / cols) * (ch + pad);
  const inner = ART[d.id].replace(/^<svg[^>]*>/, '').replace(/<\/svg>$/, '');
  return `<g transform="translate(${x} ${y})"><svg viewBox="0 0 400 300" width="400" height="300">${inner}</svg>` +
    `<text x="8" y="328" font-family="Helvetica" font-weight="700" font-size="20" fill="#E9D8B4">${d.name.en}</text>` +
    `<text x="392" y="328" text-anchor="end" font-family="Helvetica" font-weight="700" font-size="16" fill="#2BC4D0">× ${d.qty === 'palms' ? 528 : d.qty}</text></g>`;
}).join('');
const sheet = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><rect width="${W}" height="${H}" fill="#14110D"/>` +
  `<text x="${pad}" y="56" font-family="Helvetica" font-weight="800" font-size="32" fill="#E9D8B4">Raiy · field hardware <tspan fill="#E3B04B">· from the pump to every palm</tspan></text>${cells}</svg>`;
writeFileSync(resolve(out, 'all-hardware.png'), render(sheet, W * 1.5));
console.log('hardware PNGs written to docs/hardware/');
