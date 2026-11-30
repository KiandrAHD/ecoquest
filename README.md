# ECOQUEST — The Future Is in Your Hands

ECOQUEST adalah game edukasi simulasi berbasis web untuk membantu pelajar memahami pembangunan berkelanjutan melalui eksplorasi, pembelajaran, pengambilan keputusan, simulasi, dan refleksi.

> **Learn Today. Shape Tomorrow.**

## Status

Phase 0–5 selesai dan Phase 6 QA teknis berjalan. Build saat ini mencakup:

- Landing page, main menu, panduan, peta Nusantara Valley, pilihan misi, dan game prototype.
- Tiga misi inti (air, sampah, energi) dengan briefing, investigasi, learning panel, mini-game, keputusan kota, konsekuensi dunia, dan refleksi.
- Pre-test dan post-test (11 soal) dengan feedback per jawaban, skor deterministik, dan Learning Report.
- Jurnal Petualangan yang bisa diketik tanpa diblokir kontrol gerak, dan replay misi tanpa hadiah ganda.
- Progres tersimpan otomatis di LocalStorage (save schema v5).
- Kontrol keyboard, mouse, dan kontrol virtual untuk perangkat sentuh.

Lihat [`.docs/PHASE_AUDIT.md`](./.docs/PHASE_AUDIT.md) untuk status per fase dan bukti. Playtest pelajar dengan 5–10 peserta masih tertunda.

## Stack

- React 19 + TypeScript + Vite
- Phaser 4
- Tailwind CSS 4
- Zustand
- Vitest + Testing Library

## Quick start

```bash
npm install
npm run dev
```

## Quality commands

```bash
npm run typecheck
npm run lint
npm run test
npm run build
```

## Documentation

- Product source of truth: [`.ECOQUEST_Project_Documentation/`](./.ECOQUEST_Project_Documentation/) — **read-only**.
- Engineering documentation: [`.docs/`](./.docs/).

## Assets and licensing

Phase 1 uses original inline SVG/CSS/Phaser placeholder shapes created for this repository. No third-party image, audio, or sprite asset is included. Dependency licenses must remain checked before release; Phaser, React, Vite, Tailwind CSS, Zustand, Vitest, and Testing Library are open-source dependencies with licenses recorded by their package metadata.

Repository source code is licensed under [MIT](./LICENSE). This license does not change licenses of third-party dependencies or future third-party assets.
