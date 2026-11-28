# ECOQUEST — Architecture Decisions

Dokumen ini mencatat keputusan teknis, asumsi, dan perbedaan yang ditemukan selama implementasi Phase 0 dan Phase 1. Dokumen produk di `.ECOQUEST_Project_Documentation/` tetap menjadi sumber kebenaran produk.

## 1. Status keputusan

| ID | Keputusan | Status | Dasar |
|---|---|---|---|
| AD-01 | React + TypeScript + Vite sebagai UI/build | Disetujui | Technical Architecture, Phase 1 |
| AD-02 | Tailwind CSS v4 dengan plugin Vite | Disetujui | Design Specification, efisiensi build |
| AD-03 | Phaser v4.2.1 sebagai game framework | Disetujui | Hasil technical spike |
| AD-04 | Zustand sebagai shared state | Disetujui | Technical Architecture |
| AD-05 | Vitest + Testing Library untuk test | Disetujui | Technical Architecture |
| AD-06 | LocalStorage untuk persistence | Didefer ke Phase 2 | Di luar scope Phase 0/1 |
| AD-07 | Simulation engine pure functions | Didefer ke Phase 2 | Di luar scope Phase 0/1 |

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

- Zustand: authoritative owner untuk shared domain state (screen, panel, mission selection, dll.).
- Phaser: hanya transient render state (posisi sprite, animasi, kamera, pointer).
- Pada Phase 1, simulation engine belum diimplementasi; hanya placeholder state.

## 4. Rejected alternatives

| Alternatif | Alasan penolakan |
|---|---|
| Phaser 3.90.x | Phaser 4.2.1 stabil, lebih modern, dan integrasi dengan Vite/React berhasil pada spike. |
| Tailwind v3 | Tailwind v4 + plugin Vite lebih sederhana dan menjadi arah resmi. |
| Redux Toolkit | Terlalu berat untuk MVP; Zustand cukup. |
| React Router pada Phase 1 | Kompleksitas tidak diperlukan; state-based screen navigation cukup untuk prototype. |

## 5. Risiko dan asumsi

| Risiko | Mitigasi |
|---|---|
| React Strict Mode dapat memicu mount ganda | GameCanvas memastikan cleanup destroy instance sebelum membuat yang baru. |
| Phaser canvas resize | Scene mengikuti parent container melalui `scale` configuration. |
| Bundle size Phaser | Build production akan diperiksa; hanya scene yang diperlukan yang dimuat. |

## 6. Mismatch produk yang dicatat

| ID | Area | Sumber A | Sumber B | Catatan |
|---|---|---|---|---|
| D-01 | City indicators | GDD/Architecture: 4 indikator | Figma: 3 nilai | Belum ada dampak pada Phase 1; perlu sinkronisasi sebelum vertical slice. |
| D-02 | Initial budget | GDD: 1.000 Eco Coins | Figma: 150 Koin Eco | Belum ada dampak pada Phase 1; perlu keputusan balancing. |
| D-03 | Assessment length | Education Framework: 9–12 item | Figma: 3 item | Belum ada dampak pada Phase 1; UI assessment harus dinamis. |

*Lihat `DESAIN_EcoQuest.md` bagian Mismatch Register untuk detail selengkapnya.*

