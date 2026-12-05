# ECOQUEST — Phase Completion Matrix

Audit terbaru: 5 Desember 2026 (Phase 6.6–7). Product documentation di `.ECOQUEST_Project_Documentation/` dibaca read-only dan tidak diubah.

Status `[x]` hanya bila source, test lulus, dan browser verification ada untuk requirement user-facing. `[/]` = implemented, verifikasi belum lengkap. `[!]` = blocked.

| Phase | Requirement | Implementation | Unit/Integration Test | Browser QA | Status |
|---|---|---|---|---|---|
| 0 | Product foundation, scope, education framework | Product docs tersedia; engineering review ada | N/A | Dokumen dibaca; stakeholder sign-off tidak ada | [/] |
| 1 | React + Phaser spike, screen switching, lifecycle | `GameCanvas`, typed bridge, lazy game screens | `gameCanvas`, `eventBridge` pass | Landing, menu, world map render; 28 screenshot run tanpa console error | [x] |
| 2 | Domain, simulation, persistence, navigation | `engine/`, Zustand, versioned LocalStorage (v6), WorldScene | domain/navigation/persistence/migration tests pass | Map dan Mission 01 world render; live movement camera scroll berubah | [/] |
| 3 | Mission 01 end-to-end | Briefing, objectives, lessons, mini-game, decision, reflection, transition | completion/missionFlow/decision/journal tests pass | Briefing dan pre-test terverifikasi; fresh full completion belum direkam | [/] |
| 4 | Misi 02–05 dan finale enam bab | Mission data 6 misi/6 distrik, registry, transition UI, City Report | completion, replay, registry, energy guidance, locked-mission guard tests pass | Enam halaman misi distrik ter-capture benar; playthrough berurutan penuh pending | [/] |
| 5 | Pre/post assessment dan laporan transparan | deterministic answer-key engine, feedback, report, source links | assessment/storage/educationFlow pass | Pre-test UI 10/11 pernah terverifikasi; post-test + Learning Report UI pending | [/] |
| 6 | QA, mobile, persistence, accessibility, human playtest | QA docs, settings, reduced motion, touch controller, focus trap, halaman & dokumentasi QA | 217 tests pass (30 files) | Desktop + sebagian mobile; matriks viewport penuh dan human 5–10 learner test pending | [/] |
| 7 | CI dan release preparation | `.github/workflows/ci.yml`, release checklist/notes/known issues/deployment docs | Seluruh gate lokal lulus | Belum ada remote CI run; deploy belum diotorisasi | [/] |

## Evidence

- Baseline audit start: `52456b264a0f576cc5dfc445d178776251bc419a`; branch `main`. Latest verified commits sebelumnya: `cb5dfec`, `43e536d`.
- Gates on 5 Desember 2026: `npm run typecheck` pass; `npm run lint` pass; `npm run test` 30 files / 217 tests pass; `npm run build` pass.
- Browser evidence: `.docs/visual-qa/` — 28 screenshot, tanpa console error. `13-district-mission-01..06` semuanya halaman misi nyata setelah perbaikan harness.
- Playtest evidence: `.docs/playtesting/evidence/17-pretest-verified.png`, `18-mission01-briefing.png`.

## Remaining work

1. Satu playthrough browser baru, berurutan, dari landing sampai City Report/ending.
2. Browser mobile QA penuh: 360×640, 390×844, 768×1024, 1366×768, 1920×1080, perangkat sentuh nyata, fullscreen fallback.
3. Audit screen reader, keyboard-only, kontras terukur, dan pengukuran performa runtime.
4. Remote CI green setelah branch di-push.
5. Real 5–10 learner playtest memakai `.docs/playtesting/PLAYTEST_GUIDE.md`.
6. Deploy Phase 7, public-link checks, dan video kompetisi belum diotorisasi / di luar scope sesi ini.
