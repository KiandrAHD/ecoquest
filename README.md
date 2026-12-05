# ECOQUEST — The Future Is in Your Hands

ECOQUEST adalah game edukasi simulasi berbasis web untuk membantu pelajar memahami pembangunan berkelanjutan melalui eksplorasi, pembelajaran, pengambilan keputusan, simulasi, dan refleksi.

> **Learn Today. Shape Tomorrow.**

## Status

**Phase 7 — Release Candidate preparation.** Kampanye enam bab dan enam distrik sudah diimplementasikan. Quality gate lokal lulus; real-world playtesting 5–10 pelajar masih pending.

Build saat ini mencakup:

- Landing page, main menu, panduan, peta Nusantara Valley, halaman detail distrik, dan dunia gameplay Phaser.
- **Enam misi berurutan:** Save Our River, Zero Waste Neighborhood, Clean Water Lessons, Grow the Green, Power the Future, dan Circular City.
- **Enam distrik:** Sungai, Pasar, Pendidikan, Hijau, Energi, dan Waste. Misi terkunci ditolak pada navigation/store path, bukan hanya disembunyikan.
- Briefing, investigasi objective, panduan arah, NPC dialogue, materi belajar, mini-game, keputusan kota, konsekuensi dunia, reward, jurnal/refleksi, dan transition flow.
- Pre-test dan post-test, masing-masing 11 soal, dengan feedback per jawaban, skor deterministik, perbandingan gain, dan Learning Report.
- City Report setelah Misi 06, story flags, enam indikator kota, dan **tiga ending deterministik**: Sustainable City, Balanced City, Recovering City.
- Jurnal Petualangan yang bisa diketik tanpa diblokir kontrol gerak, serta replay misi tanpa hadiah ganda.
- Progres tersimpan otomatis di LocalStorage melalui **save schema v6**; migrasi save lama mempertahankan progres dan memperbaiki rantai unlock tanpa skip chapter.
- Kontrol keyboard, mouse, dan kontrol virtual untuk perangkat sentuh; dukungan reduced motion dan focus guard.

Status bukti ada di [`.docs/PHASE_AUDIT.md`](./.docs/PHASE_AUDIT.md), [`.docs/ACCEPTANCE_MATRIX.md`](./.docs/ACCEPTANCE_MATRIX.md), dan [`.docs/PHASE_PROGRESS.md`](./.docs/PHASE_PROGRESS.md). Bukti QA Phase 7 ada di [`.docs/qa/`](./.docs/qa/). Playtesting pelajar memakai material di [`.docs/playtesting/`](./.docs/playtesting/) (mulai dari [`PROTOCOL.md`](./.docs/playtesting/PROTOCOL.md)) dan tetap **PENDING** sampai peserta nyata selesai.

## Stack

- React 19 + TypeScript + Vite 8
- Phaser 4
- Tailwind CSS 4
- Zustand
- Vitest + Testing Library

## Quick start

```bash
npm install
npm run dev
```

Buka URL Vite yang ditampilkan terminal. Untuk production preview:

```bash
npm run build
npm run preview
```

## Quality commands

Semua command memakai script nyata di `package.json`:

```bash
npm run typecheck
npm run lint
npm run test
npm run build
```

GitHub Actions menjalankan install, lint, typecheck, test, dan production build pada push serta pull request melalui [`.github/workflows/ci.yml`](./.github/workflows/ci.yml).

## Save and migration

- Save key: `ecoquest.save.v1` — jangan ganti tanpa migration plan.
- Current schema: **v6**.
- Save menyimpan progres mission, learning, mini-game, assessment, journal, decision history, world consequences, story flags, completion ledger, dan city indicators.
- Save corrupt/absent memakai default aman. Save versi lebih baru tidak ditebak bentuknya dan tidak dimuat.
- Jangan hapus LocalStorage pemain saat deploy. Instruksi backup/rollback ada di [`.docs/PRODUCTION_DEPLOYMENT.md`](./.docs/PRODUCTION_DEPLOYMENT.md).

## Documentation

- Product source of truth: [`.ECOQUEST_Project_Documentation/`](./.ECOQUEST_Project_Documentation/) — **read-only**.
- Engineering documentation: [`.docs/`](./.docs/).
- Release checklist: [`.docs/RELEASE_CHECKLIST.md`](./.docs/RELEASE_CHECKLIST.md).
- Release notes: [`.docs/RELEASE_NOTES.md`](./.docs/RELEASE_NOTES.md).
- Known issues: [`.docs/KNOWN_ISSUES.md`](./.docs/KNOWN_ISSUES.md).
- Deployment: [`.docs/PRODUCTION_DEPLOYMENT.md`](./.docs/PRODUCTION_DEPLOYMENT.md).
- Rollback: [`.docs/ROLLBACK_PLAN.md`](./.docs/ROLLBACK_PLAN.md).
- QA evidence (Phase 7): [`.docs/qa/`](./.docs/qa/).
- Student playtesting: [`.docs/playtesting/PROTOCOL.md`](./.docs/playtesting/PROTOCOL.md).

## Assets and licensing

Phase 1 uses original inline SVG/CSS/Phaser placeholder shapes. Branding assets are stored under `public/`. No API key, credential, token, or secret belongs in repository files. Check dependency and future third-party asset licenses before release.

Repository source code is licensed under [MIT](./LICENSE). This license does not change licenses of third-party dependencies or future third-party assets.
