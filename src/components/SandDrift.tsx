import { useEffect, useRef } from 'react';
import { reducedMotion } from '../lib/util';

/** Slow sand particle layer behind everything (110 dots, paused when the tab is hidden). */
export function SandDrift() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = ref.current!;
    const x = c.getContext('2d')!;
    let W = 0, H = 0, raf = 0;
    let P: { x: number; y: number; r: number; v: number; a: number; p: number }[] = [];
    const rs = () => {
      const d = Math.min(devicePixelRatio, 2);
      W = c.width = innerWidth * d;
      H = c.height = innerHeight * d;
      P = Array.from({ length: 110 }, () => ({ x: Math.random() * W, y: Math.random() * H, r: (Math.random() * 1.4 + 0.4) * d, v: (Math.random() * 0.35 + 0.12) * d, a: Math.random() * 0.18 + 0.05, p: Math.random() * 6 }));
    };
    rs();
    addEventListener('resize', rs);
    const rm = reducedMotion();
    const f = (tm: number) => {
      raf = requestAnimationFrame(f);
      if (document.hidden) return;
      x.clearRect(0, 0, W, H);
      for (const p of P) {
        if (!rm) {
          p.x += p.v;
          p.y += Math.sin(tm / 1400 + p.p) * 0.15;
          if (p.x > W + 4) {
            p.x = -4;
            p.y = Math.random() * H;
          }
        }
        x.globalAlpha = p.a;
        x.fillStyle = '#E9D8B4';
        x.beginPath();
        x.arc(p.x, p.y, p.r, 0, 7);
        x.fill();
      }
    };
    raf = requestAnimationFrame(f);
    return () => {
      cancelAnimationFrame(raf);
      removeEventListener('resize', rs);
    };
  }, []);
  return <canvas id="drift" ref={ref} />;
}
