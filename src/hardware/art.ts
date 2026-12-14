/* Hand-drawn SVG illustrations of the field hardware Raiy controls.
   Plain strings (no imports) so the same art renders in the app and in
   scripts/export-hardware.ts, which writes the PNGs in docs/hardware/. */

const W = 400, H = 300;
const svg = (id: string, body: string) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-labelledby="${id}-t">` +
  `<title id="${id}-t">${id}</title>` +
  `<defs>
    <radialGradient id="${id}-bg" cx="50%" cy="58%" r="65%"><stop offset="0" stop-color="#2a2319"/><stop offset="1" stop-color="#16130f"/></radialGradient>
    <linearGradient id="${id}-pvc" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f3ede0"/><stop offset=".55" stop-color="#cfc6b4"/><stop offset="1" stop-color="#8f8676"/></linearGradient>
    <linearGradient id="${id}-dark" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4a4339"/><stop offset="1" stop-color="#1f1b16"/></linearGradient>
    <linearGradient id="${id}-sand" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#efe2c6"/><stop offset="1" stop-color="#b9a780"/></linearGradient>
    <linearGradient id="${id}-gold" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f2cd7a"/><stop offset="1" stop-color="#b98a2c"/></linearGradient>
    <linearGradient id="${id}-frond" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2f7a46"/><stop offset="1" stop-color="#143d22"/></linearGradient>
    <linearGradient id="${id}-solar" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#2a4a7a"/><stop offset="1" stop-color="#0f1d36"/></linearGradient>
    <radialGradient id="${id}-glow"><stop offset="0" stop-color="#2BC4D0" stop-opacity=".9"/><stop offset="1" stop-color="#2BC4D0" stop-opacity="0"/></radialGradient>
    <filter id="${id}-sh" x="-20%" y="-20%" width="140%" height="160%"><feDropShadow dx="0" dy="8" stdDeviation="7" flood-color="#000" flood-opacity=".5"/></filter>
  </defs>` +
  `<rect width="${W}" height="${H}" rx="18" fill="url(#${id}-bg)"/>` +
  `<ellipse cx="200" cy="262" rx="150" ry="16" fill="#000" opacity=".35"/>` +
  body +
  `</svg>`;

/** a horizontal pipe from x0 to x1 at height y, radius r, with glowing water at both ends */
const pipe = (id: string, x0: number, x1: number, y: number, r: number, water = true) =>
  `<rect x="${x0}" y="${y - r}" width="${x1 - x0}" height="${2 * r}" fill="url(#${id}-pvc)"/>` +
  `<ellipse cx="${x0}" cy="${y}" rx="${r * 0.35}" ry="${r}" fill="${water ? '#2BC4D0' : '#8f8676'}"/>` +
  (water ? `<ellipse cx="${x0}" cy="${y}" rx="${r * 1.4}" ry="${r * 1.8}" fill="url(#${id}-glow)" opacity=".6"/>` : '') +
  `<ellipse cx="${x1}" cy="${y}" rx="${r * 0.35}" ry="${r}" fill="#cfc6b4"/>`;

export const ART: Record<string, string> = {
  /* 1. ESP32 field controller on a pole with a solar panel */
  controller: svg(
    'controller',
    `<rect x="193" y="58" width="14" height="206" fill="url(#controller-dark)"/>
    <g filter="url(#controller-sh)">
      <polygon points="112,52 276,26 296,92 132,118" fill="url(#controller-solar)" stroke="#8aa0c8" stroke-width="2"/>
      <g stroke="#6f86b4" stroke-width="1" opacity=".7">
        <line x1="153" y1="45" x2="173" y2="111"/><line x1="194" y1="39" x2="214" y2="105"/><line x1="235" y1="32" x2="255" y2="98"/>
        <line x1="122" y1="85" x2="286" y2="59"/>
      </g>
      <polygon points="112,52 276,26 280,38 116,64" fill="#fff" opacity=".08"/>
    </g>
    <g filter="url(#controller-sh)">
      <rect x="140" y="138" width="120" height="118" rx="10" fill="url(#controller-sand)" stroke="#8c7656" stroke-width="2"/>
      <rect x="148" y="146" width="104" height="102" rx="6" fill="none" stroke="#a08e6b" stroke-width="1.5"/>
      <rect x="158" y="158" width="84" height="40" rx="4" fill="#14110D"/>
      <rect x="164" y="166" width="36" height="6" rx="3" fill="#2BC4D0"/>
      <rect x="164" y="178" width="58" height="4" rx="2" fill="#E3B04B" opacity=".8"/>
      <rect x="164" y="187" width="44" height="4" rx="2" fill="#6FA84A" opacity=".8"/>
      <circle cx="230" cy="169" r="5" fill="#2BC4D0"/><circle cx="230" cy="169" r="10" fill="url(#controller-glow)"/>
      <rect x="158" y="208" width="84" height="8" rx="4" fill="url(#controller-gold)"/>
      <text x="200" y="236" text-anchor="middle" font-family="Manrope, Helvetica, Arial, sans-serif" font-weight="800" font-size="15" fill="#5b4a33" letter-spacing="2">RAIY</text>
      <rect x="156" y="256" width="12" height="10" rx="2" fill="#3a332a"/><rect x="176" y="256" width="12" height="10" rx="2" fill="#3a332a"/>
      <rect x="212" y="256" width="12" height="10" rx="2" fill="#3a332a"/><rect x="232" y="256" width="12" height="10" rx="2" fill="#3a332a"/>
    </g>
    <rect x="252" y="108" width="5" height="34" rx="2" fill="#1f1b16"/><circle cx="254.5" cy="106" r="5" fill="#E3B04B"/>
    <path d="M162 266 C 150 280, 120 280, 96 284" stroke="#1f1b16" stroke-width="5" fill="none"/>
    <path d="M238 266 C 252 282, 286 280, 312 284" stroke="#1f1b16" stroke-width="5" fill="none"/>`,
  ),

  /* 2. Line valve: 1½" PVC solenoid valve with flow control */
  lineValve: svg(
    'lineValve',
    `${pipe('lineValve', 36, 364, 196, 22)}
    <g filter="url(#lineValve-sh)">
      <path d="M140 160 h120 a18 18 0 0 1 18 18 v38 a18 18 0 0 1 -18 18 h-120 a18 18 0 0 1 -18 -18 v-38 a18 18 0 0 1 18 -18z" fill="url(#lineValve-dark)"/>
      <rect x="122" y="182" width="156" height="6" fill="#000" opacity=".25"/>
      <rect x="150" y="126" width="100" height="40" rx="8" fill="url(#lineValve-dark)" stroke="#5e554a"/>
      <g fill="#7a6a52">${[160, 180, 200, 220, 240].map(x => `<circle cx="${x}" cy="146" r="3.2"/>`).join('')}</g>
      <rect x="214" y="72" width="40" height="58" rx="6" fill="#1b1814" stroke="#3a332a" stroke-width="2"/>
      <rect x="214" y="92" width="40" height="8" fill="url(#lineValve-gold)"/>
      <circle cx="234" cy="72" r="7" fill="#2a251f"/>
      <rect x="168" y="94" width="8" height="34" fill="#9a8f7d"/>
      <rect x="148" y="86" width="48" height="10" rx="5" fill="url(#lineValve-gold)"/>
    </g>
    <path d="M226 66 C 226 40, 270 40, 300 54" stroke="#E2583E" stroke-width="4" fill="none"/>
    <path d="M242 66 C 244 30, 300 34, 320 62" stroke="#2a251f" stroke-width="4" fill="none"/>
    <g stroke="#2BC4D0" stroke-width="3" stroke-linecap="round" fill="none" opacity=".9">
      <path d="M60 196 h34 m-10 -8 l10 8 l-10 8"/><path d="M306 196 h34 m-10 -8 l10 8 l-10 8"/>
    </g>`,
  ),

  /* 3. Palm valve: latching micro-solenoid on the drip lateral, feeding a bubbler in the basin */
  palmValve: svg(
    'palmValve',
    `<ellipse cx="270" cy="226" rx="104" ry="30" fill="#3a2a1c"/>
    <ellipse cx="270" cy="222" rx="96" ry="26" fill="none" stroke="#6b4f33" stroke-width="10"/>
    <ellipse cx="270" cy="226" rx="78" ry="18" fill="#2BC4D0" opacity=".28"/>
    <ellipse cx="270" cy="226" rx="54" ry="12" fill="none" stroke="#2BC4D0" stroke-width="2" opacity=".7"/>
    <ellipse cx="270" cy="226" rx="30" ry="7" fill="none" stroke="#2BC4D0" stroke-width="2" opacity=".9"/>
    <path d="M300 230 C 296 170, 312 110, 330 40 L 350 40 C 336 110, 326 170, 330 230 Z" fill="#6b4a2e"/>
    <g stroke="#4f3622" stroke-width="2" opacity=".7">${[70, 100, 130, 160, 190].map(y => `<path d="M${318 - (230 - y) * 0.05} ${y} l18 -4"/>`).join('')}</g>
    ${pipe('palmValve', 20, 150, 232, 7)}
    <g filter="url(#palmValve-sh)">
      <rect x="96" y="214" width="40" height="36" rx="5" fill="url(#palmValve-dark)"/>
      <rect x="104" y="150" width="24" height="66" rx="6" fill="#1b1814" stroke="#3a332a" stroke-width="2"/>
      <rect x="104" y="170" width="24" height="7" fill="url(#palmValve-gold)"/>
      <circle cx="116" cy="150" r="10" fill="#2BC4D0"/><circle cx="116" cy="150" r="18" fill="url(#palmValve-glow)"/>
    </g>
    <path d="M136 232 C 170 232, 196 226, 226 224" stroke="#2a251f" stroke-width="9" fill="none" stroke-linecap="round"/>
    <path d="M136 232 C 170 232, 196 226, 226 224" stroke="#2BC4D0" stroke-width="3" fill="none" stroke-linecap="round" opacity=".8"/>
    <rect x="222" y="206" width="8" height="22" rx="2" fill="#E3B04B"/>
    <g stroke="#2BC4D0" stroke-width="2.4" stroke-linecap="round" fill="none">
      <path d="M226 204 q -12 -22 -26 -8"/><path d="M226 204 q 0 -26 0 -26"/><path d="M226 204 q 12 -22 26 -8"/>
    </g>
    <path d="M110 140 C 100 110, 60 110, 44 92" stroke="#E2583E" stroke-width="3" fill="none"/>
    <path d="M122 140 C 124 100, 80 92, 62 76" stroke="#2a251f" stroke-width="3" fill="none"/>`,
  ),

  /* 4. Line node: drives every palm valve on one line, reports to the controller */
  lineNode: svg(
    'lineNode',
    `${pipe('lineNode', 20, 380, 236, 9)}
    ${[230, 280, 330].map(x => `<rect x="${x - 7}" y="208" width="14" height="22" rx="3" fill="#1b1814"/><circle cx="${x}" cy="206" r="5" fill="#2BC4D0"/>`).join('')}
    <path d="M200 196 C 210 216, 226 200, 230 206 M200 196 C 230 230, 276 200, 280 206 M200 196 C 250 244, 326 200, 330 206" stroke="#E3B04B" stroke-width="2" fill="none" opacity=".8"/>
    <g filter="url(#lineNode-sh)">
      <rect x="92" y="98" width="140" height="104" rx="12" fill="url(#lineNode-dark)" stroke="#E3B04B" stroke-opacity=".5" stroke-width="2"/>
      <rect x="104" y="112" width="116" height="30" rx="5" fill="#14110D"/>
      ${[0, 1, 2, 3, 4, 5].map(i => `<circle cx="${116 + i * 19}" cy="127" r="5" fill="${i < 4 ? '#2BC4D0' : '#E2583E'}"/>`).join('')}
      <rect x="104" y="152" width="80" height="6" rx="3" fill="#E3B04B" opacity=".7"/>
      <rect x="104" y="164" width="56" height="6" rx="3" fill="#A8987A" opacity=".6"/>
      <rect x="104" y="202" width="14" height="12" rx="2" fill="#3a332a"/><rect x="190" y="202" width="14" height="12" rx="2" fill="#3a332a"/>
    </g>
    <rect x="212" y="56" width="6" height="44" rx="3" fill="#1f1b16"/><circle cx="215" cy="54" r="6" fill="#E3B04B"/>
    <g stroke="#2BC4D0" stroke-width="2" fill="none" opacity=".75"><path d="M232 46 a18 18 0 0 1 0 22"/><path d="M242 38 a30 30 0 0 1 0 38"/></g>
    <path d="M111 214 C 100 240, 60 230, 40 228" stroke="#1f1b16" stroke-width="4" fill="none"/>`,
  ),

  /* 5. Borehole pump with variable-speed drive and pressure gauge */
  pump: svg(
    'pump',
    `<rect x="244" y="60" width="26" height="150" fill="url(#pump-pvc)"/>
    <rect x="244" y="60" width="130" height="24" fill="url(#pump-pvc)"/>
    <ellipse cx="374" cy="72" rx="8" ry="12" fill="#2BC4D0"/><ellipse cx="374" cy="72" rx="16" ry="22" fill="url(#pump-glow)"/>
    <g filter="url(#pump-sh)">
      <rect x="66" y="168" width="150" height="76" rx="34" fill="url(#pump-frond)"/>
      <g stroke="#0e2b18" stroke-width="3" opacity=".7">${[92, 108, 124, 140, 156, 172].map(x => `<line x1="${x}" y1="176" x2="${x}" y2="236"/>`).join('')}</g>
      <rect x="200" y="172" width="80" height="68" rx="18" fill="url(#pump-dark)"/>
      <circle cx="240" cy="206" r="20" fill="#2a251f" stroke="#5e554a" stroke-width="3"/>
      <rect x="58" y="244" width="232" height="12" rx="4" fill="#3a332a"/>
    </g>
    <g filter="url(#pump-sh)">
      <circle cx="257" cy="118" r="20" fill="#f3ede0" stroke="#8f8676" stroke-width="3"/>
      <path d="M257 118 L 268 106" stroke="#E2583E" stroke-width="3" stroke-linecap="round"/>
      <circle cx="257" cy="118" r="3" fill="#14110D"/>
      <rect x="40" y="54" width="110" height="96" rx="10" fill="url(#pump-sand)" stroke="#8c7656" stroke-width="2"/>
      <rect x="52" y="66" width="86" height="34" rx="4" fill="#14110D"/>
      <text x="95" y="89" text-anchor="middle" font-family="Manrope, Helvetica, Arial, sans-serif" font-weight="800" font-size="16" fill="#2BC4D0">42.0 Hz</text>
      <circle cx="66" cy="122" r="8" fill="url(#pump-gold)"/><circle cx="92" cy="122" r="8" fill="#6FA84A"/><circle cx="118" cy="122" r="8" fill="#E2583E"/>
    </g>
    <path d="M95 150 C 95 170, 120 170, 130 172" stroke="#1f1b16" stroke-width="5" fill="none"/>`,
  ),

  /* 6. Main-line flow meter (pulse output) for water use and leak detection */
  flowMeter: svg(
    'flowMeter',
    `${pipe('flowMeter', 30, 370, 200, 24)}
    <g filter="url(#flowMeter-sh)">
      <rect x="140" y="168" width="120" height="64" rx="12" fill="url(#flowMeter-dark)"/>
      <rect x="128" y="172" width="14" height="56" rx="3" fill="#5e554a"/><rect x="258" y="172" width="14" height="56" rx="3" fill="#5e554a"/>
      <circle cx="200" cy="128" r="56" fill="url(#flowMeter-sand)" stroke="#8c7656" stroke-width="3"/>
      <circle cx="200" cy="128" r="44" fill="#14110D"/>
      <path d="M164 128 a36 36 0 0 1 72 0" stroke="#3a332a" stroke-width="8" fill="none" stroke-linecap="round"/>
      <path d="M164 128 a36 36 0 0 1 54 -31" stroke="#2BC4D0" stroke-width="8" fill="none" stroke-linecap="round"/>
      <text x="200" y="146" text-anchor="middle" font-family="Manrope, Helvetica, Arial, sans-serif" font-weight="800" font-size="18" fill="#E9D8B4">12.4</text>
      <text x="200" y="160" text-anchor="middle" font-family="Manrope, Helvetica, Arial, sans-serif" font-weight="700" font-size="9" fill="#A8987A">L/MIN</text>
    </g>
    <path d="M246 96 C 280 70, 320 76, 350 60" stroke="#1f1b16" stroke-width="5" fill="none"/>
    <g stroke="#2BC4D0" stroke-width="3" stroke-linecap="round" fill="none"><path d="M56 200 h40 m-10 -8 l10 8 l-10 8"/><path d="M304 200 h40 m-10 -8 l10 8 l-10 8"/></g>`,
  ),

  /* 7. Inline water EC (salinity) sensor at the pump outlet */
  ecSensor: svg(
    'ecSensor',
    `${pipe('ecSensor', 30, 370, 214, 24)}
    <g filter="url(#ecSensor-sh)">
      <rect x="170" y="150" width="60" height="44" rx="6" fill="url(#ecSensor-pvc)" stroke="#8f8676"/>
      <rect x="182" y="70" width="36" height="88" rx="8" fill="url(#ecSensor-dark)" stroke="#3a332a" stroke-width="2"/>
      <rect x="182" y="96" width="36" height="8" fill="url(#ecSensor-gold)"/>
      <rect x="176" y="62" width="48" height="16" rx="5" fill="#1b1814"/>
    </g>
    <rect x="160" y="190" width="80" height="48" rx="6" fill="#0f2a2e" opacity=".85"/>
    <rect x="194" y="186" width="12" height="46" rx="4" fill="#2a251f"/>
    ${[198, 210, 222].map(y => `<rect x="190" y="${y}" width="20" height="4" rx="2" fill="#E3B04B"/>`).join('')}
    <ellipse cx="200" cy="214" rx="40" ry="20" fill="url(#ecSensor-glow)" opacity=".55"/>
    <path d="M200 62 C 200 34, 250 30, 290 40" stroke="#1f1b16" stroke-width="5" fill="none"/>
    <g filter="url(#ecSensor-sh)">
      <rect x="276" y="30" width="96" height="52" rx="10" fill="#14110D" stroke="#3a332a"/>
      <text x="324" y="60" text-anchor="middle" font-family="Manrope, Helvetica, Arial, sans-serif" font-weight="800" font-size="17" fill="#6FA84A">2.9</text>
      <text x="324" y="73" text-anchor="middle" font-family="Manrope, Helvetica, Arial, sans-serif" font-weight="700" font-size="8.5" fill="#A8987A">dS/m</text>
    </g>`,
  ),

  /* 8. Soil probe: moisture + salinity at 30, 60 and 90 cm, one per zone */
  soilProbe: svg(
    'soilProbe',
    `<rect x="20" y="110" width="360" height="170" fill="#7a5c3a"/>
    <rect x="20" y="110" width="360" height="12" fill="#b9915e"/>
    <rect x="20" y="170" width="360" height="50" fill="#6b4f33"/>
    <rect x="20" y="220" width="360" height="60" fill="#5a4129"/>
    <g fill="#d9b98a" opacity=".35">${Array.from({ length: 40 }, (_, i) => `<circle cx="${30 + ((i * 89) % 340)}" cy="${128 + ((i * 53) % 140)}" r="${1 + (i % 3)}"/>`).join('')}</g>
    <path d="M300 112 C 296 160, 330 190, 310 240 M300 140 C 270 170, 260 200, 240 236 M304 170 C 340 190, 350 230, 372 262" stroke="#3a2a1c" stroke-width="3" fill="none" opacity=".8"/>
    <g fill="#A8987A" font-family="Manrope, Helvetica, Arial, sans-serif" font-weight="700" font-size="11">
      <text x="40" y="152">30 cm</text><text x="40" y="204">60 cm</text><text x="40" y="256">90 cm</text>
    </g>
    <g filter="url(#soilProbe-sh)">
      <rect x="186" y="88" width="28" height="180" rx="10" fill="url(#soilProbe-dark)"/>
      ${[148, 200, 252].map(y => `<rect x="184" y="${y - 6}" width="32" height="12" rx="4" fill="#E3B04B"/><ellipse cx="200" cy="${y}" rx="44" ry="16" fill="url(#soilProbe-glow)" opacity=".5"/>`).join('')}
      <rect x="168" y="48" width="64" height="48" rx="10" fill="url(#soilProbe-sand)" stroke="#8c7656" stroke-width="2"/>
      <polygon points="160,44 240,36 244,54 164,62" fill="url(#soilProbe-solar)" stroke="#8aa0c8"/>
      <circle cx="220" cy="76" r="5" fill="#2BC4D0"/>
    </g>
    <rect x="226" y="14" width="5" height="30" rx="2" fill="#1f1b16"/><circle cx="228.5" cy="12" r="5" fill="#E3B04B"/>`,
  ),
};

/* How water and data move: pump → filter → meters → line valves → palm valves; sensors report to the controller. */
export const FLOW_DIAGRAM = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 64 1000 226" role="img" aria-label="Water and data flow">
  <defs>
    <marker id="fd-a" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0 L10 5 L0 10 z" fill="#2BC4D0"/></marker>
    <marker id="fd-g" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0 L10 5 L0 10 z" fill="#E3B04B"/></marker>
  </defs>
  <g font-family="Manrope, Helvetica, Arial, sans-serif" font-size="14" font-weight="700" fill="#E9D8B4" text-anchor="middle">
    <g stroke="#2BC4D0" stroke-width="3" fill="none" marker-end="url(#fd-a)">
      <path d="M118 210 H 182"/><path d="M288 210 H 352"/><path d="M458 210 H 522"/><path d="M628 210 H 692"/><path d="M798 210 H 862"/>
    </g>
    <g stroke="#E3B04B" stroke-width="2" stroke-dasharray="5 5" fill="none" marker-end="url(#fd-g)">
      <path d="M405 182 V 120 H 480"/><path d="M575 182 V 120 H 520"/><path d="M745 182 V 120 H 540"/><path d="M65 182 V 120 H 450"/><path d="M915 182 V 120 H 560"/>
    </g>
    <rect x="440" y="78" width="140" height="56" rx="14" fill="#1F5A32" stroke="#E3B04B" stroke-opacity=".6"/>
    <text x="510" y="104">Field controller</text><text x="510" y="122" font-size="11" fill="#A8987A" font-weight="600">ESP32 · Wi-Fi / LoRa</text>
    ${[
      [65, 'Pump + VFD', 'pressure'],
      [235, 'Disc filter', '120 mesh'],
      [405, 'Flow + EC', 'L/min · dS/m'],
      [575, 'Line valves', 'V1–V6'],
      [745, 'Line nodes', '1 per line'],
      [915, 'Palm valves', '1 per palm'],
    ]
      .map(([x, a, b]) => `<rect x="${(x as number) - 53}" y="182" width="106" height="56" rx="12" fill="#29231A" stroke="rgba(233,216,180,.18)"/><text x="${x}" y="207">${a}</text><text x="${x}" y="225" font-size="11" fill="#A8987A" font-weight="600">${b}</text>`)
      .join('')}
    <text x="510" y="276" font-size="12" fill="#A8987A" font-weight="600">Water flows left to right (cyan). Sensor readings and valve commands travel over the dashed gold links.</text>
  </g>
</svg>`;
