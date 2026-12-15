/**
 * Palm detection on a real satellite image, run in the browser.
 *
 * Date palms seen from above are dark, green-tinted crowns on light sand. The detector:
 *  1. scores every pixel by darkness × greenness (grey asphalt and buildings score 0),
 *  2. smooths the score (5×5 box blur),
 *  3. keeps local maxima at least ~3.3 m apart (one per crown) inside the search window,
 *  4. drops isolated hits: a palm in a farm has 3+ neighbours within 12 m,
 *  5. takes the farm boundary as the 2nd–98th percentile box of the cluster.
 * Positions are returned in metres from the image centre (x east, y south).
 */
export interface DetectedPalm {
  x: number;
  y: number;
  /** crown strength 0..1, used for the health layer */
  v: number;
}

export interface Detection {
  palms: DetectedPalm[];
  box: { x0: number; y0: number; x1: number; y1: number };
  areaHa: number;
  ms: number;
}

export interface DetectOptions {
  /** metres per image pixel */
  mpp: number;
  /** half-size of the search window in metres, around the image centre */
  searchHalf: [number, number];
  /** minimum crown spacing in pixels */
  radiusPx?: number;
  threshold?: number;
}

function boxBlur(src: Float32Array, w: number, h: number, r: number) {
  const tmp = new Float32Array(w * h), out = new Float32Array(w * h);
  for (let y = 0; y < h; y++) {
    let acc = 0;
    const row = y * w;
    for (let x = -r; x <= r; x++) acc += src[row + Math.min(w - 1, Math.max(0, x))];
    for (let x = 0; x < w; x++) {
      tmp[row + x] = acc / (2 * r + 1);
      acc += src[row + Math.min(w - 1, x + r + 1)] - src[row + Math.max(0, x - r)];
    }
  }
  for (let x = 0; x < w; x++) {
    let acc = 0;
    for (let y = -r; y <= r; y++) acc += tmp[Math.min(h - 1, Math.max(0, y)) * w + x];
    for (let y = 0; y < h; y++) {
      out[y * w + x] = acc / (2 * r + 1);
      acc += tmp[Math.min(h - 1, y + r + 1) * w + x] - tmp[Math.max(0, y - r) * w + x];
    }
  }
  return out;
}

/** Browser entry: reads the pixels of a loaded image. */
export function detectPalms(img: HTMLImageElement, o: DetectOptions): Detection {
  const w = img.naturalWidth, h = img.naturalHeight;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d', { willReadFrequently: true })!;
  g.drawImage(img, 0, 0);
  return detectPalmsInPixels(g.getImageData(0, 0, w, h).data, w, h, o);
}

/** Works on raw RGBA pixels, so it also runs in Node (scripts/export-diagrams.ts). */
export function detectPalmsInPixels(d: Uint8ClampedArray | Uint8Array, w: number, h: number, o: DetectOptions): Detection {
  const t0 = performance.now();
  // 1. darkness × greenness
  const sc = new Float32Array(w * h);
  for (let i = 0, p = 0; i < sc.length; i++, p += 4) {
    const r = d[p], gg = d[p + 1], b = d[p + 2];
    const grey = Math.abs(r - gg) < 8 && Math.abs(gg - b) < 8;
    if (grey) continue;
    const lum = 0.299 * r + 0.587 * gg + 0.114 * b;
    const veg = Math.min(1, Math.max(0, (gg - b + 8) / 30));
    sc[i] = Math.max(0, 135 - lum) * veg;
  }
  // 2. smooth
  const s = boxBlur(sc, w, h, 2);

  // 3. local maxima in the search window
  const R = o.radiusPx ?? 6, T = o.threshold ?? 18;
  const cx = w / 2, cy = h / 2;
  const hx = Math.round(o.searchHalf[0] / o.mpp), hy = Math.round(o.searchHalf[1] / o.mpp);
  const x0 = Math.max(R, cx - hx), x1 = Math.min(w - R - 1, cx + hx), y0 = Math.max(R, cy - hy), y1 = Math.min(h - R - 1, cy + hy);
  const raw: { x: number; y: number; v: number }[] = [];
  for (let y = y0; y < y1; y++) {
    for (let x = x0; x < x1; x++) {
      const v = s[y * w + x];
      if (v < T) continue;
      let ok = true;
      for (let dy = -R; dy <= R && ok; dy++) {
        for (let dx = -R; dx <= R; dx++) {
          if ((dx === 0 && dy === 0) || dx * dx + dy * dy > R * R) continue;
          const u = s[(y + dy) * w + x + dx];
          if (u > v || (u === v && (dy < 0 || (dy === 0 && dx < 0)))) {
            ok = false;
            break;
          }
        }
      }
      if (ok) raw.push({ x, y, v });
    }
  }

  // 4. drop isolated hits
  const nr2 = (12 / o.mpp) ** 2;
  const keep = raw.filter(p => {
    let n = 0;
    for (const q of raw) if (q !== p && (q.x - p.x) ** 2 + (q.y - p.y) ** 2 <= nr2 && ++n >= 3) return true;
    return false;
  });

  // 5. farm boundary
  const pct = (a: number[], f: number) => a[Math.min(a.length - 1, Math.max(0, Math.floor(f * a.length)))];
  const xs = keep.map(p => p.x).sort((a, b) => a - b), ys = keep.map(p => p.y).sort((a, b) => a - b);
  const bx0 = pct(xs, 0.02) - 6, bx1 = pct(xs, 0.98) + 6, by0 = pct(ys, 0.02) - 6, by1 = pct(ys, 0.98) + 6;
  const inside = keep.filter(p => p.x >= bx0 && p.x <= bx1 && p.y >= by0 && p.y <= by1);
  const vmax = Math.max(1, ...inside.map(p => p.v));
  const m = (px: number, c0: number) => (px - c0) * o.mpp;

  return {
    palms: inside.map(p => ({ x: m(p.x, cx), y: m(p.y, cy), v: p.v / vmax })),
    box: { x0: m(bx0, cx), y0: m(by0, cy), x1: m(bx1, cx), y1: m(by1, cy) },
    areaHa: ((bx1 - bx0) * (by1 - by0) * o.mpp * o.mpp) / 1e4,
    ms: performance.now() - t0,
  };
}
