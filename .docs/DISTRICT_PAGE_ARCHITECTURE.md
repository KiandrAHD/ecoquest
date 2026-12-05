# District Page Architecture

Status: **shipped**. Every district has its own detail page and gameplay page through one shared page system, not six separate apps.

## Shape

```
World Map  ──►  District Detail  ──►  District Mission  ──►  Gameplay (Phaser)
   ▲                │                      │                     │
   └────────────────┴──────────────────────┴─────────────────────┘
```

`src/features/districts/` owns the shared surfaces:

| File | Role |
|---|---|
| `districtPageConfig.ts` | Authored per-district content (chapter, environment, NPC, story, challenge, learning/decision preview, reflection prompt), keyed by `DistrictId`. |
| `DistrictDetailPage.tsx` | The district page: breadcrumb, chapter/number, name, environment preview, NPC, challenge, learning outcomes, SDG, mission status, objective progress, prior-decision consequence, and the open-mission CTA. |
| `MissionSelect.tsx` (in `src/features/missions/`) | Two explicit modes: `campaign` renders the six-chapter overview, `district` delegates to `DistrictMissionPage`. |
| `DistrictMissionPage.tsx` | The district's mission page: title, storyline, briefing, NPC intro, objective list, gameplay overview, estimated sections, reward, unmet prerequisites, and start/continue/replay. |
| `DistrictStoryPanel.tsx` | Shared story + NPC block used by both pages. |
| `DistrictMissionCard.tsx` | Single mission card used by the campaign overview (one card per chapter). |

Each page is a single component parameterised by the selected district; there is no per-district fork, no duplicated layout, and no second `Phaser.Game`.

## Single-source rule

`District.districtId → District.missionId` (from `src/data/districts.ts`) is the only district↔mission link. A page resolves its mission from `selectedDistrictId`, never from a hardcoded id, and `missionBelongsToDistrict()` rejects any mismatch. Page content is derived from existing authored data:

- district identity + SDG → `DISTRICTS`
- mission summary/accent → `MISSIONS`
- story/goal/outcomes/NPC/steps/decisions → `MISSION_DEFINITIONS[].guidance.briefing`
- world routing → `missionWorldRegistry`

So a district page cannot display another district's mission even if stale state exists.

## State consistency

`appStore` keeps `selectedDistrictId` and `selectedMissionId` reconciled:

- `selectDistrict(id)` clears `selectedMissionId` unless that mission belongs to `id`.
- `selectMission(id)` re-anchors `selectedDistrictId` to the mission's district.

`screenFallback()` gates `district-mission`: navigation is allowed only when the mission is accessible **and** `mission.districtId === selectedDistrictId`; otherwise it falls back to `world-map`. `district-detail` is ungated so locked districts stay readable.

## Gameplay reuse

`GamePrototype` still reads `selectedMissionId` and boots the one shared `WorldScene`. `missionWorldRegistry` maps the mission to its district world, so district page → gameplay keeps one Phaser lifecycle and no canvas is re-created.
