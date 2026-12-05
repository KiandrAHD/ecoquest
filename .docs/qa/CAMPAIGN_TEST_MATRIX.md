# Campaign Test Matrix

| Area | Evidence | Status |
|---|---|---|
| Six authored missions | `missionWorldRegistry`, `campaignExpansion`, mission flow tests | Verified automated |
| Linear unlocks and locked guards | `screenAccess`, `lockedMissionGuards`, `completion` | Verified automated |
| Objective ordering and completion | `missionFlow`, `completion` | Verified automated |
| Reward idempotency/replay | `completion`, `replayMission` | Verified automated |
| Save migration/corruption | `assessmentStorage`, `campaignExpansion`, `saveStorageFailure`, persistence tests | Verified automated |
| Three ending branches | `campaignExpansion`, `endingBoundaries` | Verified automated |
| Continuous browser campaign | Local browser smoke only reached pre-test | Pending |
