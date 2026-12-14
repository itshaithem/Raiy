export const fmt = (n: number) => Math.round(n).toLocaleString('en-US');
export const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
export const ease = (x: number) => 1 - Math.pow(1 - x, 3);
export const easeInOutCubic = (q: number) => (q < 0.5 ? 4 * q * q * q : 1 - Math.pow(-2 * q + 2, 3) / 2);
export const sleep = (ms: number) => new Promise<void>(r => setTimeout(r, ms));
export const reducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
export const ecColor = (ec: number) => (ec > 5 ? 'var(--coral)' : ec > 4 ? 'var(--amber)' : 'var(--sand)');
