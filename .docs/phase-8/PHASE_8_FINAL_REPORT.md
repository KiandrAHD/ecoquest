# Phase 8 — Final Report

## A. Ringkasan

Phase 8 menambahkan onboarding berlapis (menu → Cara Bermain → tutorial interaktif),
kontrol sentuh analog + tap-to-move, dan panduan tujuan yang lebih jelas. Tidak ada
sistem gerak kedua: joystick, D-pad, keyboard, dan tap-to-move semuanya masuk ke
`WorldScene.updateMovement` yang sama dan A* yang sama. State domain tetap di
Zustand; Phaser hanya menyimpan state render/input sementara.

## B. Status per deliverable

| # | Deliverable | Status | Bukti |
|---|---|---|---|
| 1 | Menu utama "Cara Bermain" | Implemented + Automated tested | `MainMenu.tsx`, `HowToPlay.tsx`, `phase8HowToPlay` (6) |
| 2 | Video tutorial / fallback jujur + spec | Implemented (fallback) + Automated tested; video asli **Pending** | `TutorialVideo.tsx`, `tutorialContent.ts`, `VIDEO_TUTORIAL_SPECIFICATION.md` |
| 3 | Tutorial interaktif langkah 1–7 | Implemented + Automated tested; Browser/device **Pending** | `tutorialFlow.ts` (7 tests), `InteractiveTutorial.tsx`, `INTERACTIVE_TUTORIAL.md` |
| 4 | HUD mobile + joystick + tombol interaksi kontekstual | Implemented + Automated tested; Real-device **Pending** | `VirtualController.tsx`, `InteractButton.tsx` (`mobileControls` 7) |
| 5 | Tap-to-move (A* lama) | Implemented + Automated tested; Browser **Pending** | `walkability.planTapRoute`, `WorldScene.handleGroundTap` (`tapToMove` 5) |
| 6 | Panduan tujuan 6 misi (fokus Mission 05) | Implemented (hint HUD + label target) ; Human check **Pending** | `MissionHud`, `QuestGuideCard` |
| 7 | Regresi desktop | Implemented + Automated tested | keyboard/D-pad/interact suites pass |
| 8 | QA responsif & aksesibilitas | Automated tested; Browser/SR/device **Pending** | `phase8ResponsiveAccessibility` (10), `RESPONSIVE_QA.md`, `ACCESSIBILITY_AUDIT.md` |

## C. Gate akhir (diukur)

| Gate | Perintah | Hasil |
|---|---|---|
| Lint | `npm run lint` | pass |
| Typecheck | `npm run typecheck` | pass |
| Test | `npm run test` | **273/273 pass, 38 file** |
| Build | `npm run build` | pass |

Ukuran build: `index` 472.98 kB (gzip 138.28), `GameCanvas` 1,454.01 kB (gzip 383.86),
`GamePrototype` 100.28 kB (gzip 26.15), `TutorialVideo` 3.98 kB (gzip 1.54, lazy),
CSS 73.32 kB (gzip 13.16).

## D. Tingkat verifikasi (dibedakan tegas)

| Tingkat | Isi |
|---|---|
| **Implemented** | Semua 8 deliverable ada di kode. |
| **Automated tested** | 273 test pass; 35 test baru Phase 8 (`tutorialFlow` 7, `tapToMove` 5, `mobileControls` 7, `phase8ResponsiveAccessibility` 10, `phase8HowToPlay` 6). |
| **Browser verified** | Hanya build produksi lokal yang dibangun ulang; **tidak ada** walkthrough browser yang dijalankan sesi ini. |
| **Real-device verified** | **Tidak dilakukan.** |
| **Human playtested** | **Tidak dilakukan.** `USER_ACCEPTANCE_TEST.md` masih kerangka kosong. |
| **Pending** | Semua item di atas + video asli + aksesibilitas SR/zoom/contrast + FPS perangkat. |

## E. Kompatibilitas & migrasi

- Key penyimpanan baru `ecoquest.onboarding.v1` (schema v1) terpisah dari
  `ecoquest.save.v1` (v6), `ecoquest.settings.v1`, dan `ecoquest.progress.v1`.
- Save lama tanpa payload onboarding = pemain baru (default `pending`) — tidak ada
  migrasi destruktif. Payload onboarding rusak/versi lama → `pending`.
- `autoTutorial` dan `tapToMove` ditambahkan ke settings dengan normalisasi
  `pickBoolean` sehingga settings lama tetap terbaca (default `true`).
- Tidak ada perubahan pada `GAME_SAVE_VERSION`, `missionFlow`, `missionDefinitions`,
  enam misi, tiga ending, atau reward.

## F. Risiko & catatan teknis

- `GamePrototype` naik +12.52 kB karena overlay tutorial + hint; masih lazy di
  belakang `GamePrototype` chunk.
- Tutorial hanya auto-tampil di Mission 01 (`save-our-river`) agar misi lain tidak
  terganggu; replay dari menu/pengaturan tetap bisa di mana saja.
- `PLAYER_MOVED` menambah event bridge baru; konsumen lama tidak terpengaruh karena
  payload bersifat tambahan.

## G. Commit

| SHA | Message | Milestone | Push |
|---|---|---|---|
| `c41ec0e` | `docs(phase-8): add initial UX and mobile audit` | 0 — audit | **pushed** |
| `24bf42a` | `feat(onboarding): add how-to-play menu and video tutorial` | 1 — menu + Cara Bermain | **pushed** |
| `9a99f93` | `feat(onboarding): add guided first-time interactive tutorial` | 2 — tutorial interaktif | **gagal** (DNS) |
| `6c001af` | `feat(mobile): redesign gameplay HUD and touch controls` | 3 — HUD + joystick | **gagal** (DNS) |
| `eb885c5` | `feat(mobile): add tap-to-move navigation` | 4 — tap-to-move | **gagal** (DNS) |
| `83ad104` | `feat(gameplay): improve contextual hints and objective guidance` | 5 — panduan tujuan | **gagal** (DNS) |
| `25b2d4e` | `test(qa): add phase 8 responsive and accessibility coverage` | 6 — QA | **gagal** (DNS) |
| *lihat `git log -1`* | `docs(phase-8): record implementation and QA results` | 7 — dokumentasi | **gagal** (DNS) |

`git push origin main` gagal pada percobaan pertama setelah `24bf42a` dengan
`fatal: unable to access ... Could not resolve host: github.com`. Tidak ada force
push, tidak ada penulisan ulang history, tidak ada deploy produksi. Commit tetap ada
lokal dan harus di-push ulang saat jaringan/DNS pulih:

```
git push origin main
```

## H. Yang belum dikerjakan (jujur)

1. Push remote 6 commit terakhir (DNS gagal di lingkungan ini).
2. Walkthrough browser produksi untuk tutorial + tap-to-move.
3. Verifikasi perangkat nyata (Android/iOS), FPS, dan thumb reach.
4. Screen reader (NVDA/VoiceOver/TalkBack), zoom 200%, forced colors, axe/Lighthouse contrast.
5. Playtest manusia dengan pemain baru (18 butir UAT).
6. Rekaman video tutorial asli (spec sudah siap di `VIDEO_TUTORIAL_SPECIFICATION.md`).

## I. Cara memverifikasi ulang

```
npm ci
npm run lint
npm run typecheck
npm run test
npm run build
```

Uji manual cepat: buka app → menu → *Cara Bermain* → "Coba kontrol langsung" →
Mission 01 menampilkan tutorial → selesaikan 7 langkah → cek `localStorage`
`ecoquest.onboarding.v1` berisi `status: "completed"` dan `ecoquest.save.v1` tetap
`version: 6`.
