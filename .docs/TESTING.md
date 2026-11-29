# Testing

ECOQUEST memisahkan tes pure domain, store/persistence, React overlay, dan browser QA Phaser.

## Cakupan saat ini

- `tests/unit/phase2.test.ts` — invariant indikator, budget, determinisme, duplicate decision, lifecycle mission.
- `tests/unit/decisions.test.ts` — prerequisite, preview non-mutating, budget, dampak indikator, persistence.
- `tests/unit/navigation.test.ts` — active objective dan grid A*.
- `tests/unit/questRoute.test.ts` — planner path, obstacle, unreachable, missing hotspot, simplifikasi waypoint.
- `tests/unit/worldEffects.test.ts` — anchor validation, registry idempotensi, hydration, permanent effect.
- `tests/unit/missionWorldRegistry.test.ts` — routing tiga mission ke River, Market, Energy; objective hotspot ID.
- `tests/unit/completion.test.ts` — evaluator objective/learning/decision/mini-game/reflection, Mission 02 → Mission 03 unlock, idempotent finalization, reward exactly-once, save migration.
- `tests/unit/walkability.test.ts` — deterministic nearest safe spawn/recovery cell, water/bounds rejection, open-neighbour requirement, footprint validator.
- Mini-game engine (`src/engine/miniGame.ts`) — deterministic score, pass threshold, unanswered answers, best-score merge. Browser QA wajib: buka mini-game tiap misi, jawab benar/salah, reload, cek pass dan best score tersimpan.
- `tests/integration/decisionPanel.test.tsx` — panel, fullscreen portal, preview/confirm/apply, pause/resume.
- `tests/integration/gameCanvas.test.tsx` — Phaser lifecycle factory mock.

## Quality gate

```text
npm run lint
npm run typecheck
npm run test
npm run build
```

Semua command wajib pass sebelum commit.

## Browser QA wajib

Dengan browser nyata, verifikasi:

1. Mission 01: golden path, chevron, beacon, objective tracker, touch controls.
2. Discovery → learning → decision: efek dunia muncul sekali dan tetap setelah reload.
3. NPC menampilkan reaksi setelah keputusan terkait.
4. Completion screen hanya muncul setelah semua requirement; reward tidak dobel setelah reload.
5. Continue → intro Mission 02/03, countdown 5 detik, `Tunda`, `Mulai Mission Berikutnya`.
6. Mission 03 → finale; fullscreen tetap aktif sepanjang overlay dan transisi.
7. Market dan Energy dapat dimainkan; tidak ada hotspot River tersisa.
8. Reduced motion mematikan animasi chevron/countdown, tetapi path dan informasi tetap terbaca.

Browser QA bukan pengganti unit test. Catat hasil, browser, viewport, dan save state di changelog milestone.
