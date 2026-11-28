# ECOQUEST — Testing

## Test commands

```bash
npm run test          # Jalankan semua test sekali
npm run test:watch    # Jalankan test dalam mode watch
npm run typecheck     # TypeScript type checking
npm run lint          # ESLint
npm run build         # Production build
```

## Test coverage

Phase 1 mencakup:

- React application rendering.
- GameCanvas mount/unmount.
- Phaser initialization dan lifecycle cleanup.
- Phaser-to-React event bridge.
- React-to-Phaser command bridge.
- Zustand store actions.
- Responsive layout smoke test.
- Production build.

## Test results — 29 November 2026

| Check | Status | Bukti |
|---|---|---|
| `npm run typecheck` | PASS | `tsc -b` selesai tanpa error. |
| `npm run lint` | PASS | `eslint .` selesai tanpa error atau warning. |
| `npm run test` | PASS | 4 test files, 19 tests lulus. |
| App render dan navigasi | PASS | Landing, menu, peta, mission selection, locked state, dan game screen diuji. |
| GameCanvas mount/re-render | PASS | Factory Phaser hanya dibuat satu kali per mounted canvas. |
| GameCanvas cleanup | PASS | `destroy(true)` dipanggil ketika unmount; listener bridge dilepas. |
| Phaser → React event | PASS | `REQUEST_OPEN_LEARNING_PANEL` membuka panel React dalam test dan browser nyata. |
| React → Phaser command | PASS | `PAUSE_GAME`/`RESUME_GAME` diterima bridge; pause overlay divalidasi dalam browser nyata. |
| Zustand integration | PASS | Screen/panel/visited interaction state diuji. |
| `npm run build` | PASS dengan warning | Build Vite selesai; bundle Phaser menghasilkan warning chunk 1.624 MB (>1.600 kB). |

## Browser manual verification — 29 November 2026

Browser Chromium lokal pada `http://localhost:5199`:

1. Phaser canvas berhasil render (`960×540` design resolution; scaled CSS `916×515` pada viewport test).
2. World status menjadi `Phaser siap`.
3. Interaksi keyboard ke NPC dan saluran air meningkatkan progress Phaser dari `0/3` ke `2/3`.
4. Interaksi saluran air membuka `LearningPanel` React dan menjeda world Phaser.
5. Tombol **Saya Mengerti** menutup panel dan meneruskan command resume ke Phaser.
6. Tombol **Jeda** React mengirim command pause; Phaser menampilkan overlay `Jeda — dunia dihentikan`.
7. Tidak ada horizontal overflow pada landing dan world map di lebar `390 px`, `768 px`, dan `1280 px`.

Bukti visual internal:

- `.docs/proof-learning-panel.png`
- `.docs/proof-pause-state.png`
- `.docs/proof-mobile-390.png`

## Known issues

- Browser test otomatis penuh untuk Phaser belum tersedia karena jsdom tidak mengimplementasikan Canvas/WebGL. Lifecycle dan bridge diuji dengan factory mock; boot Phaser tervalidasi manual di Chromium.
- Bundle JavaScript production sekitar 1.624 MB minified / 436 KB gzip karena Phaser. Code splitting/lazy loading Phaser dievaluasi pada fase berikutnya jika target jaringan memerlukan pengurangan initial load.


## Manual verification

1. Buka `http://localhost:5173` pada desktop.
2. Verifikasi landing page, main menu, how to play, world map, mission selection.
3. Masuk ke Game Prototype; pastikan Phaser canvas muncul.
4. Klik objek di canvas; pastikan Learning Panel terbuka.
5. Tutup Learning Panel; pastikan Phaser resume.
6. Uji resize browser.
7. Uji pada mobile viewport melalui DevTools.

## Known issues

- Belum ada.

