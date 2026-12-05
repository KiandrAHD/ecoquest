# District Page Testing

Status: **shipped**.

## Automated coverage

| Suite | File | What it proves |
|---|---|---|
| Unit | `tests/unit/districtPages.test.ts` | One primary mission per district, bidirectional district↔mission link, world registry alignment, gameplay config, objective IDs match hotspot IDs, page config authored for every district, district status derivation on lock/active/complete, briefing structure. |
| Unit | `tests/unit/screenAccess.test.ts` | `district-mission` allowed for accessible+matching, rejected for locked, rejected for cross-district mismatch, `district-detail` ungated. |
| Integration | `tests/integration/districtFlow.test.tsx` | All six district flows end-to-end: world-map → district-detail → district-mission → gameplay, only one mission visible per page, locked districts readable but gameplay blocked, stale mission cleared on district switch, exit from gameplay returns to district page. |
| Integration | `tests/integration/navigation.test.tsx` | District detail page (not mission list) after world-map selection, campaign overview separate with six chapters, locked mission cannot be selected, direct navigation to locked mission rejected, pre-test gate. |

### Key invariants tested

1. **One primary mission per district** — `DISTRICTS` has 6 unique `missionId`s, none `null`.
2. **Mission ↔ district link** — `getMission(d.missionId).districtId === d.id`.
3. **World registry** — `getMissionWorld(missionId).districtId === d.id`.
4. **Gameplay config** — `DISTRICT_PAGE_CONFIG[districtId].missionId === district.missionId`.
5. **Objective IDs match hotspot IDs** — `missionWorldRegistry[missionId].objectiveIds` equals `MISSION_DEFINITIONS[missionId].objectives[].id`.
6. **Page shows only its mission** — other district titles never appear on a district page.
7. **No district/mission conflict** — `missionBelongsToDistrict` rejects mismatches; `screenFallback` falls back to `world-map`.
8. **Lock enforcement** — locked districts readable, gameplay blocked, `selectMission` rejects locked ids.
9. **Completion updates district status** — `getDistrictStatus` mirrors mission lifecycle.
10. **Stale mission cleared** — `selectDistrict` clears `selectedMissionId` when it does not belong to the new district.

## Run

```bash
npm run lint        # eslint
npm run typecheck   # tsc -b
npm run test        # vitest run (30 files / 217 tests)
npm run build       # tsc -b && vite build
```

## Browser verification (screenshots)

`scripts/visual-qa.mjs --only districts` drives the real app in headless Chrome and writes:

| Screenshot | Screen |
|---|---|
| `12-district-detail-01-sungai.png` … `12-district-detail-06-waste.png` | `district-detail` for each of the six districts |
| `13-district-mission-01-sungai.png` … `13-district-mission-06-waste.png` | `district-mission` for each of the six districts |
| `14-campaign-overview-six-chapters.png` | `mission-select` campaign overview (six chapters, separate from district pages) |

Latest run: 13 screenshots, **no browser console errors**. Every `district-mission` screenshot shows the correct mission's title, briefing, objectives, and NPC for its district — no other district's mission is visible anywhere.

Screenshots live in `.docs/visual-qa/`.

## Manual playtest checklist

1. Land → Menu → World Map. Confirm six districts with derived status badges.
2. Select Distrik Sungai → "Lihat Detail Distrik". Confirm chapter 01, story, NPC, environment preview, SDG, objective progress, "Lihat Detail Misi".
3. Confirm the page shows only Mission 01 (no "Tiga Misi Utama", no other chapter titles).
4. "Lihat Detail Misi" → district mission page. Confirm briefing, objectives, gameplay overview, reward, start button.
5. "Mulai Misi" → gameplay boots the river world (not another district's map).
6. Pause → "Keluar dari misi" → confirm → returns to Distrik Sungai detail page.
7. Repeat steps 2–6 for Pasar, Pendidikan, Hijau, Energi, Sampah.
8. Before completing Mission 01, open Distrik Pasar: detail readable, gameplay blocked, "Lihat Detail Misi" hidden.
9. Complete Mission 01 → Distrik Pasar unlocks and shows its own mission.
10. World Map → any district → "Enam Bab Petualangan" → campaign overview lists all six chapters; each card returns to its district page.
