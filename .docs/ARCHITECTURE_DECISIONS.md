# ECOQUEST — Architecture Decisions

> **Historical decisions:** AD-12 and section 1b record the pre-campaign four-indicator baseline. Current runtime uses six named indicators and save schema v6; see AD-30 below and `PERSISTENCE.md`.

Dokumen ini mencatat keputusan teknis, asumsi, dan perbedaan yang ditemukan selama implementasi. Dokumen produk di `.ECOQUEST_Project_Documentation/` tetap menjadi sumber kebenaran produk.

## Gameplay UI Refinement — Fullscreen Stage

- **Keputusan:** `GameplayStage` adalah satu-satunya elemen Fullscreen API untuk gameplay. Komponen ini membungkus satu instance `Phaser.Game`, HUD React, D-pad, tombol interaksi, menu jeda, dan panel belajar/dialog.
- **Dasar:** browser hanya melukis elemen fullscreen beserta keturunannya. Fullscreen pada wrapper canvas membuat HUD dan kontrol React hilang.
- **Konsekuensi:** `GameCanvas` hanya memiliki lifecycle Phaser; tidak memiliki tombol atau state Fullscreen sendiri. `Phaser.Scale.RESIZE` tetap mengukur container stage saat ukuran fullscreen berubah.
- **Dialog global:** Settings dan Journal hidup di root aplikasi, sehingga memakai external store `fullscreenStage.ts` untuk menentukan target portal. Saat fullscreen, modal dipindahkan ke node stage; saat normal kembali ke `document.body`.
- **Input sentuh:** `VirtualController` mengirim `PLAYER_INPUT`; tombol interaksi mengirim `REQUEST_INTERACT`. Semua input arah dilepas pada `pointerup`, `pointerleave`, `pointercancel`, blur, `visibilitychange`, jeda, dan unmount.
- **Target interaksi:** `WorldScene` mengirim `INTERACT_TARGET_CHANGED` hanya saat hotspot terdekat berubah. Zustand menyimpan target itu agar tombol React punya state aktif/nonaktif dari data dunia nyata, bukan angka atau status hardcode.

## 1. Status keputusan

| ID | Keputusan | Status | Dasar |
|---|---|---|---|
| AD-01 | React + TypeScript + Vite sebagai UI/build | Disetujui | Technical Architecture, Phase 1 |
| AD-02 | Tailwind CSS v4 dengan plugin Vite | Disetujui | Design Specification, efisiensi build |
| AD-03 | Phaser v4.2.1 sebagai game framework | Disetujui | Hasil technical spike |
| AD-04 | Zustand sebagai shared state | Disetujui | Technical Architecture |
| AD-05 | Vitest + Testing Library untuk test | Disetujui | Technical Architecture |
| AD-06 | LocalStorage untuk persistence | Disetujui | Phase 2; game save key `ecoquest.save.v1` |
| AD-07 | Simulation engine pure functions | Disetujui | Phase 2; implemented in `src/engine/` |
| AD-08 | World map dan gameplay dunia memakai Phaser 4 secara bersamaan | Disetujui Phase A | Satu renderer, satu peta, konsistensi visual |
| AD-09 | Aset 2.5D = art module prosedural vector (Phaser Graphics) sebagai placeholder yang konsisten | Disetujui Phase A | Tidak ada asset final, dilarang mengunduh aset tak jelas lisensi |
| AD-10 | Logo resmi dari product documentation disalin ke `public/assets/branding/` | Disetujui Phase A | Produk documentation read-only |
| AD-11 | Lazy load Phaser pada screen world-map dan gameplay | Disetujui Phase A | Landing page tidak memuat runtime Phaser |
| AD-12 | City indicators canonical = 4 indikator (environment, communityWellbeing, economy, resourceEfficiency) | Disetujui Phase A | Menyelesaikan mismatch D-01 |
| AD-13 | Budget awal = 150 Eco Coins, reward complete = 60 Eco Coins | Disetujui Phase A | Baseline prototype paling dekat dengan data misi; disesuaikan setelah playtest |
| AD-14 | World map dan Mission 01 memakai koordinat isometrik tile 2:1 | Disetujui Phase A | `screenX = originX + (gridX-gridY)×32`; `screenY = originY + (gridX+gridY)×16-elevation` menjaga perspektif seluruh prop konsisten. |
| AD-15 | Tile berukuran 64×32 px; elevasi 15 px; blok tanah memiliki ketebalan 22 px | Disetujui Phase A | Top diamond dan dua face tanah membuat terrain benar-benar ber-volume, bukan peta datar. |
| AD-16 | Painter depth memakai projected baseline `screenY` per prop | Disetujui Phase A | Pohon, bangunan, NPC, ECO, dan player saling overlap sesuai posisi dunia tanpa z-index statis. |
| AD-17 | Kamera Phaser memakai bounds, follow lerp, zoom responsif, drag-pan dan wheel zoom pada peta | Disetujui Phase A | Map bisa dieksplorasi desktop/mobile tanpa teleport kamera; gameplay mengikuti player dengan smooth follow. |
| AD-18 | Collision gameplay berbasis grid footprint dan water mask | Disetujui Phase A | Player memakai movement delta-time, diagonal ternormalisasi, bounds, dan tidak dapat melewati air/prop. |
| AD-19 | Hotspot gameplay data-driven memakai typed bridge | Disetujui Phase A | `Hotspot` menyimpan ID, jenis, label, prompt, radius, dan diteruskan sebagai payload objek ke React. |
| AD-20 | Visual QA memakai Chrome CDP, screenshot nyata, diagnostik scene Phaser, dan analisis PNG | Disetujui Phase A | Tidak menambah dependency; bukti mencakup desktop/mobile, move, hotspot, pause/resume, dan komposisi warna. |
| AD-21 | Geography murni shared module dikonsumsi Phaser map dan static landing SVG | Disetujui refinement | Landing tidak boot Phaser, tetapi river, roads, district anchors, dan island proportions tetap konsisten. |
| AD-22 | World-map initial framing memakai content bounds, bukan full atmosphere bounds | Disetujui refinement | Island mengisi viewport tanpa memotong landmark; zoom/pan tetap clamped. |
| AD-23 | Gameplay viewport memakai responsive 75vh desktop, touch controls, dan Fullscreen API fallback | Disetujui refinement | Play area lebih besar tanpa mengubah Phaser stack atau lifecycle tunggal. |

## AD-30 — Campaign expansion baseline (5 December 2026)

- **Decision:** Current campaign has exactly six linear missions: River → Market → Education → Green → Energy → Waste. `power-the-future` keeps its historical ID and occupies Mission 05.
- **Decision:** Current canonical city state has six indicators: `waterQuality`, `wasteManagement`, `environmentalAwareness`, `biodiversity`, `energyEfficiency`, `circularEconomy`.
- **Decision:** Save schema is v6. Legacy four-indicator saves use explicit mapping; progression repair opens only the first missing chapter and never cascades.
- **Decision:** Story flags and ending evaluation remain deterministic domain data. Terminal Mission 06 transitions to a read-only Final City Report, then Finale/Post-Test.

## 1b. Phase 2 — Core Game Foundation

- **Authoritative state:** `useGameStore` (`src/stores/gameStore.ts`) owns player economy, city indicators, mission progression, learning completion, and reflections. `useAppStore` remains UI-only (screen, panel, pause, journal view). Phaser keeps only transient render state.
- **Engine location:** pure simulation and mission engines live in `src/engine/` (`simulation.ts`, `mission.ts`) per AD-07. Domain types and invariants live in `src/domain/`.
- **Indicator key naming:** the canonical four indicators (AD-12) are implemented as `environment`, `community`, `economy`, `resourceEfficiency`. `community` is the short implementation key for "communityWellbeing"; no fifth indicator exists.
- **Initial state:** `environment 45, community 55, economy 60, resourceEfficiency 40`, `ecoCoins 150` per AD-13/D-05.
- **Reward:** completing a mission grants `60` Eco Coins exactly once through persisted `missionCompletions` ledger. Existing v1 saves project completed statuses into records with `rewardGranted: true`.
- **Persistence split:** `ecoquest.save.v1` (domain), `ecoquest.settings.v1` (settings), `ecoquest.progress.v1` (prototype discovery journal). Independent reset paths.

## 1c. Decision System — Fullscreen

- **AD-24** — Decision Panel lives inside `GameplayStage`; while fullscreen it portals to the registered stage root via `useDialogContainer`, never to `document.body`. Reason: the Fullscreen API only paints the fullscreen element and descendants.
- **AD-25** — Preview and execution share `validateDecision` / `applyDecision` from `src/engine/simulation.ts`. No UI-only preview math.
- **AD-26** — Applied decisions are appended to `decisionHistory` (`DecisionHistoryEntry`) in the authoritative store and persisted under `ecoquest.save.v1` (schema version 1 accepts the new optional array).
- **AD-27** — Decision prerequisites are declared in data (`requiredObjectives`) and resolved against `progression`; applying one decision never completes a mission.
- **AD-28** — Objective completion has one source: `useGameStore.progression`. `summarizeInspection` reports `inspected` and `completed` separately; discovery counters no longer drive objective status.
- **AD-29** — Fullscreen open/close uses existing `PAUSE_GAME` / `RESUME_GAME`; `document.exitFullscreen()` is never called by the panel. Resume happens only if gameplay was not already paused.

## 2. Dependency versions

| Package | Version | Alasan |
|---|---|---|
| `react` | `19.3.1` | Latest stable, kompatibel dengan tooling |
| `react-dom` | `19.3.1` | Match React version |
| `vite` | `8.4.0` | Latest stable, `@vitejs/plugin-react` v6 peer |
| `@vitejs/plugin-react` | `6.3.0` | Official plugin, fast refresh |
| `typescript` | `5.8.3` | Stable 5.x, kompatibel dengan Vite/React |
| `phaser` | `4.2.1` | Latest stable, MIT, TS definitions lengkap |
| `tailwindcss` | `4.3.5` | Latest stable, plugin Vite resmi |
| `@tailwindcss/vite` | `4.3.5` | Integrasi Tailwind v4 dengan Vite |
| `zustand` | `5.1.0` | Latest stable, minimal |
| `vitest` | `5.1.2` | Latest stable, Vite native |
| `@testing-library/react` | `16.3.3` | React 19 support |
| `@testing-library/jest-dom` | `8.0.0` | Vitest 5 support |
| `jsdom` | `31.0.1` | DOM environment untuk test |

## 3. React–Phaser integration

### Pendekatan

- Satu komponen `GameCanvas` mengelola satu instance `Phaser.Game` melalui `useRef`.
- Instance dibuat saat mount, dihancurkan saat unmount.
- Tidak ada pembuatan instance baru pada setiap render.
- Scene Phaser mengirim event ke React melalui typed event bridge berbasis `EventTarget`.
- React mengirim command ke Phaser melalui instance game yang tersimpan.

### State ownership

- Zustand: authoritative owner untuk shared domain state (screen, panel, mission selection, city, player, progress, settings).
- Phaser: hanya transient render state (posisi sprite, animasi, kamera, pointer, particle emitter).
- Simulation engine pure functions ditempatkan di `src/engine/` dan dipanggil oleh store actions.

## 4. Art direction (Phase A)

Karena tidak tersedia asset ilustrasi final berlisensi, kami membuat `src/game/art/` yang membangun objek 2.5D dengan Phaser `Graphics`:

- Bentuk berupa siluet terbaca: rumah, pohon, jembatan, panel surya, tempat sampah, pasar, karakter, ECO.
- Setiap objek memiliki outline, fill, dan shadow sederhana.
- Objek di-render dengan depth sorting agar karakter dapat berada di depan/belakang objek sesuai posisi Y.
- Modul art dapat diganti sprite atlas tanpa mengubah logika gameplay.

Aset final dari desainer dapat menggantikan renderer prop di `src/game/art/iso.ts` tanpa mengubah kontrak koordinat, hotspot, bridge, atau gameplay.

## 5. Rejected alternatives

| Alternatif | Alasan penolakan |
|---|---|
| Phaser 3.90.x | Phaser 4.2.1 stabil, lebih modern, dan integrasi dengan Vite/React berhasil pada spike. |
| Tailwind v3 | Tailwind v4 + plugin Vite lebih sederhana dan menjadi arah resmi. |
| Redux Toolkit | Terlalu berat untuk MVP; Zustand cukup. |
| React Router pada Phase 1 | Kompleksitas tidak diperlukan; state-based screen navigation cukup untuk prototype. |
| Mengunduh asset texture tidak jelas lisensi | Risiko lisensi kompetisi. Gunakan vector prosedural sementara. |
| Membuat logo baru | Wajib memakai logo resmi product documentation. |

## 6. Risiko dan asumsi

| Risiko | Mitigasi |
|---|---|
| React Strict Mode dapat memicu mount ganda | GameCanvas memastikan cleanup destroy instance sebelum membuat yang baru. |
| Phaser canvas resize | Scene mengikuti parent container melalui `scale` configuration. |
| Bundle size Phaser | Lazy load Phaser; build production akan diperiksa. |
| Art prosedural kurang realistis | Label sebagai placeholder; dapat diganti sprite final tanpa mengubah sistem. |

## 7. Mismatch produk yang dicatat

| ID | Area | Sumber A | Sumber B | Catatan |
|---|---|---|---|---|
| D-01 | City indicators | GDD/Architecture: 4 indikator | Figma: 3 nilai | Diselesaikan: gunakan 4 indikator canonical (AD-12). |
| D-02 | Initial budget | GDD: 1.000 Eco Coins | Figma: 150 Koin Eco | Diselesaikan: baseline 150 Eco Coins + 60 reward per misi (AD-13); dapat di-tuning. |
| D-03 | Assessment length | Education Framework: 9–12 item | Figma: 3 item | UI assessment dinamis; final count tergantung content review, minimum 6 item (2 per tema). |
| D-04 | Game world | GDD/Architecture: Phaser world dan scene | Figma prototype: koordinat React/DOM | Diselesaikan: seluruh world map dan gameplay di Phaser 4. |
| D-05 | Initial city status | GDD proposal: environment 45, community 55, economy 60, resource 40 | Prototype menampilkan nilai sample 45/52/38 | Diselesaikan: initial state single config environment 45, community 55, economy 60, resource 40. |
| D-06 | Reward and completion | GDD mengusulkan reward/progression | Prototype menambahkan 60 Koin Eco saat complete() | Diselesaikan: reward diberikan sekali setelah validasi misi selesai. |
| D-07 | Screen naming | GDD memakai nama misi Inggris | Figma UI menggunakan label Bahasa Indonesia | Tetap: stable internal ID Inggris, UI Bahasa Indonesia. |
