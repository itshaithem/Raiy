/* Small water visuals for the detail cards: ring gauge, 24 h flow chart, bars. */
import { clamp, fmt } from '../lib/util';

/** Ring that fills with water towards a target. */
export function WaterRing({ value, target, size = 132, label, unit = 'L' }: { value: number; target: number; size?: number; label: string; unit?: string }) {
  const r = size / 2 - 10, c = 2 * Math.PI * r;
  const k = clamp(value / Math.max(1, target), 0, 1);
  const over = value > target * 1.05;
  return (
    <div className="ring" style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden="true">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="rgba(233,216,180,.1)" strokeWidth="10" />
        <circle
          className="ringfill"
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={over ? 'var(--amber)' : 'var(--water)'}
          strokeWidth="10"
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - k)}
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
          style={{ filter: over ? undefined : 'drop-shadow(0 0 6px rgba(43,196,208,.6))' }}
        />
      </svg>
      <div className="ringv">
        <b className="num">{fmt(value)}</b>
        <span>
          {unit} / {fmt(target)}
        </span>
        <i>{label}</i>
      </div>
    </div>
  );
}

/** 24-hour flow chart with the irrigation windows and a "now" marker. */
export function Flow24({ profile, now, max, label }: { profile: number[]; now: number; max: number; label: string }) {
  const W = 280, H = 84, pb = 16;
  const X = (q: number) => (q / (profile.length - 1)) * W;
  const Y = (v: number) => H - pb - (clamp(v / Math.max(0.1, max), 0, 1) * (H - pb - 6));
  const pts = profile.map((v, q) => `${X(q).toFixed(1)},${Y(v).toFixed(1)}`).join(' ');
  const nx = (now / 24) * W;
  return (
    <svg className="flow24" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={label}>
      {[0, 6, 12, 18, 24].map(h => (
        <g key={h}>
          <line x1={(h / 24) * W} x2={(h / 24) * W} y1={4} y2={H - pb} stroke="rgba(233,216,180,.08)" />
          <text x={Math.min(W - 10, Math.max(8, (h / 24) * W))} y={H - 3} textAnchor="middle" fontSize="9" fill="#A8987A">
            {String(h % 24).padStart(2, '0')}
          </text>
        </g>
      ))}
      <polygon points={`0,${H - pb} ${pts} ${W},${H - pb}`} fill="rgba(43,196,208,.22)" />
      <polyline points={pts} fill="none" stroke="#2BC4D0" strokeWidth="1.8" strokeLinejoin="round" style={{ filter: 'drop-shadow(0 0 3px rgba(43,196,208,.6))' }} />
      <line x1={nx} x2={nx} y1={4} y2={H - pb} stroke="#E3B04B" strokeWidth="1.5" strokeDasharray="3 3" />
      <circle cx={nx} cy={4} r="3" fill="#E3B04B" />
    </svg>
  );
}

/** Thin bars, one per item (palms on a line, or days of the week). */
export function Bars({ values, highlight, labels, height = 44, closed }: { values: number[]; highlight?: number; labels?: string[]; height?: number; closed?: boolean[] }) {
  const max = Math.max(1, ...values);
  const n = values.length, W = 280, gap = n > 20 ? 1 : 6, bw = (W - gap * (n - 1)) / n;
  return (
    <svg className="bars" viewBox={`0 0 ${W} ${height + (labels ? 14 : 0)}`} aria-hidden="true">
      {values.map((v, i) => {
        const h = Math.max(2, (v / max) * height);
        const col = closed?.[i] ? '#E2583E' : i === highlight ? '#E3B04B' : '#2BC4D0';
        return (
          <g key={i}>
            <rect x={i * (bw + gap)} y={height - h} width={bw} height={h} rx={Math.min(2, bw / 2)} fill={col} opacity={i === highlight || n <= 20 ? 1 : 0.75} />
            {labels && (
              <text x={i * (bw + gap) + bw / 2} y={height + 11} textAnchor="middle" fontSize="9" fill="#A8987A">
                {labels[i]}
              </text>
            )}
          </g>
        );
      })}
    </svg>
  );
}
