# Performance Budget

Initial targets:

- Main initial JS: ≤200 kB gzip goal; current measured 136.25 kB gzip for `index`.
- Gameplay chunk: document exception; current 383.21 kB gzip due to Phaser.
- No duplicate Phaser bundle.
- No persistent console errors.
- Stable frame rate on representative mobile and desktop hardware.

Budget status: initial JS goal met; gameplay/runtime budgets require browser profiling before enforcement.
