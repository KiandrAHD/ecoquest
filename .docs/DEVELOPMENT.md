# ECOQUEST — Development Guide

## Prerequisites

- Node.js `>= 22`
- npm `>= 10`
- Git

## Installation

```bash
npm install
```

## Development server

```bash
npm run dev
```

Buka URL yang ditampilkan oleh Vite (biasanya `http://localhost:5173`).

## Build production

```bash
npm run build
```

Output ada di folder `dist/`.

## Type check

```bash
npm run typecheck
```

## Lint

```bash
npm run lint
```

## Test

```bash
npm run test
```

Mode watch:

```bash
npm run test:watch
```

## Scripts

| Script | Perintah |
|---|---|
| `dev` | `vite` |
| `build` | `tsc -b && vite build` |
| `typecheck` | `tsc -b` |
| `lint` | `eslint .` |
| `test` | `vitest run` |
| `test:watch` | `vitest` |
| `preview` | `vite preview` |

## Troubleshooting

### `Phaser is not defined` saat test

Vitest menggunakan jsdom; Phaser membutuhkan browser APIs. Smoke test Phaser menggunakan `happy-dom` atau diuji manual. Lihat `TESTING.md`.

### Port sudah digunakan

Vite akan mencoba port berikutnya secara otomatis. Periksa output terminal.

### React Strict Mode mount ganda

`GameCanvas` sudah ditangani dengan cleanup instance yang benar.
