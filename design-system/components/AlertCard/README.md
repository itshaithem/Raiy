# Alert card

A row in the alert feed: status dot, a title naming the place, one line of evidence with a time, and one action.

Default is a warning (amber dot). `ry-alert--critical` adds a coral outline and a pulsing glowing dot; reserve it for leaks, salt risk and pump faults. The action is usually “Locate in 3D”, which flies the camera to the pipe or palm and pulses it with `glow-critical`. Use `role="alert"` for critical, `role="status"` otherwise. The consumer provides the title, body, time and action.
