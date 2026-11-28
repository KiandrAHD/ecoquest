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

## Test results

| Test | Status | Catatan |
|---|---|---|
| App render | - | Lihat hasil `npm run test` |
| GameCanvas mount | - | Lihat hasil `npm run test` |
| GameCanvas unmount cleanup | - | Lihat hasil `npm run test` |
| Phaser init | - | Lihat hasil `npm run test` |
| Phaser → React event | - | Lihat hasil `npm run test` |
| React → Phaser command | - | Lihat hasil `npm run test` |
| Zustand integration | - | Lihat hasil `npm run test` |
| Production build | - | Lihat hasil `npm run build` |

*Hasil aktual diperbarui setelah setiap run test.*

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

