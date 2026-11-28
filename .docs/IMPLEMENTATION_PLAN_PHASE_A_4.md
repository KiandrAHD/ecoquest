# ECOQUEST — Implementation Plan: Phase A → Phase 4

Tanggal: 30 November 2026
Status: aktif
Referensi keputusan produk: `.ECOQUEST_Project_Documentation/` (**read-only, tidak diubah**).

Dokumen ini adalah rencana eksekusi berdasarkan audit source code terbaru (commit `5d94a73`).

Analisis aset logo resmi: PNG 1536×1024 RGBA (alpha penuh), isi = maskot ECO (karakter hijau tua dengan aksen kuning/oranye dan daun muda) di atas, dan wordmark teks "ECOQUEST" hijau tua di bawah dengan highlight oranye. Kedua bagian digambar terpisah: elemen maskot dapat dipakai mandiri (favicon, avatar) tanpa memotong wordmark.


---

## 1. Hasil audit repository

### 1.1 Kondisi Git

| Item | Nilai |
|---|---|
| Branch aktif | `main` |
| Remote | `origin` → `https://github.com/KiandrAHD/ecoquest.git` |
| HEAD | `5d94a73 add logos` |
| Working tree | bersih (hanya `dist/` dan `node_modules/` yang di-ignore) |
| License | `LICENSE` MIT di root, dipertahankan |

### 1.2 Kondisi quality gate sebelum pekerjaan

| Perintah | Hasil |
|---|---|
| `npm run typecheck` | PASS |
| `npm run lint` | PASS |
| `npm run test` | PASS — 4 test files, 19 tests |
| `npm run build` | (diuji ulang di setiap milestone) |

### 1.3 Inventaris source aktual

| Area | Kondisi aktual |
|---|---|
| `src/app/App.tsx` | Navigasi berbasis state Zustand, 6 screen: landing, menu, how-to-play, world-map, mission-select, game-prototype |
| `src/stores/appStore.ts` | Store UI saja: screen, panel, selectedMission, selectedDistrict, gameStatus, isPaused, visitedObjects. **Belum ada domain state** |
| `src/data/missions.ts` | 3 misi + status placeholder hardcode (`available` / `locked`) |
| `src/data/districts.ts` | 5 distrik, posisi persentase, status placeholder |
| `src/game/scenes/WorldScene.ts` | River District 2.5D playable: karakter vector animasi, movement delta-time, collision grid, camera follow, NPC/ECO dan hotspot data-driven |
| `src/game/scenes/PreloadScene.ts` | Tidak memuat aset apa pun |
| `src/game/bridge/*` | Typed `EventTarget` bridge, aman dan dipakai ulang |
| `src/game/components/GameCanvas.tsx` | Lifecycle satu instance, cleanup lengkap |
| UI | React screen + komponen kontekstual; Main Menu memakai satu logo resmi `ecoquest-logo.png`; Landing Page dipertahankan tanpa redesign |
| Aset | Hanya `public/favicon.svg` (bukan dari logo resmi). Maskot resmi PNG tersedia di folder dokumentasi produk |
| Tests | 19 test: store UI, bridge, lifecycle canvas, navigasi |

### 1.4 Temuan utama (blocker untuk target)

1. **Tidak ada domain layer**: tidak ada `CityState`, `MissionProgress`, simulation engine, progression, persistence. Status misi/distrik hardcode di data file.
2. **Tidak ada gameplay misi**: tidak ada briefing, learning module, mini-game, decision, journal, impact report.
3. **World map bukan 2.5D**: hanya background sky/land rectangle, sungai rectangle, marker lingkaran.
4. **Gameplay world bukan 2.5D**: seluruh objek geometri dasar, player = rectangle.
5. **Branding belum memakai aset resmi**: header memakai huruf "E", favicon SVG generik, `EcoMascot.tsx` menggambar ulang ECO secara berbeda dari aset resmi.
6. **UI belum konsisten**: komponen tidak terdokumentasi sebagai design system, satu baris JSX menyulitkan perawatan.
7. **Dokumentasi `.docs/` belum mencatat Phase A/2/3/4** karena fase tersebut belum dikerjakan.

Kesimpulan: Phase 0 dan Phase 1 **selesai** sesuai klaim dokumentasi (spike + visual prototype). Tidak perlu mengulang setup. Pekerjaan difokuskan ke Phase A, 2, 3, 4.

---

## 2. Keputusan arsitektur pekerjaan ini

Keputusan detail dicatat di `.docs/ARCHITECTURE_DECISIONS.md` (AD-08 dst). Ringkasan:

1. **Tidak mengganti engine.** Phaser 4.2.1 dipakai untuk world map dan gameplay. React tetap pemilik panel, briefing, learning, decision, jurnal, laporan.
2. **Satu peta Phaser** untuk Nusantara Valley (`WorldMapScene`), bukan dua world map.
3. **Aset visual Phaser = prosedural berbasis vector (Graphics API) yang deterministik** dari modul `src/game/art/`. Alasan: tidak ada aset ilustrasi final berlisensi di repo, tidak boleh mengunduh aset tak jelas lisensinya, dan geometri dasar tersebar bukan solusi. Art module membangun objek 2.5D tersusun (rumah, pohon, jembatan, panel surya, NPC, karakter) dengan outline, shadow, dan depth sorting. Semua objek punya ID stabil dan dapat diganti asset sprite tanpa mengubah sistem.
4. **Aset branding resmi disalin** dari `.ECOQUEST_Project_Documentation/Maskot ECOQUEST_ Kompas Daun Ceria.png` ke `public/assets/branding/` (folder produk tetap utuh). Favicon diturunkan dari crop lambang (mascot + kompas) agar terbaca pada ukuran kecil.
5. **Zustand = authoritative domain state.** Phaser hanya menyimpan transient render state.
6. **Simulation engine pure function** di `src/engine/`.
7. **Persistence**: `ecoquest.save.v1`, versioned, divalidasi, ada migrasi & fallback, diuji.
8. **Data-driven mission content** di `src/data/missions/*` sehingga Mission 02 dan 03 memakai kontrak yang sama.
9. **Lazy loading Phaser** lewat `React.lazy` pada screen game/peta agar landing page tidak memuat runtime Phaser.

---

## 3. Urutan eksekusi dan milestone commit

| # | Milestone | Isi | Gate |
|---|---|---|---|
| M1 | `feat(ui)` | Design tokens diperluas, komponen UI (Button, Card, Badge, Panel, ProgressBar, EmptyState, Dialog), AppHeader baru dengan logo resmi | typecheck/lint/test/build |
| M2 | `feat(branding)` | Salin aset logo resmi, favicon, title, meta | visual cek |
| M3 | `feat(landing)` | Landing page 7 section + animasi (cloud, river, tree, leaf, parallax, reveal) + reduced motion | test |
| M4 | `feat(map)` | WorldMapScene true 2.5D isometric + panel distrik kontekstual + responsive | **Selesai** — tile 64×32, terrain bertingkat berketebalan, sungai berliku/bank/jembatan, 5 landmark fisik, drag-pan/wheel zoom, camera focus, 5 interactive hitbox; QA Chrome desktop/mobile PASS. |
| M5 | `feat(game)` | River District playable 2.5D, karakter, depth sort, collision, kamera, NPC, hotspot, touch controls | **Selesai** — karakter prosedural idle/walk, WASD/panah + typed touch bridge, diagonal ternormalisasi/delta-time, collision/bounds, camera follow, Bu Sari/ECO, 6 hotspot, Learning/Dialogue React, pause/resume progress retained; QA Chrome PASS. |
| M6 | `feat(core)` | Domain types, store slices, simulation engine, progression, interaction registry | unit test |
| M7 | `feat(storage)` | LocalStorage adapter, schema v1, migration, fallback | unit test |
| M8 | `feat(mission-01)` | Briefing → eksplorasi → learning → mini-game → decision → journal → impact report | integration test |
| M9 | `feat(mission-02)` | Zero Waste Neighborhood | integration test |
| M10 | `feat(mission-03)` | Power the Future | integration test |
| M11 | `test` / `docs` | Full flow test, dokumentasi engineering, laporan akhir | semua gate |

---

### Status milestone visual — Phase A (scope selesai)

- Main Menu menampilkan tepat satu logo resmi `public/assets/branding/ecoquest-logo.png`; `EcoMascot` tidak lagi diduplikasi pada screen menu. Landing Page tetap dipertahankan.
- World map memakai proyeksi isometrik 2:1 berbasis grid 40×40, tile 64×32, elevasi 15 px, block thickness 22 px, river polyline, terrain face, bridge, landmark distrik, prop depth-sorted, dan kamera smooth.
- Mission 01 menjadi level River District yang dapat dimainkan: vector character, keyboard/touch input bridge, normalized delta-time movement, tile collision/bounds, camera follow, Bu Sari, ECO, hotspot dan React panel.
- Phaser tetap transient renderer; React/Zustand tetap pemilik screen, panel, pause, dan visited progress. Instance tunggal dan listener cleanup dipertahankan.
- Visual QA browser nyata dan pixel/composition analyzer: `scripts/visual-qa.mjs`, `scripts/analyze-screenshots.mjs`, output `.docs/visual-qa/`.
- Phase 2/3/4 tidak termasuk milestone ini. Pekerjaan berhenti setelah visual acceptance report.
- Refinement visual selesai: shared `valleyGeography.ts`, content-bounds map framing, zoom controls, aligned river bridge/roads, expanded River District paths, static landing preview, gameplay viewport 75vh, touch controls, fullscreen fallback.

## 4. Batasan yang tetap dijaga

- `.ECOQUEST_Project_Documentation/` **tidak disentuh** (diperiksa dengan `git status` + hash sebelum setiap commit).
- Tidak menambah backend, auth, AI generatif, atau data pribadi.
- Tidak menghapus MIT License.
- Semua angka indikator diberi label simulasi game.
- Tidak mengklaim FPS tanpa pengukuran.
