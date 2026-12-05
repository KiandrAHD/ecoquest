# Phase 7.1 — Campaign Verification

Tanggal: 5 Desember 2026
Status: **Partially Verified**

## Evidence

- `npm run test`: 33 files, 238 tests passed.
- Unit coverage: six mission definitions, linear progression, locked-mission guards, objective flow, exactly-once completion ledger, replay, save normalization/migration, and three ending fixtures.
- Browser smoke: landing → menu → world map → district detail → district mission → pre-test rendered on current local build. Pre-test exposes 11 radio questions and accepts submission.
- Production build passed.

## Mission matrix

| Mission | Definition | Engine/store tests | Fresh browser completion |
|---|---:|---:|---:|
| 01 Save Our River | Covered | Covered | Not completed in this run |
| 02 Zero Waste Neighborhood | Covered | Covered | Not completed in this run |
| 03 Clean Water Lessons | Covered | Covered | Not completed in this run |
| 04 Grow the Green | Covered | Covered | Not completed in this run |
| 05 Power the Future | Covered | Guidance/route tests | Not completed in this run |
| 06 Circular City | Covered | Mini-game/ending tests | Not completed in this run |

## Endings

Sustainable, Balanced, Recovering have deterministic automated fixtures in `tests/unit/campaignExpansion.test.ts`, extended with exact-threshold boundary coverage (average 68/50, strong value 72, 5-vs-6 completed missions, custom-catalogue fallback) in `tests/unit/endingBoundaries.test.ts`. Browser branch evidence remains pending.

## Save and migration

Automated coverage confirms corrupt JSON fallback, legacy normalization, v5→v6 indicator migration, progression repair, assessment score recomputation, and unknown future-version rejection. Storage quota/read/remove failure paths and clear-isolation are now covered directly by `tests/unit/saveStorageFailure.test.ts`.

## Open blockers

- No single continuous browser playthrough through all missions, post-test, reports, and ending.
- No browser evidence for all three ending branches.
- Real student playtesting pending.
