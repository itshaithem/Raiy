# Valve toggle

One row per irrigation line: name, live flow rate, litres today and a big Open/Closed switch.

The switch is a `<button class="ry-switch" role="switch" aria-checked>`; open turns it water-cyan with `glow-water`, which is the same visual language as the particles flowing in 3D. Toggling must start or stop the water in the scene immediately; the flow value counts to its new rate over ~800ms. The thumb moves with `inset-inline-start`, so it mirrors correctly in RTL.

The consumer provides the zone/line name, flow (L/min), litres today and the change handler.
