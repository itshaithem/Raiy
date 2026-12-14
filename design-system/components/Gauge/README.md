# Gauge

A semicircular arc gauge with a big value in the bowl and an eyebrow label underneath, used in the live strip.

The arc is SVG with `pathLength="100"`; set `stroke-dashoffset` to `100 - percent` and it sweeps in over 1.2s. Water-family readings (flow) use the glowing water fill; add `ry-gauge--stressed` when a reading crosses its warning threshold (for example water EC above 4 dS/m), and the arc turns amber without glow. The consumer provides value, unit, label, percent and the threshold logic.
