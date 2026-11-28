# ECOQUEST — Backlog Phase 0 dan Phase 1

Status: diperbarui 29 November 2026

| ID | Pekerjaan | Priority | Dependencies | Expected outcome | Acceptance criteria | Status |
|---|---|---:|---|---|---|---|
| P0-01 | Review product documentation | Must-have | Tidak ada | Product baseline dipahami | Semua 7 dokumen dibaca; konflik dicatat | Done |
| P0-02 | Product foundation review | Must-have | P0-01 | Approved/proposed/unresolved decisions jelas | Review tersedia di `.docs/PRODUCT_FOUNDATION_REVIEW.md` | Done |
| P0-03 | Screen inventory dan user flow | Must-have | P0-01 | Navigasi prototype terdefinisi | 7 screen Phase 1 dan flow dicatat | Done |
| P0-04 | Design foundation | Must-have | P0-01 | Token visual konsisten | Color, typography, radius, responsive baseline tersedia | Done |
| P0-05 | Technology decisions | Must-have | P0-01 | Dependency versions terkunci | Versions dan alasan tercatat | Done |
| P0-06 | Risk register | Must-have | P0-02 | Risiko integrasi/domain teridentifikasi | D-01 sampai D-05 terdokumentasi | Done |
| P1-01 | React + TypeScript + Vite setup | Must-have | P0-05 | App dapat berjalan dan build | Dev server, typecheck, build lulus | Done |
| P1-02 | Tailwind CSS + Zustand | Must-have | P1-01 | UI tokens dan shared state tersedia | Store dan responsive styles digunakan | Done |
| P1-03 | Phaser GameCanvas lifecycle | Must-have | P1-01 | Satu instance dikelola React | Mount/re-render/unmount tests lulus | Done |
| P1-04 | Phaser scenes | Must-have | P1-03 | Boot, preload, world tampil | Canvas render browser nyata | Done |
| P1-05 | Typed event bridge | Must-have | P1-03 | Komunikasi dua arah | Test A/B lulus unit + browser manual | Done |
| P1-06 | Visual prototype navigation | Must-have | P1-02 | Landing/menu/map/missions/game flow | Navigation tests lulus | Done |
| P1-07 | Responsive and accessibility foundation | Should-have | P1-06 | UI usable desktop/mobile | No horizontal overflow; semantic buttons/focus | Done |
| P1-08 | Engineering documentation | Must-have | P1-01–P1-07 | Setup/spike/test actual state tercatat | `.docs/` diperbarui | Done |
| P1-09 | MIT License | Must-have | Tidak ada | Root license tersedia | Official MIT text + copyright | Done |
| P1-10 | Full gameplay, simulation, assessment, persistence | Out of scope | Phase 2 | Tidak dikerjakan di Phase 1 | Tidak ada implementasi | Deferred |

## Backlog priority boundary

### Must-have

Semua P0 dan Phase 1 technical spike, lifecycle, event bridge, visual prototype, test, build, documentation, dan MIT License.

### Should-have

Responsive/accessibility foundation yang dapat divalidasi pada prototype.

### Optional

Asset polish, audio, animation final, SDG Explorer detail, achievement, dan settings.

### Out of scope

Full three-mission gameplay, simulation engine, LocalStorage progression, assessment, Decision Journal, Impact Report, backend, auth, multiplayer, generative AI, live environmental data.
