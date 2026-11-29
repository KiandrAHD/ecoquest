# ECOQUEST — Engineering Changelog

## Fullscreen Decision System

### 2026-11-29

- Menambahkan tombol `Keputusan Kota` (ScaleIcon) di `MissionHud`, tersedia normal dan fullscreen, dengan `aria-label`, tooltip, dan `aria-pressed`.
- Menambahkan `src/features/decisions/DecisionPanel.tsx`: city overview live, katalog keputusan data-driven, detail + preview sebelum/sesudah, konfirmasi, impact result, dan riwayat.
- Fullscreen: panel portal ke stage root, pause Phaser, lock scroll, fokus panel; resume hanya jika sebelumnya tidak paused; tidak memanggil `document.exitFullscreen()`.
- Eksekusi keputusan lewat simulation engine yang sama dengan preview; validasi prasyarat, budget, dan duplikasi; Eco Coins tidak negatif.
- Menambahkan `DecisionHistoryEntry` + `decisionHistory` ke domain state dan save `ecoquest.save.v1`.
- Decision Journal tampil di `JournalDialog`.
- Memperbaiki sumber kebenaran status objective: HUD, sidebar, pause menu, dan expedition dashboard memakai `summarizeInspection(progression)`; discovery dan learning completion tetap terpisah.
- Menambahkan test unit/integrasi decision system.
- Quality gate: lint, typecheck, 40 test Vitest, production build lulus.
- Verifikasi browser (Chrome via CDP): tombol `Keputusan Kota` membuka dialog di dalam `[data-testid=gameplay-stage]` saat fullscreen (`document.fullscreenElement`), `document.body` overflow terkunci, keputusan tanpa prasyarat dinonaktifkan, dan menutup panel tidak keluar dari fullscreen.

## Phase 2 — Core Game Foundation

### 2026-11-29

- Menambahkan domain model typed (`src/domain/types.ts`): PlayerState, CityState, CityIndicators, MissionDefinition, MissionProgress, MissionObjective, DecisionDefinition, DecisionResult, ProgressionState, LearningProgress, ReflectionEntry.
- Menambahkan invariant boundary (`src/domain/invariants.ts`): clamp indikator 0–100, Eco Coins non-negatif, budget check.
- Menambahkan simulation engine deterministik (`src/engine/simulation.ts`): validate/apply decision, before/after snapshot, duplicate prevention, explanation, tanpa random delta.
- Menambahkan mission engine (`src/engine/mission.ts`): lifecycle mission/objective, required objective gate, unlock Mission 01 → 02 → 03.
- Menambahkan mission/decision data stabil (`src/data/missionDefinitions.ts`) dengan ID objective yang sama dengan hotspot Phaser.
- Menambahkan authoritative game store (`src/stores/gameStore.ts`) dan reward 60 Eco Coins sekali per misi selesai.
- Menambahkan versioned save `ecoquest.save.v1` (`src/services/storage/gameSave.ts`) dengan validasi, corrupt fallback, reset, dan autosave.
- Menghubungkan discovery Phaser ke progress domain di `GameCanvas`; hydrate save di `AppProviders`.
- Menambahkan unit test Phase 2 (`tests/unit/phase2.test.ts`).
- Dokumentasi: `GAME_DOMAIN_MODEL.md`, `SIMULATION_ENGINE.md`, `MISSION_SYSTEM.md`, `PERSISTENCE.md`, `TESTING.md`, `ARCHITECTURE_DECISIONS.md`, `CHANGELOG.md`.

## Gameplay UI Refinement

### 2026-11-29

- Menyatukan canvas Phaser, HUD, kontrol virtual, tombol interaksi, menu jeda, dan panel belajar/dialog ke satu `GameplayStage` sebagai root Fullscreen API.
- Menambahkan HUD layar penuh: ringkasan misi/progres, jurnal, audio, pengaturan, jeda, tombol layar penuh, dan toggle kontrol virtual.
- Menambahkan dashboard ekspedisi, bilah informasi gameplay, sidebar tujuan/catatan lapangan, serta tombol interaksi berbasis target Phaser nyata.
- Menambahkan D-pad sentuh dengan pelepasan input pada pointer up/leave/cancel, blur, tab tersembunyi, jeda, dan unmount.
- Modal Settings dan Journal kini berportal ke `GameplayStage` saat fullscreen agar tetap terlihat dan dapat dipakai.
- Validasi: lint, typecheck, 19 test Vitest, production build, browser desktop; fullscreen memakai `gameplay-stage`, HUD/controller tetap ada, Settings fullscreen dan interaksi diuji.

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

### 2026-11-29 — Visual refinement

- Menambahkan `src/game/art/valleyGeography.ts` sebagai sumber geography murni untuk world map, River District, dan landing preview SVG.
- World map memakai island content bounds, fit responsif, zoom in/out/reset, wheel pointer-anchor, pan clamp, serta bridge/road crossing yang selaras dengan river.
- River District mendapat bridge alignment, secondary paths, distributed landmarks, dan vegetation reservation di jaringan jalan.
- Gameplay viewport diperbesar menjadi responsive 75vh dengan objective overlay, pause overlay, touch D-pad/interact, fullscreen API fallback, dan cleanup lifecycle tetap tunggal.
- Landing world preview diganti static SVG berbasis shared geography; hero approved tetap tidak berubah.
- Browser QA terbaru: 10 screenshot, no console errors, camera follow PASS, hotspot/pause/resume PASS.

