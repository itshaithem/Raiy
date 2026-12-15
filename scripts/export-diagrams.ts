// Presentation diagrams for explaining Raiy, written to docs/system/:
//   workflow.png  — how water and data move, from the well to every palm and into the app
//   farm-map.png  — the real Liwa farm from above: palms, palm valves, lines, zones, equipment
// The farm map uses the palms the app detects on the real satellite image (docs/system/detection.json).
// Run: npm run diagrams
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Resvg } from '@resvg/resvg-js';
import jpeg from 'jpeg-js';
import { ART } from '../src/hardware/art.ts';
import { detectPalmsInPixels } from '../src/lib/palmDetect.ts';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const out = resolve(root, 'docs/system');
mkdirSync(out, { recursive: true });

const C = { night: '#14110D', panel: '#1E1A14', raised: '#29231A', sand: '#E9D8B4', muted: '#A8987A', gold: '#E3B04B', water: '#2BC4D0', fresh: '#6FA84A', amber: '#C8782A', coral: '#E2583E', frond: '#1F5A32', line: 'rgba(233,216,180,.14)' };
const F = `font-family="Avenir Next, Helvetica Neue, Helvetica, Arial, sans-serif"`;
const AR = `font-family="Geeza Pro, Arial, sans-serif"`;
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
const text = (x: number, y: number, s: string, size: number, fill: string, weight = 600, anchor = 'start', extra = '') =>
  `<text x="${x}" y="${y}" ${F} font-size="${size}" font-weight="${weight}" fill="${fill}" text-anchor="${anchor}" ${extra}>${esc(s)}</text>`;
const icon = (id: string, x: number, y: number, w: number) => ART[id].replace('<svg ', `<svg x="${x}" y="${y}" width="${w}" height="${(w * 3) / 4}" `).replace(/ width="400" height="300"/, '');
const render = (svg: string, file: string, scale = 2) => {
  const png = new Resvg(svg, { fitTo: { mode: 'zoom', value: scale }, font: { loadSystemFonts: true, defaultFontFamily: 'Helvetica' } }).render().asPng();
  writeFileSync(resolve(out, file), png);
};
const arrowDefs = `<defs>
  <marker id="aw" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0 0 L10 5 L0 10z" fill="${C.water}"/></marker>
  <marker id="ag" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0 0 L10 5 L0 10z" fill="${C.gold}"/></marker>
  <radialGradient id="bgg" cx="50%" cy="40%" r="75%"><stop offset="0" stop-color="#211b14"/><stop offset="1" stop-color="${C.night}"/></radialGradient>
</defs>`;

/* ------------------------------------------------------------------ */
/* 1. System workflow                                                 */
/* ------------------------------------------------------------------ */
function workflow() {
  const Wd = 1920, Hd = 1080;
  let s = `<svg xmlns="http://www.w3.org/2000/svg" width="${Wd}" height="${Hd}" viewBox="0 0 ${Wd} ${Hd}">${arrowDefs}<rect width="${Wd}" height="${Hd}" fill="url(#bgg)"/>`;
  // title
  s += text(44, 70, 'How Raiy works', 44, C.sand, 800);
  s += text(44, 104, 'From the well to every palm: water, sensor data and decisions in one loop.', 20, C.muted, 500);
  s += `<text x="1876" y="70" ${AR} font-size="34" font-weight="700" fill="${C.gold}" text-anchor="end">كيف يعمل ري · كل قطرة، لكل نخلة</text>`;
  s += text(1876, 104, 'Liwa, Al Dhafra · demo farm: 528 palms on 3.4 ha', 18, C.muted, 500, 'end');

  // band helper
  const band = (y: number, h: number, n: string, label: string, color: string) =>
    `<rect x="24" y="${y}" width="1872" height="${h}" rx="22" fill="rgba(30,26,20,.55)" stroke="${C.line}"/>` +
    `<rect x="24" y="${y}" width="6" height="${h}" rx="3" fill="${color}"/>` +
    text(48, y + 32, `${n} · ${label}`, 15, color, 800, 'start', 'letter-spacing="2.4"');

  /* A. water path */
  const yA = 130;
  s += band(yA, 330, '1', 'WATER PATH', C.water);
  const cards: [string | null, string, string][] = [
    ['pump', 'Well + pump', 'Groundwater at steady pressure'],
    [null, 'Disc filter', 'Keeps drippers clean'],
    ['flowMeter', 'Flow + salinity', 'Every litre + water salinity'],
    ['lineValve', 'Line valves V1–V6', 'One per irrigation line'],
    ['lineNode', 'Line nodes ×6', 'Run the palm valves'],
    ['palmValve', 'Palm valves ×528', 'One small valve at every palm'],
    [null, '528 date palms', 'Water lands in each basin'],
  ];
  const cw = 238, gap = 28, x0 = 52, cy = yA + 50;
  cards.forEach(([art, title, sub], i) => {
    const x = x0 + i * (cw + gap);
    s += `<rect x="${x}" y="${cy}" width="${cw}" height="262" rx="16" fill="${C.raised}" stroke="${C.line}"/>`;
    if (art) s += icon(art, x + 4, cy + 4, cw - 8);
    else if (title.startsWith('Disc')) {
      // filter housing
      s += `<rect x="${x + 4}" y="${cy + 4}" width="${cw - 8}" height="${((cw - 8) * 3) / 4}" rx="14" fill="#1a1611"/>` +
        `<rect x="${x + 20}" y="${cy + 96}" width="${cw - 40}" height="26" fill="#d8d0bf"/><ellipse cx="${x + 20}" cy="${cy + 109}" rx="5" ry="13" fill="${C.water}"/>` +
        `<rect x="${x + 84}" y="${cy + 46}" width="70" height="104" rx="18" fill="#3a332a" stroke="#5e554a" stroke-width="2"/>` +
        [0, 1, 2, 3, 4, 5].map(k => `<rect x="${x + 92}" y="${cy + 60 + k * 14}" width="54" height="7" rx="3" fill="${k % 2 ? C.gold : '#8f7a52'}"/>`).join('') +
        `<rect x="${x + 98}" y="${cy + 38}" width="42" height="12" rx="4" fill="${C.gold}"/>`;
    } else {
      // palm + basin
      const px = x + cw / 2, py = cy + 150;
      s += `<rect x="${x + 4}" y="${cy + 4}" width="${cw - 8}" height="${((cw - 8) * 3) / 4}" rx="14" fill="#1a1611"/>` +
        `<ellipse cx="${px}" cy="${py + 8}" rx="70" ry="16" fill="#3a2a1c"/><ellipse cx="${px}" cy="${py + 8}" rx="54" ry="11" fill="${C.water}" opacity=".35"/>` +
        `<path d="M${px - 5} ${py + 6} C ${px - 8} ${py - 40}, ${px + 4} ${py - 80}, ${px + 2} ${py - 112} L ${px + 12} ${py - 112} C ${px + 14} ${py - 80}, ${px + 6} ${py - 40}, ${px + 7} ${py + 6} Z" fill="#6b4a2e"/>` +
        [-150, -115, -75, -40, -10, 20, 55].map((a, k) => {
          const r = (a * Math.PI) / 180, L = 62 + (k % 2) * 10;
          const ex = px + 7 + Math.cos(r) * L, ey = py - 112 + Math.sin(r) * L * 0.6 + 26;
          return `<path d="M${px + 7} ${py - 112} Q ${(px + 7 + ex) / 2} ${py - 140} ${ex} ${ey}" stroke="${k % 2 ? '#5f9a42' : '#4f8a3a'}" stroke-width="9" fill="none" stroke-linecap="round"/>`;
        }).join('');
    }
    s += text(x + 16, cy + 214, title, 19, C.sand, 800);
    s += `<foreignObject x="${x + 16}" y="${cy + 222}" width="${cw - 24}" height="40"></foreignObject>`;
    s += text(x + 16, cy + 242, sub.length > 30 ? sub.slice(0, sub.lastIndexOf(' ', 30)) : sub, 13.5, C.muted, 500);
    if (sub.length > 30) s += text(x + 16, cy + 258, sub.slice(sub.lastIndexOf(' ', 30) + 1), 13.5, C.muted, 500);
    if (i < cards.length - 1) s += `<path d="M${x + cw + 3} ${cy + 88} H ${x + cw + gap - 3}" stroke="${C.water}" stroke-width="4" marker-end="url(#aw)"/>`;
  });

  /* B. sense & control */
  const yB = 486;
  s += band(yB, 200, '2', 'SENSE & CONTROL', C.gold);
  // soil probes
  s += `<rect x="52" y="${yB + 48}" width="520" height="132" rx="16" fill="${C.raised}" stroke="${C.line}"/>`;
  s += icon('soilProbe', 60, yB + 56, 156);
  s += text(232, yB + 92, 'Soil probes ×4 (one per zone)', 20, C.sand, 800);
  s += text(232, yB + 120, 'Moisture + soil salinity at 30, 60, 90 cm', 15, C.muted, 500);
  s += text(232, yB + 146, 'Readings every few minutes over LoRa', 15, C.water, 600);
  // controller
  const cx0 = 700;
  s += `<rect x="${cx0}" y="${yB + 40}" width="520" height="148" rx="18" fill="${C.frond}" stroke="${C.gold}" stroke-opacity=".7" stroke-width="2"/>`;
  s += icon('controller', cx0 + 8, yB + 48, 176);
  s += text(cx0 + 200, yB + 86, 'Field controller (ESP32)', 22, C.sand, 800);
  s += text(cx0 + 200, yB + 116, 'Reads every sensor, runs the schedule,', 15, '#d9e8d0', 500);
  s += text(cx0 + 200, yB + 138, 'opens and closes valves. Solar-powered.', 15, '#d9e8d0', 500);
  s += text(cx0 + 200, yB + 166, 'Keeps watering safely if the internet drops', 14, C.gold, 700);
  // alerts box
  s += `<rect x="1348" y="${yB + 48}" width="520" height="132" rx="16" fill="${C.raised}" stroke="${C.line}"/>`;
  s += `<circle cx="1392" cy="${yB + 92}" r="12" fill="${C.coral}"/><circle cx="1392" cy="${yB + 92}" r="22" fill="none" stroke="${C.coral}" stroke-opacity=".45" stroke-width="3"/>`;
  s += text(1428, yB + 92, 'Safety watch, 24/7', 20, C.sand, 800);
  s += text(1428, yB + 120, 'Flow after a valve closes = leak alert', 15, C.muted, 500);
  s += text(1428, yB + 146, 'Salt rising in a zone = flush suggestion', 15, C.muted, 500);
  // links
  s += `<path d="M572 ${yB + 114} H ${cx0 - 6}" stroke="${C.gold}" stroke-width="3" stroke-dasharray="7 6" marker-end="url(#ag)"/>`;
  s += text(636, yB + 104, 'readings', 13, C.gold, 700, 'middle');
  s += `<path d="M${cx0 + 526} ${yB + 114} H 1342" stroke="${C.gold}" stroke-width="3" stroke-dasharray="7 6" marker-end="url(#ag)"/>`;
  s += text(1284, yB + 104, 'alerts', 13, C.gold, 700, 'middle');
  // controller ↔ water path: sensors up, commands down
  const flowX = x0 + 2 * (cw + gap) + cw / 2, valveX = x0 + 3 * (cw + gap) + cw / 2, nodeX = x0 + 4 * (cw + gap) + cw / 2;
  s += `<path d="M${flowX} ${cy + 266} V ${yB + 20} H ${cx0 + 120} V ${yB + 34}" stroke="${C.gold}" stroke-width="3" stroke-dasharray="7 6" fill="none" marker-end="url(#ag)"/>`;
  s += text(flowX + 10, yB + 12, 'flow · water salinity · pressure', 13, C.gold, 700);
  s += `<path d="M${cx0 + 400} ${yB + 34} V ${yB + 20} H ${valveX} V ${cy + 270}" stroke="${C.gold}" stroke-width="3" stroke-dasharray="7 6" fill="none" marker-end="url(#ag)"/>`;
  s += `<path d="M${cx0 + 400} ${yB + 20} H ${nodeX} V ${cy + 270}" stroke="${C.gold}" stroke-width="3" stroke-dasharray="7 6" fill="none" marker-end="url(#ag)"/>`;
  s += text(nodeX + 12, yB + 12, 'open / close: lines and single palms', 13, C.gold, 700);

  /* C. app */
  const yC = 712;
  s += band(yC, 300, '3', 'RAIY APP · WEB + PHONE', C.fresh);
  s += `<path d="M${cx0 + 260} ${yB + 192} V ${yC + 52}" stroke="${C.water}" stroke-width="3" marker-end="url(#aw)" marker-start="url(#aw)"/>`;
  s += text(cx0 + 272, yC - 2, 'live data ↑  ·  commands ↓   (Wi-Fi / 4G, MQTT)', 13, C.water, 700);
  const steps: [string, string, string, string][] = [
    ['Find the farm', 'Zoom from space to the real', 'farm in Liwa on satellite imagery', 'Esri World Imagery'],
    ['Detect palms', 'Every crown found automatically,', 'then the boundary and the lines', '528 palms · 3.4 ha'],
    ['3D digital twin', 'Every palm, line and valve,', 'with water flowing in real time', 'click any palm'],
    ['Control + Smart mode', 'Open a line or a single palm.', 'AI plans water and salt flushes', 'flush Zone 3 at 02:00'],
    ['Insights', 'Water saved, salinity by zone,', 'leaks located in one tap', '31% less water'],
  ];
  const sw = 344, sg = 28;
  steps.forEach(([title, l1, l2, kpi], i) => {
    const x = 52 + i * (sw + sg), y = yC + 58;
    s += `<rect x="${x}" y="${y}" width="${sw}" height="214" rx="16" fill="${C.raised}" stroke="${C.line}"/>`;
    s += `<circle cx="${x + 38}" cy="${y + 40}" r="20" fill="${C.gold}"/>` + text(x + 38, y + 47, String(i + 1), 20, C.night, 800, 'middle');
    s += text(x + 70, y + 48, title, 22, C.sand, 800);
    s += text(x + 22, y + 98, l1, 15.5, C.muted, 500) + text(x + 22, y + 122, l2, 15.5, C.muted, 500);
    s += `<rect x="${x + 22}" y="${y + 148}" width="${sw - 44}" height="44" rx="22" fill="rgba(43,196,208,.12)" stroke="${C.water}" stroke-opacity=".6"/>`;
    s += text(x + sw / 2, y + 177, kpi, 17, C.water, 800, 'middle');
    if (i < steps.length - 1) s += `<path d="M${x + sw + 3} ${y + 107} H ${x + sw + sg - 3}" stroke="${C.gold}" stroke-width="4" marker-end="url(#ag)"/>`;
  });
  s += text(1876, 1052, 'Raiy · ري · Every drop, every palm.', 15, C.muted, 600, 'end');
  s += text(44, 1052, 'Loop: sense → decide → act → learn. Hardware shown as generic part types.', 15, C.muted, 500);
  s += '</svg>';
  render(s, 'workflow.png');
  writeFileSync(resolve(out, 'workflow.svg'), s);
}

/* ------------------------------------------------------------------ */
/* 2. Farm map on the real satellite image                            */
/* ------------------------------------------------------------------ */
function farmMap() {
  const MPP = 0.54919;
  const jpg = readFileSync(resolve(root, 'public/satellite/z18.jpg'));
  // The browser's own detection result (exported from the app, docs/system/detection.json), so the map
  // shows exactly the 528 palms the app finds. Node's JPEG decoder differs slightly from browsers',
  // so re-running the detector here is only the fallback.
  const saved = resolve(out, 'detection.json');
  let det: { box: { x0: number; y0: number; x1: number; y1: number }; areaHa: number; palms: { x: number; y: number }[] };
  try {
    const j = JSON.parse(readFileSync(saved, 'utf8'));
    det = { box: j.box, areaHa: j.areaHa, palms: j.palms.map(([x, y]: number[]) => ({ x, y })) };
  } catch {
    const img = jpeg.decode(jpg, { useTArray: true });
    det = detectPalmsInPixels(img.data, img.width, img.height, { mpp: MPP, searchHalf: [110, 90] });
  }
  const { x0, x1, y0, y1 } = det.box;
  const bw = x1 - x0, bh = y1 - y0;
  // map frame and crop of the 1024 px image
  const MX = 40, MY = 120, MW = 1300, MH = 920;
  const mcx = (x0 + x1) / 2, mcy = (y0 + y1) / 2;
  const cropW = 560, cropH = (cropW * MH) / MW;
  const cx0 = 512 + mcx / MPP - cropW / 2, cy0 = 512 + mcy / MPP - cropH / 2;
  const k = MW / cropW;
  const X = (m: number) => MX + (512 + m / MPP - cx0) * k;
  const Y = (m: number) => MY + (512 + m / MPP - cy0) * k;
  const lineY = (l: number) => y0 + (l - 0.5) * (bh / 6);
  const lineOf = (y: number) => Math.max(1, Math.min(6, Math.floor((y - y0) / (bh / 6)) + 1));
  const zones = [
    { id: 1, lines: [1, 2], status: 'Healthy', col: C.fresh },
    { id: 2, lines: [3], status: 'Healthy', col: C.fresh },
    { id: 3, lines: [4, 5], status: 'Salt risk', col: C.coral },
    { id: 4, lines: [6], status: 'Stressed', col: C.amber },
  ];
  const Wd = 1920, Hd = 1080;
  let s = `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${Wd}" height="${Hd}" viewBox="0 0 ${Wd} ${Hd}">${arrowDefs}
  <defs><clipPath id="mclip"><rect x="${MX}" y="${MY}" width="${MW}" height="${MH}" rx="18"/></clipPath></defs>
  <rect width="${Wd}" height="${Hd}" fill="url(#bgg)"/>`;
  s += text(40, 70, 'Farm map · the real farm, palm by palm', 40, C.sand, 800);
  s += text(40, 102, `Satellite image of a date-palm farm in Liwa (23.126°N, 53.771°E). Every gold dot is a palm the scan found.`, 19, C.muted, 500);
  s += `<text x="1880" y="70" ${AR} font-size="30" font-weight="700" fill="${C.gold}" text-anchor="end">خريطة المزرعة · نخلة بنخلة</text>`;
  // satellite
  s += `<g clip-path="url(#mclip)"><image x="${MX - cx0 * k}" y="${MY - cy0 * k}" width="${1024 * k}" height="${1024 * k}" href="data:image/jpeg;base64,${jpg.toString('base64')}"/>`;
  s += `<rect x="${MX}" y="${MY}" width="${MW}" height="${MH}" fill="rgba(20,17,13,.38)"/>`;
  // zones
  zones.forEach(z => {
    const za = y0 + (z.lines[0] - 1) * (bh / 6), zb = y0 + z.lines[z.lines.length - 1] * (bh / 6);
    s += `<rect x="${X(x0)}" y="${Y(za)}" width="${X(x1) - X(x0)}" height="${Y(zb) - Y(za)}" fill="${z.col}" fill-opacity=".12"/>`;
  });
  // drip tubes + palm valves + palms
  for (const p of det.palms) {
    const ly = lineY(lineOf(p.y)), side = Math.sign(p.y - ly) || 1;
    s += `<line x1="${X(p.x)}" y1="${Y(ly)}" x2="${X(p.x)}" y2="${Y(p.y)}" stroke="${C.water}" stroke-opacity=".55" stroke-width="1.4"/>`;
    s += `<rect x="${X(p.x) - 2.6}" y="${Y(ly + side * 0.9) - 2.6}" width="5.2" height="5.2" fill="${C.water}"/>`;
    s += `<circle cx="${X(p.x)}" cy="${Y(p.y)}" r="4.2" fill="${C.gold}" stroke="${C.night}" stroke-width="1"/>`;
  }
  // lines
  for (let l = 1; l <= 6; l++) s += `<line x1="${X(x0 + 2)}" y1="${Y(lineY(l))}" x2="${X(x1 - 3)}" y2="${Y(lineY(l))}" stroke="${C.water}" stroke-width="3.4"/>`;
  // main pipe from the pump
  const pumpX = x0 - 16, pumpY = y0 - 8;
  s += `<path d="M${X(pumpX)} ${Y(pumpY)} H ${X(x0 + 2)} V ${Y(lineY(6))}" stroke="${C.water}" stroke-width="6" fill="none"/>`;
  // boundary
  s += `<rect x="${X(x0)}" y="${Y(y0)}" width="${X(x1) - X(x0)}" height="${Y(y1) - Y(y0)}" fill="none" stroke="${C.gold}" stroke-width="3"/>`;
  s += text(X(x1), Y(y0) - 10, `${det.areaHa.toFixed(1)} ha · ${Math.round(bw)} × ${Math.round(bh)} m`, 16, C.gold, 800, 'end');
  // line valves + line nodes
  for (let l = 1; l <= 6; l++) {
    const vx = X(x0 + 2), vy = Y(lineY(l));
    s += `<rect x="${X(x0 + 10) - 9}" y="${vy - 22}" width="18" height="14" rx="3" fill="${C.raised}" stroke="${C.gold}" stroke-width="1.6"/>`;
    s += `<circle cx="${vx}" cy="${vy}" r="15" fill="${C.night}" stroke="${C.gold}" stroke-width="2.4"/>` + text(vx, vy + 5, `V${l}`, 13, C.gold, 800, 'middle');
  }
  // zone labels
  zones.forEach(z => {
    const zm = y0 + ((z.lines[0] - 1 + z.lines[z.lines.length - 1]) / 2) * (bh / 6);
    const lx = X(x1) - 172, ly = Y(zm) - 15;
    s += `<rect x="${lx}" y="${ly}" width="160" height="30" rx="15" fill="rgba(20,17,13,.85)" stroke="${z.col}"/>`;
    s += `<circle cx="${lx + 17}" cy="${ly + 15}" r="5" fill="${z.col}"/>` + text(lx + 30, ly + 20, `Zone ${z.id} · ${z.status}`, 14, z.col, 800);
    // soil probe
    const sx = X(x0 + bw * 0.42), sy = Y(zm + (z.lines.length === 1 ? (bh / 6) * 0.3 : 0));
    s += `<circle cx="${sx}" cy="${sy}" r="13" fill="${C.night}" stroke="${C.fresh}" stroke-width="2.4"/>` + text(sx, sy + 5, 'S', 13, C.fresh, 800, 'middle');
  });
  // salt patch + leak
  s += `<ellipse cx="${X(x0 + bw * 0.71)}" cy="${Y(lineY(4))}" rx="${bw * 0.12 / MPP * k}" ry="${(bh / 10) / MPP * k}" fill="${C.coral}" fill-opacity=".18" stroke="${C.coral}" stroke-dasharray="6 5" stroke-width="2"/>`;
  const lkx = X(15), lky = Y(lineY(2));
  s += `<circle cx="${lkx}" cy="${lky}" r="11" fill="${C.coral}"/><circle cx="${lkx}" cy="${lky}" r="22" fill="none" stroke="${C.coral}" stroke-width="3" stroke-opacity=".6"/>`;
  s += `<rect x="${lkx + 28}" y="${lky + 14}" width="196" height="30" rx="15" fill="rgba(20,17,13,.88)" stroke="${C.coral}"/>` + text(lkx + 42, lky + 34, 'Leak caught · Line 2, 01:42', 13.5, C.coral, 800);
  // pump house, well, controller, flow + EC
  s += `<rect x="${X(pumpX) - 46}" y="${Y(pumpY) - 22}" width="40" height="34" rx="4" fill="#d8c8a8" stroke="${C.night}" stroke-width="2"/>`;
  s += `<circle cx="${X(pumpX) - 64}" cy="${Y(pumpY) + 30}" r="12" fill="${C.water}" stroke="${C.night}" stroke-width="2"/>`;
  s += `<rect x="${X(pumpX) - 50}" y="${Y(pumpY) - 70}" width="34" height="30" rx="5" fill="${C.frond}" stroke="${C.gold}" stroke-width="2"/>` + text(X(pumpX) - 33, Y(pumpY) - 50, 'C', 14, C.gold, 800, 'middle');
  s += `<path d="M${X(pumpX) + 18} ${Y(pumpY) - 11} l11 11 l-11 11 l-11 -11z" fill="${C.water}" stroke="${C.night}" stroke-width="1.5"/>`;
  s += '</g>';
  s += `<rect x="${MX}" y="${MY}" width="${MW}" height="${MH}" rx="18" fill="none" stroke="${C.line}" stroke-width="2"/>`;
  // north arrow + scale bar
  s += `<g transform="translate(${MX + MW - 60} ${MY + 64})"><circle r="30" fill="rgba(20,17,13,.8)" stroke="${C.line}"/><path d="M0 -20 L9 8 L0 3 L-9 8z" fill="${C.sand}"/>${text(0, 24, 'N', 12, C.sand, 800, 'middle')}</g>`;
  const sb = (50 / MPP) * k;
  s += `<g transform="translate(${MX + 30} ${MY + MH - 40})"><rect x="-12" y="-30" width="${sb + 24}" height="50" rx="10" fill="rgba(20,17,13,.8)"/><rect width="${sb}" height="7" fill="${C.sand}"/><rect width="${sb / 2}" height="7" fill="${C.night}" stroke="${C.sand}"/>${text(0, -10, '0', 12, C.sand, 700)}${text(sb, -10, '50 m', 12, C.sand, 700, 'end')}</g>`;
  s += text(MX + MW - 10, MY + MH + 24, 'Imagery: Esri, Maxar, Earthstar Geographics, and the GIS User Community', 12.5, C.muted, 500, 'end');

  // legend
  const LX = 1380;
  s += `<rect x="${LX}" y="${MY}" width="500" height="${MH}" rx="18" fill="rgba(30,26,20,.8)" stroke="${C.line}"/>`;
  s += text(LX + 30, MY + 50, 'ON THIS FARM', 14, C.muted, 800, 'start', 'letter-spacing="2.4"');
  const stats: [string, string][] = [[String(det.palms.length), 'date palms found by the scan'], [`${det.areaHa.toFixed(1)} ha`, `${Math.round(bw)} × ${Math.round(bh)} m boundary`], ['6 + ' + det.palms.length, 'line valves + palm valves'], ['4', 'zones, each with a soil probe']];
  stats.forEach(([v, l], i) => {
    const y = MY + 100 + i * 70;
    s += text(LX + 30, y, v, 34, i === 0 ? C.water : C.sand, 800) + text(LX + 30, y + 24, l, 15, C.muted, 500);
  });
  s += `<line x1="${LX + 30}" x2="${LX + 470}" y1="${MY + 392}" y2="${MY + 392}" stroke="${C.gold}" stroke-opacity=".4"/>`;
  s += text(LX + 30, MY + 430, 'LEGEND', 14, C.muted, 800, 'start', 'letter-spacing="2.4"');
  const leg: [string, string][] = [
    [`<circle cx="14" cy="0" r="6" fill="${C.gold}" stroke="${C.night}"/>`, 'Palm (real position)'],
    [`<rect x="9" y="-5" width="10" height="10" fill="${C.water}"/>`, 'Palm valve, one per palm'],
    [`<line x1="0" y1="0" x2="28" y2="0" stroke="${C.water}" stroke-width="3.4"/>`, 'Irrigation line (6) + drip tubes'],
    [`<circle cx="14" cy="0" r="11" fill="${C.night}" stroke="${C.gold}" stroke-width="2"/><text x="14" y="4" ${F} font-size="9" font-weight="800" fill="${C.gold}" text-anchor="middle">V</text>`, 'Line valve V1–V6'],
    [`<rect x="5" y="-7" width="18" height="14" rx="3" fill="${C.raised}" stroke="${C.gold}" stroke-width="1.6"/>`, 'Line node (drives palm valves)'],
    [`<circle cx="14" cy="0" r="11" fill="${C.night}" stroke="${C.fresh}" stroke-width="2"/><text x="14" y="4" ${F} font-size="10" font-weight="800" fill="${C.fresh}" text-anchor="middle">S</text>`, 'Soil probe, one per zone'],
    [`<rect x="0" y="-10" width="28" height="20" rx="3" fill="#d8c8a8"/>`, 'Pump house + well'],
    [`<path d="M14 -10 l10 10 l-10 10 l-10 -10z" fill="${C.water}"/>`, 'Flow meter + water salinity sensor'],
    [`<rect x="2" y="-11" width="24" height="22" rx="4" fill="${C.frond}" stroke="${C.gold}" stroke-width="2"/>`, 'Field controller (ESP32)'],
    [`<circle cx="14" cy="0" r="8" fill="${C.coral}"/>`, 'Alert: leak or salt build-up'],
  ];
  leg.forEach(([sym, l], i) => {
    const y = MY + 470 + i * 42;
    s += `<g transform="translate(${LX + 30} ${y})">${sym}</g>` + text(LX + 76, y + 5, l, 16, C.sand, 600);
  });
  s += '</svg>';
  render(s, 'farm-map.png');
  writeFileSync(resolve(out, 'farm-map.svg'), s);
  return det.palms.length;
}

workflow();
const n = farmMap();
console.log(`docs/system/workflow.png and farm-map.png written (${n} palms on the map)`);
