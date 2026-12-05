# Six District Mission Registry

Status: **shipped**.

## One mission per district — authoritative link

```typescript
// src/data/districts.ts
export interface District {
  id: DistrictId;
  missionId: MissionId | null;  // never hardcoded status; derived from progression
  // ...
}

// Single source of truth: District.missionId ↔ Mission.id ↔ missionWorldRegistry.missionId
```

## Registry entries

| # | DistrictId | District | MissionId | Mission |
|---|---|---|---|---|
| 01 | `river` | Distrik Sungai | `save-our-river` | Selamatkan Sungai Kita |
| 02 | `market` | Distrik Pasar | `zero-waste-neighborhood` | Kampung Minim Sampah |
| 03 | `education` | Distrik Pendidikan | `clean-water-lessons` | Pelajaran Air Bersih |
| 04 | `green` | Distrik Hijau | `grow-the-green` | Tanamkan Kembali Hijau |
| 05 | `energy` | Distrik Energi | `power-the-future` | Energi untuk Masa Depan |
| 06 | `waste` | Distrik Waste | `circular-city` | Kota Sirkular |

## Consistency rules enforced at runtime

1. **One link, no duplicates** — `DISTRICTS.map(d => d.missionId)` has 6 unique entries; none is `null`.
2. **Bidirectional** — `getMission(d.missionId).districtId === d.id` for every district.
3. **World registry aligned** — `getMissionWorld(missionId).districtId === d.id` for every district.
4. **Config aligned** — `DISTRICT_PAGE_CONFIG[districtId].missionId === district.missionId` for every district.
5. **Objective/hotspot IDs match** — `missionWorldRegistry[missionId].objectiveIds` sorted matches `MISSION_DEFINITIONS[missionId].objectives[].id` sorted.
6. **Mismatch rejected** — `missionBelongsToDistrict(districtId, missionId)` returns `false` for any cross-district attempt; `screenFallback` falls back to `world-map`.

## Page config per district

Each entry in `DISTRICT_PAGE_CONFIG` (from `src/features/districts/districtPageConfig.ts`) contains the authored page content derived from existing data:

| Field | Source |
|---|---|
| `chapter` | 01–06, one per district |
| `environment` | District description + role |
| `story` | `MISSION_DEFINITIONS[id].guidance.briefing.background` |
| `npc` | `MISSION_DEFINITIONS[id].guidance.briefing.npc` (from dialogue content) |
| `challenge` | `MISSION_DEFINITIONS[id].guidance.briefing.goal` |
| `gameplay` | District description + mission summary |
| `learningPreview` | SDG targets + mission summary |
| `decisionPreview` | Decision summaries from `MISSION_DEFINITIONS[id].decisions` |
| `reflectionPrompt` | Static authored prompt per district |

## No backward compatibility issues

- `power-the-future` mission id preserved (existing saves reference it).
- `GAME_SAVE_VERSION` unchanged.
- `ecoquest.save.v1` LocalStorage key unchanged.
- `missionWorldRegistry` unchanged for existing missions.
