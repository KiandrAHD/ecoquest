# Changelog

## Phase 6.6–6.9 + Phase 7 Release Preparation — 2026-12-05

### Added

- **Store-level campaign guards.** Mutation boundary refuses locked/out-of-order chapters; settlement finalizes only the frontier. Regression `tests/unit/lockedMissionGuards.test.ts` (6) plus locked-decision test.
- **Reconciler frontier repair.** `reconcileProgression` re-locks every unfinished chapter past the first non-completed one.
- **Accessibility:** shared `useDialogFocusTrap` for learning/dialogue/mini-game/decision overlays; `Card` exposes `role="button"` with Enter/Space (ignores nested controls); compact D-pad 36×36 → 44×44 px with pointer capture.
- **GitHub Actions CI** at `.github/workflows/ci.yml` using real scripts on push/PR.
- **Release docs:** `RELEASE_CHECKLIST.md`, `RELEASE_NOTES.md`, `KNOWN_ISSUES.md`, `PRODUCTION_DEPLOYMENT.md`.
- **Playtest materials:** `PLAYTEST_GUIDE.md`, `OBSERVATION_SHEET.md`, `FEEDBACK_QUESTIONNAIRE.md`, `PLAYTEST_REPORT_TEMPLATE.md`.
- **Visual-QA dev helper** `makeAllMissionsAvailableForVisualQa` using the app's own module graph.

### Fixed

- Content: `sunggai`→`sungai`, Chinese `种子`→`benih`, `vegetation`→`tanaman`, `lintar`→`lintas`, `Pemasar`→`Kantor`, "karena Ya, karena…" option, compost described only as fermentation.
- Visual QA district-mission screenshots 02–06 previously captured World Map fallback due to a duplicate Zustand module instance; rerun now captures six real mission pages with no console errors.

### Verification

- `npm run lint` pass · `npm run typecheck` pass · `npm run test` pass: 30 test files, 217 tests · `npm run build` pass.
- Browser QA rerun: 13 district screenshots, no browser console errors.

### Not done

- No fresh continuous full-campaign browser run, full viewport/AT matrix, runtime profiling, remote CI run, or deploy. Human playtest 5–10 learners still BLOCKED; no results fabricated.

## District Pages & Navigation — 2026-12-05

### Added

- Jalur eksplisit **Peta Dunia → Detail Distrik → Detail Misi → Gameplay** untuk semua enam distrik.
- Halaman distrik bersama (`src/features/districts/`) berisi breadcrumb, bab, cerita, pratinjau lingkungan, NPC, tantangan, hasil belajar, SDG, status/progres objective, konsekuensi keputusan, dan CTA detail misi.
- Halaman detail misi spesifik distrik: briefing, NPC, objective, gameplay overview, jumlah tahap, hadiah, prasyarat, mulai/lanjutkan/replay.
- Dokumen arsitektur, alur, registry, dan testing: `DISTRICT_PAGE_ARCHITECTURE.md`, `DISTRICT_NAVIGATION_FLOW.md`, `SIX_DISTRICT_MISSION_REGISTRY.md`, `DISTRICT_PAGE_TESTING.md`.
- Tes registry dan integrasi enam alur distrik (`districtPages.test.ts`, `districtFlow.test.tsx`).
- Screenshot browser untuk seluruh 6 halaman detail distrik, 6 halaman detail misi, dan campaign overview (`.docs/visual-qa/12-*`, `13-*`, `14-*`).

### Changed

- `mission-select` kini merupakan campaign overview **"Enam Bab Petualangan"**. Tidak lagi menjadi halaman generik "Tiga Misi Utama".
- World Map membuka halaman detail distrik, termasuk untuk distrik terkunci yang tetap dapat dibaca.
- Keluar dari gameplay kembali ke halaman detail distrik misi aktif.
- Visual QA mendukung `--only districts` untuk menangkap semua halaman distrik.

### Fixed

- `selectedDistrictId` dan `selectedMissionId` kini konsisten: memilih distrik membuang misi stale lintas-distrik; memilih misi menambatkan distrik pemiliknya.
- Direct navigation ke `district-mission` ditolak bila misi terkunci atau bukan milik distrik terpilih.
- Gameplay tetap memakai lifecycle Phaser bersama dan `missionWorldRegistry`; tidak ada instans `Phaser.Game` baru per halaman.

### Verification

- `npm run lint` pass · `npm run typecheck` pass · `npm run test` pass: 24 test files, 174 tests · `npm run build` pass.
- Browser QA: 13 screenshot (6 detail distrik, 6 detail misi, 1 campaign overview), tanpa browser console error.

## Campaign Expansion — 2026-12-05

Rantai kampanye diperluas dari 3 misi / 5 distrik menjadi **6 misi / 6 distrik** yang strictly linear.

### Added

- Dua misi baru yang benar-benar playable: **03 Pelajaran Air Bersih** (distrik Pendidikan) dan **04 Rawat yang Hijau** (distrik Hijau), masing-masing dengan art distrik, hotspot, mini-game, keputusan, dan konsekuensi kota (`src/game/art/educationDistrict.ts`, `greenDistrict.ts`).
- Indikator kota kini **enam nilai bernama**: `waterQuality`, `wasteManagement`, `environmentalAwareness`, `biodiversity`, `energyEfficiency`, `circularEconomy` (`src/domain/types.ts`, `src/domain/invariants.ts`).
- **Story layer** (`src/data/story.ts`): enam bab, story flag dari keputusan, event naratif, label flag satu sumber.
- **Ending** (`src/data/endings.ts`, `src/engine/ending.ts`): Sustainable / Balanced / Recovering, dievaluasi deterministik dari rata-rata indikator, jumlah indikator kuat, dan jumlah misi selesai.
- **Laporan Akhir Kota** (`CityReportScreen`): enam indikator + delta kampanye, keputusan yang diambil, story flag, perjalanan per bab, dan ending; menjadi tahap baru antara Mission 06 selesai dan Finale.
- **Kebijakan akses** (`src/app/screenAccess.ts`): misi terkunci ditolak di `navigate()` dan `selectMission()`, bukan hanya disembunyikan; post-test ikut digerbang.
- Tes: evaluasi ending, migrasi save v5→v6, perbaikan `reconcileProgression` tanpa cascade, kontrak mini-game/story bab baru, dan kebijakan akses layar.

### Changed

- `power-the-future` mempertahankan ID historisnya tetapi pindah ke posisi **05**, jadi save lama yang menyelesaikannya tidak kehilangan progres energi.
- Bab 03 (Pendidikan) dan 04 (Hijau) tidak lagi hanya hub informasi; keduanya misi bertujuan, keputusan, dan mini-game.

### Fixed

- **Progression cascade** (Critical): `reconcileProgression` hanya membuka satu bab pertama setelah prefix selesai; save legacy (M01/M02 + finale energi lama) kini membuka **hanya** Pendidikan (03), tidak melompat ke 04/05/06.

### Verification

- `npm run lint` pass · `npm run typecheck` pass · `npm test` pass: 22 test files, 149 tests · `npm run build` pass.
- Browser QA: Peta Dunia 6 distrik dengan status kunci benar; penolakan misi terkunci; dunia Pendidikan/Hijau/Sampah memuat; alur Mission 06 → Laporan Akhir Kota → Finale → Peta Dunia.

## Phase 5 + Phase 6 — 2026-11-30

### Added

- Pre-test dan post-test (11 soal: air 3, sampah 3, energi 3, SDG 2) dengan outcome yang sama; post-test menggunakan kalimat dan urutan berbeda (`src/data/assessment.ts`).
- Engine assessment deterministik: skor `correct/total × 100`, kategori transparan, feedback per soal, perbandingan pre/post (gain, per tema, per outcome) — `src/engine/assessment.ts`.
- Persistensi `assessments` pada save v5; skor selalu dihitung ulang dari kunci jawaban saat load.
- Store `submitAssessment(phase, answers)` dan `replayMission(missionId)`.
- Layar `PreTest`, `PostTest`, `LearningReport` dan form bersama `AssessmentForm`.
- Guard fokus keyboard (`src/game/input/keyboardFocusGuard.ts`) agar input jurnal tidak diblokir Phaser.
- Dokumen audit: `PHASE_AUDIT.md`, `PHASE_PROGRESS.md`, `ACCEPTANCE_MATRIX.md`, `PHASE_COMPLETION_MATRIX.md`, `playtesting/PLAYTEST_PLAN.md`, `playtesting/PLAYTEST_REPORT.md`.

### Fixed

- Journal typing (Critical): W/A/S/D/E/Space no longer `preventDefault`ed while a text field is focused.
- Mission replay (Critical): completed missions can be replayed; mission-local state resets, global state and ledger preserved.
- Completion overlay re-arms after a replay.
- `scrollIntoView` optional call for jsdom test stability.

### Verification

- `npm run lint` pass (0 errors, 0 warnings).
- `npm run typecheck` pass.
- `npm run test` pass: 20 test files, 133 tests.
- `npm run build` pass.

### Browser QA

- Evidence di `.docs/playtesting/evidence/01..16`.
- Pre-test 91 → post-test 100 (+9), Learning Report lengkap; replay misi 01 mempertahankan coins/indikator/ledger/refleksi.

## P0 Mission Systems — 2026-11-29

### Added

- Active objective selector, deterministic grid A*, route planner, golden path, chevron, beacon, and responsive HUD objective guidance.
- Unified walkability geometry for district map, collision, A*, safe spawn, auto-walk targets, and input-only stuck recovery; added deterministic safe-cell tests.
- Quest Guide moved under top-left HUD; controller/interact/prompt use separate bottom zones with fullscreen safe-area insets and compact mobile state.
- Reflection action opens validated Journal form; dev-only diagnostics shows evaluator missing requirements and transition ledger state.
- Declarative world consequences with stable collision anchors, idempotent registry/hydration, persisted `worldState`, replay-safe permanent effects, and NPC reaction copy.
- Declarative matching mini-game per mission (`miniGameDefinitions`), deterministic scoring engine, persisted attempts/best score/pass, and a fullscreen-safe `MiniGamePanel`.
- Mission reflection authoring in the Journal dialog, feeding the completion gate.
- Completion evaluator for required objectives, learning, decision, mini-game, and reflection.
- Exactly-once completion ledger and reward handling; old saves migrate without duplicate reward.
- Mission Complete, Next Mission Intro countdown/defer, and Mission 03 finale overlays inside `GameplayStage` fullscreen root.
- Shared mission world registry and playable Market/Energy districts.
- Unit coverage for navigation, world effects, registry, completion, migration, and reward idempotency.

### Verification

- `npm run lint` pass.
- `npm run typecheck` pass.
- `npm run test` pass: 14 test files, 90 tests.
- `npm run build` pass.

### Browser QA

- Captured baseline Mission 02 reflection state: `.docs/visual-qa/09-mission-02-reflection-baseline.png`.
- Desktop/mobile end-to-end completion and Mission 03 transition still require manual evidence capture.
