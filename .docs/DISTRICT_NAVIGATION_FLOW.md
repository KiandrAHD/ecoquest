# District Navigation Flow

Status: **shipped**.

## Screens added

| ScreenId | Access | Description |
|---|---|---|
| `district-detail` | ungated | One page per district, always readable. |
| `district-mission` | gated | The district's single mission page. Rejected if mission locked or mismatched. |
| `mission-select` | ungated (repurposed) | Campaign six-chapter overview. |

Existing `game-prototype`, `pre-test`, `post-test`, `learning-report` unchanged.

## Path: World Map → District Detail → District Mission → Gameplay

```
1. WorldMap
   └─ district selection sets selectedDistrictId
   └─ "Lihat Detail Distrik" → navigate("district-detail")

2. DistrictDetailPage
   └─ shows only selectedDistrictId's mission
   └─ locked districts are readable but gameplay button hidden
   └─ "Lihat Detail Misi" → selectMission(district.missionId) + navigate("district-mission")

3. DistrictMissionPage
   └─ validates missionBelongsToDistrict(selectedDistrictId, selectedMissionId)
   └─ "Mulai Misi" → pre-test check → startMission + navigate("game-prototype")
   └─ "Lanjutkan Misi" (active) or "Putar Ulang Misi" (completed)
   └─ exit → selectDistrict(districtId) + navigate("district-detail")

4. GamePrototype
   └─ reads selectedMissionId, boots WorldScene for correct mission world
   └─ "Keluar dari misi" → returns to district-detail
```

## State consistency rules

- `selectDistrict(id)` clears `selectedMissionId` unless that mission belongs to `id`.
- `selectMission(id)` sets `selectedDistrictId` to the mission's district.
- `screenFallback("district-mission", ...)` allows only when `isMissionAccessible(state, selectedMissionId) && missionBelongsToDistrict(selectedDistrictId, selectedMissionId)`.
- `screenFallback("district-detail", ...)` is ungated — locked pages remain readable.

## screenFallback signature

```typescript
screenFallback(
  screen: ScreenId,
  state: GameDomainState,
  selectedMissionId: MissionId | null,
  selectedDistrictId: DistrictId | null = null,
): ScreenId
```

## Lock enforcement layers

| Layer | Mechanism |
|---|---|
| Domain/UI | `DistrictDetailPage` hides mission CTA for `status === "locked"`. Page text still readable. |
| Domain/UI | `DistrictMissionPage` shows prerequisite banner; start button disabled. |
| Domain/action | `selectMission` rejects missions not in `available | in-progress | completed`. |
| Navigation guard | `screenFallback` for `district-mission` requires both accessible + matching district. |
| Navigation guard | `screenFallback` for `game-prototype` requires mission accessible. |
| Linear progression | `missionFlow.ts` (`getMissionFlow`, `getMissingFlowRequirements`) enforces strict ordering at the engine layer. |

## Exit paths from gameplay

| Trigger | Destination |
|---|---|
| Pause menu → "Keluar dari misi" (no confirm) | `district-detail` |
| Pause menu → "Keluar dari misi" (confirm) → confirm | `district-detail` |
| Pause menu → "Mulai ulang misi" | Restart scene, stay on `game-prototype` |
| Mission complete overlay | Transition to next mission intro or finale |
| Finale complete | `post-test` (after all 6 complete) |
| Post-test complete | `learning-report` then `menu` |

## Campaign overview path

```
WorldMap → DistrictDetailPage → "Enam Bab Petualangan" button → MissionSelect (campaign)
  └─ shows all 6 DistrictMissionCards, each navigates back to its district-detail
```

The campaign overview is **never** the entry point to gameplay. Players must always go through a district page first, which enforces the one-mission-per-district rule and the lock state.
