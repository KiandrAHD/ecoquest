# ECOQUEST — The Future Is in Your Hands

ECOQUEST adalah game edukasi simulasi berbasis web untuk membantu pelajar memahami pembangunan berkelanjutan melalui eksplorasi, pembelajaran, pengambilan keputusan, simulasi, dan refleksi.

> **Learn Today. Shape Tomorrow.**

## Status

Phase 0 dan Phase 1 selesai: foundation produk, technical spike React–Phaser, typed event bridge, dan visual prototype.

Prototype saat ini mencakup:

- Landing page, main menu, panduan, peta Nusantara Valley, pilihan misi, dan game prototype.
- Phaser world placeholder dengan gerak keyboard dan interaksi objek.
- Typed event bridge Phaser → React untuk membuka Learning Panel.
- Command React → Phaser untuk pause/resume.
- Zustand shared application state.

Gameplay misi lengkap, simulation engine, assessment, dan LocalStorage progression belum tersedia. Itu berada di fase berikutnya.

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
