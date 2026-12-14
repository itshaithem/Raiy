# Button

Pill buttons for primary, secondary and quiet actions; gold is the one CTA per screen.

- `ry-btn ry-btn--gold` — the single primary action on a screen (“Find my farm”, “Accept”). Text is `text-on-gold`. Hover lifts 1px and adds `glow-gold`.
- `ry-btn ry-btn--green` — a confirmed forward step that is not the screen's hero (“Build my 3D farm” after the CTA has been used).
- `ry-btn ry-btn--ghost` — secondary (“Use my location”, “Edit”).
- `ry-btn--sm` — 34px high, for actions inside cards.

The consumer provides the label (and its Arabic string) and any 16px leading icon. Use a real `<button>`; `disabled` dims to 45%.
