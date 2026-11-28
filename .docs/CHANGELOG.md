# ECOQUEST — Engineering Changelog

## Phase 0 — Product Foundation

### 2026-11-29

- Membaca seluruh dokumen produk: README, PRD, GDD, Education Framework, Technical Architecture, Development Roadmap, Desain_EcoQuest.
- Membuat struktur `.docs/` dengan README, ARCHITECTURE_DECISIONS, DESIGN_HANDOFF, DEVELOPMENT, TECHNICAL_SPIKE, TESTING, CHANGELOG.
- Mendokumentasikan keputusan dependency dan mismatch produk.

## Phase 1 — Technical Spike and Visual Prototype

### 2026-11-29

- Inisialisasi project React + TypeScript + Vite.
- Instalasi Tailwind CSS v4, Phaser v4.2.1, Zustand, Vitest, Testing Library.
- Implementasi `GameCanvas` dengan lifecycle management.
- Implementasi typed event bridge Phaser ↔ React.
- Implementasi visual prototype: Landing, Menu, How to Play, World Map, Mission Selection, Game Prototype, Learning Panel.
- Implementasi Zustand store untuk application state.
- Setup testing dan production build.
- Tambah file LICENSE MIT.
- Validasi browser Chromium: Phaser canvas, event bridge dua arah, pause/resume, dan layout 390/768/1280 px.
- Hasil quality gate: typecheck, lint, 19 test Vitest, dan build production lulus.
- Menambahkan product foundation review dan backlog Phase 0/1.

## Phase A — Visual Acceptance: World Map dan Mission 01

### 2026-11-29

- Main Menu memakai tepat satu logo resmi `public/assets/branding/ecoquest-logo.png`; landing page tidak didesain ulang.
- Menambahkan `src/game/art/iso.ts`: proyeksi tile 2:1, terrain block dengan top/side faces, shadow, bangunan, jembatan, vegetasi, karakter, ECO, dan prop reusable.
- Rewrite `src/game/art/valleyMap.ts`: grid 40×40, elevasi, island mask, sungai berliku dengan bank dan bridge, road, 5 cluster landmark, scenery dan depth baseline.
- Rewrite `src/game/scenes/WorldMapScene.ts`: landmark hitbox, selection ring, contextual labels/status, camera bounds/focus/zoom, drag-pan, wheel zoom, water animation, cleanup.
- Menambahkan `src/game/art/riverVillage.ts` dan rewrite `src/game/scenes/WorldScene.ts`: River District playable, vector player idle/walk, normalized delta-time, bounds/collision, camera follow, hotspot click-to-walk, Bu Sari, ECO, clue/knowledge/community interactions.
- Memperluas typed bridge dengan `PLAYER_INPUT`, `REQUEST_INTERACT`, `FOCUS_HOTSPOT`, `REQUEST_OPEN_DIALOGUE`, payload `objectId`, Learning Panel object-specific dan Dialogue Panel React.
- Dev QA handle memakai typed input bridge dan Phaser scene diagnostics; `scripts/visual-qa.mjs` menangkap desktop/mobile plus interaction evidence; `scripts/analyze-screenshots.mjs` menganalisis PNG tanpa dependency baru.
- Browser acceptance: no console errors; movement scroll `521,448 → 624,448`; hotspot panel membuka; progress `visited=1` bertahan saat pause/resume.
- Quality gate PASS: `npm run typecheck`, `npm run lint`, `npm run test` (4 files/19 tests), `npm run build`.

