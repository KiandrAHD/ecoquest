# ECOQUEST — Technical Spike

## Objective

Membuktikan bahwa React, TypeScript, Vite, Phaser, Tailwind CSS, dan Zustand dapat diintegrasikan dengan stabil untuk membangun visual prototype ECOQUEST.

## Environment

- Node.js: `v26.13.0`
- npm: `11.20.0`
- OS: Windows 11
- Browser target: Chromium, Firefox, Safari modern

## Dependency versions

Lihat [`ARCHITECTURE_DECISIONS.md`](./ARCHITECTURE_DECISIONS.md).

## Integration approach

### Vite + React + TypeScript

- Project diinisialisasi dengan `npm create vite@latest` menggunakan template React + TypeScript.
- `@vitejs/plugin-react` v6 menggantikan Babel untuk fast refresh.

### Tailwind CSS v4

- Menggunakan `@tailwindcss/vite` plugin.
- Konfigurasi tema melalui file CSS dengan directive `@theme`.
- Design token ECOQUEST didefinisikan di `src/styles/theme.css`.

### Phaser integration

- Phaser v4.2.1 diinstal sebagai dependency.
- Komponen `GameCanvas` membuat `Phaser.Game` sekali saat mount.
- Instance disimpan di `useRef` dan dihancurkan saat unmount.
- Resize dan error handling ditangani di dalam scene.

### Event bridge

- Typed event bridge menggunakan `EventTarget` standar.
- Event dari Phaser ke React: `GAME_READY`, `PLAYER_INTERACTED`, `REQUEST_OPEN_LEARNING_PANEL`.
- Command dari React ke Phaser: `PAUSE_GAME`, `RESUME_GAME`, `SET_GAME_STATE`.
- Listener didaftarkan dan dibersihkan secara eksplisit.

### Zustand

- Shared store untuk application state: current screen, active panel, mission selection.
- Phaser tidak menyimpan domain state; hanya state visual sementara.

## Experiment results

| Experiment | Result |
|---|---|
| Vite dev server | Berjalan pada `http://localhost:5199` |
| Production build | Berjalan; warning bundle Phaser > 1.600 kB |
| TypeScript strict | `npm run typecheck` lulus |
| Phaser render in React | Browser Chromium: canvas design `960×540` berhasil render |
| Phaser lifecycle cleanup | Test GameCanvas memverifikasi `destroy(true)` saat unmount |
| Phaser → React event | Interaksi saluran air membuka Learning Panel React dalam browser nyata |
| React → Phaser command | Tombol React pause/resume mengubah overlay dan input world Phaser |
| Responsive layout | Tidak ada overflow horizontal pada `390`, `768`, `1280` px |
| Vitest smoke/integration tests | 4 files, 19 tests lulus |

## Known limitations

- Mini-game belum diimplementasi.
- Simulation engine belum diimplementasi.
- Persistence belum diimplementasi.
- Asset final belum tersedia; menggunakan placeholder.

## Exit criteria

- [x] React + TypeScript + Vite berjalan.
- [x] Phaser berhasil di-render di dalam React.
- [x] Tidak ada duplikasi instance Phaser.
- [x] Lifecycle cleanup berjalan.
- [x] Event bridge dua arah berhasil.
- [x] Zustand terintegrasi.
- [x] Visual prototype tersedia.
- [x] Dokumentasi engineering diperbarui.
