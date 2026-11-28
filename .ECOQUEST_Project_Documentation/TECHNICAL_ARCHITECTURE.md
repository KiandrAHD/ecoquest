# ECOQUEST — Technical Architecture

> **Product:** ECOQUEST: The Future Is in Your Hands  
> **Version:** 1.0 — Competition MVP  
> **Status:** Proposed baseline; validate in technical spike  
> **Last updated:** 28 November 2026

---

## 1. Architecture Goals

1. Memisahkan UI aplikasi, game rendering, data edukasi, dan logika simulasi.
2. Menghindari duplikasi state antara React dan Phaser.
3. Membuat simulation engine deterministik dan mudah diuji.
4. Menjaga MVP tetap tanpa backend.
5. Menyediakan penyimpanan progres lokal yang memiliki versi schema.
6. Mengutamakan integrasi yang sederhana dan stabil untuk jadwal kompetisi.

## 2. Technology Decisions

| Layer | Technology | Responsibility | Notes |
|---|---|---|---|
| UI framework | React + TypeScript | Pages, UI components, learning flow | React owns application UI |
| Build tool | Vite | Dev server and production build | Use React TypeScript template |
| Game framework | Phaser | 2D world, character, input, animation, mini-games | Lock exact version during technical spike |
| Styling | Tailwind CSS | Responsive UI and design tokens | Avoid mixing game canvas styling logic into Tailwind |
| State management | Zustand | Shared application/game state | One authoritative domain state |
| Persistence | Browser LocalStorage | Save/load progress | Versioned schema and validation |
| Tests | Vitest + Testing Library; Phaser smoke test | Unit and UI tests | Add tools only when needed |
| Deployment | Vercel static hosting | Public web build | No server API required for MVP |

### 2.1 Phaser version policy

Phaser documentation maintains versioned references, including Phaser 3 and Phaser 4. For this competition MVP, choose one major version during the first integration spike, verify its React/TypeScript compatibility, pin the exact version, and do not perform a major upgrade mid-project. The team may select Phaser 3.90.x for a conservative Phaser 3 baseline or evaluate the current Phaser 4 line if the starter integration passes a short proof-of-concept. The final choice must be recorded in `package.json` and the lockfile.

The implementation should follow the installed version's official API documentation rather than mixing examples from different major versions.

## 3. System Context

```mermaid
flowchart TB
    U[Player / Browser]
    U --> APP[ECOQUEST Web App]
    APP --> UI[React Application UI]
    APP --> GAME[Phaser Game Runtime]
    UI --> LEARN[Learning & Assessment Features]
    UI --> REPORT[Mission / Learning Reports]
    GAME --> WORLD[World Exploration & Mini-games]
    UI <--> STORE[Shared Zustand Store]
    GAME <--> BRIDGE[Typed Game Event Bridge]
    BRIDGE <--> STORE
    STORE --> ENGINE[Pure Simulation Engine]
    LEARN --> CONTENT[Static Educational Content]
    STORE --> SAVE[LocalStorage Adapter]
    CONTENT --> SDG[SDG Mapping Data]
```

## 4. Responsibility Boundaries

### React owns

- route and page navigation;
- landing page, menu, onboarding;
- mission briefing and learning cards;
- quiz/pre-test/post-test UI;
- decision cards and explanation panels;
- Decision Journal;
- impact and learning reports;
- settings and accessibility UI;
- persistence lifecycle and save status.

### Phaser owns

- game canvas lifecycle;
- world rendering and camera;
- player movement;
- interactable objects and proximity checks;
- animated environmental objects;
- mini-game scenes;
- visual response to state updates.

### Simulation engine owns

- validation of action eligibility;
- budget calculations;
- city indicator updates;
- mission completion conditions;
- score calculations;
- reward and unlock rules.

### Content data owns

- mission descriptions;
- lesson text;
- references;
- quiz question banks;
- decision options and authored simulation deltas;
- SDG target mapping;
- localized UI/game copy where practical.

## 5. React and Phaser Integration

### 5.1 Lifecycle

Create one React `GameCanvas` component that:

1. creates a Phaser.Game instance when the component mounts;
2. attaches it to a dedicated DOM container;
3. registers typed event handlers or a controlled bridge;
4. destroys the Phaser instance and unregisters listeners on unmount.

Do not create a new Phaser game on every React render. The game instance should be stored in a ref and destroyed cleanly.

### 5.2 Communication pattern

Use a small typed event bridge for commands/events that cross the boundary. Example event names:

- `GAME_READY`
- `PLAYER_INTERACTED`
- `MISSION_OBJECTIVE_UPDATED`
- `REQUEST_OPEN_LEARNING_PANEL`
- `REQUEST_OPEN_DECISION_PANEL`
- `DECISION_APPLIED`
- `MISSION_COMPLETED`
- `PAUSE_GAME`
- `RESUME_GAME`

React should own application panels. Phaser emits an event such as `REQUEST_OPEN_LEARNING_PANEL`; React then renders the relevant learning panel. React sends a command back to Phaser only when the game world needs to pause, resume, focus an object, or refresh a visual representation.

### 5.3 State ownership rule

- Zustand holds authoritative shared domain state.
- Phaser may hold transient render state such as sprite position, animation frame, camera zoom, and pointer hover.
- Phaser must not maintain a second independent copy of budget, mission completion, or city indicators.
- All persistent decisions are applied through domain actions that call the simulation engine.

This prevents React and Phaser from disagreeing about the player's progress.

## 6. Application Modules

| Module | Key responsibility |
|---|---|
| `app` | App bootstrap, routes, layouts |
| `features/onboarding` | Intro and controls |
| `features/missions` | Mission select, briefings, objectives |
| `features/learning` | Learning cards and content rendering |
| `features/assessment` | Pre-test, post-test, quiz scoring |
| `features/decisions` | Decision cards and rationale |
| `features/journal` | Reflection capture |
| `features/reports` | Mission and learning reports |
| `features/achievements` | XP, badge, unlock UI |
| `game` | Phaser config, scenes, entities, input |
| `engine/simulation` | Pure state transition functions |
| `engine/scoring` | Mission score, city score, rewards |
| `data` | Mission, lesson, SDG, and question data |
| `stores` | Zustand stores and actions |
| `storage` | Save/load, schema validation, migration |
| `types` | Shared TypeScript types |

## 7. Proposed Project Structure

```text
ecoquest/
├── public/
│   ├── assets/
│   │   ├── characters/
│   │   ├── environments/
│   │   ├── buildings/
│   │   ├── objects/
│   │   ├── ui/
│   │   └── audio/
│   └── favicon/
├── src/
│   ├── app/
│   │   ├── routes/
│   │   └── layouts/
│   ├── components/
│   ├── features/
│   │   ├── onboarding/
│   │   ├── missions/
│   │   ├── learning/
│   │   ├── assessment/
│   │   ├── decisions/
│   │   ├── journal/
│   │   ├── reports/
│   │   └── achievements/
│   ├── game/
│   │   ├── config/
│   │   ├── scenes/
│   │   ├── entities/
│   │   ├── systems/
│   │   ├── bridge/
│   │   └── utils/
│   ├── engine/
│   │   ├── simulation/
│   │   ├── decisions/
│   │   ├── scoring/
│   │   └── progression/
│   ├── data/
│   │   ├── missions/
│   │   ├── lessons/
│   │   ├── questions/
│   │   └── sdgs/
│   ├── stores/
│   ├── storage/
│   ├── types/
│   └── utils/
├── tests/
│   ├── unit/
│   ├── integration/
│   └── e2e/
├── package.json
├── tsconfig.json
└── vite.config.ts
```

## 8. Core Data Model

The following TypeScript models are illustrative contracts. Adjust field names only with corresponding updates to tests and content files.

```ts
export type MissionId =
  | "save-our-river"
  | "zero-waste-neighborhood"
  | "power-the-future";

export interface CityIndicators {
  environment: number;          // 0..100, game value only
  communityWellbeing: number;   // 0..100, game value only
  economy: number;              // 0..100, game value only
  resourceEfficiency: number;  // 0..100, game value only
}

export interface CityState {
  budget: number;
  indicators: CityIndicators;
  appliedDecisionIds: string[];
}

export interface DecisionOption {
  id: string;
  title: string;
  cost: number;
  deltas: Partial<CityIndicators>;
  explanation: string;
  tradeoff: string;
  learningFeedback: string;
}

export interface MissionProgress {
  missionId: MissionId;
  status: "locked" | "available" | "in-progress" | "completed";
  objectiveIdsCompleted: string[];
  selectedDecisionId?: string;
  reflection?: string;
  score?: number;
}

export interface AssessmentResult {
  assessmentId: "pre-test" | "post-test";
  completedAt: string;
  correctAnswers: number;
  totalQuestions: number;
  score: number;
  answers: Record<string, string>;
}

export interface PlayerProgress {
  schemaVersion: number;
  createdAt: string;
  updatedAt: string;
  player: { xp: number; level: number; badges: string[] };
  city: CityState;
  missions: Record<MissionId, MissionProgress>;
  assessments: Partial<Record<"pre-test" | "post-test", AssessmentResult>>;
  journalEntries: Array<{
    missionId: MissionId;
    answer: string;
    createdAt: string;
  }>;
}
```

## 9. Simulation Engine

### 9.1 Pure function design

Prefer pure functions that accept current state and a decision, then return either a new state or a validation error.

```ts
export type ApplyDecisionResult =
  | { ok: true; nextState: CityState; explanation: string[] }
  | { ok: false; reason: "INSUFFICIENT_BUDGET" | "ALREADY_APPLIED" | "INVALID_DECISION" };

export function applyDecision(
  current: CityState,
  decision: DecisionOption
): ApplyDecisionResult {
  if (current.appliedDecisionIds.includes(decision.id)) {
    return { ok: false, reason: "ALREADY_APPLIED" };
  }

  if (current.budget < decision.cost) {
    return { ok: false, reason: "INSUFFICIENT_BUDGET" };
  }

  const clamp = (value: number) => Math.max(0, Math.min(100, value));
  const deltas = decision.deltas;

  return {
    ok: true,
    nextState: {
      budget: current.budget - decision.cost,
      indicators: {
        environment: clamp(current.indicators.environment + (deltas.environment ?? 0)),
        communityWellbeing: clamp(
          current.indicators.communityWellbeing + (deltas.communityWellbeing ?? 0)
        ),
        economy: clamp(current.indicators.economy + (deltas.economy ?? 0)),
        resourceEfficiency: clamp(
          current.indicators.resourceEfficiency + (deltas.resourceEfficiency ?? 0)
        ),
      },
      appliedDecisionIds: [...current.appliedDecisionIds, decision.id],
    },
    explanation: [decision.explanation, decision.tradeoff],
  };
}
```

This is a pattern example, not a complete implementation. Add input validation, immutable handling, and tests before use.

### 9.2 Rules

- All indicator values are clamped to 0–100.
- Budget cannot become negative.
- A decision cannot be applied twice unless the mission explicitly supports repeatable actions.
- Identical state and action must produce identical result.
- Deltas must be authored and explained; no hidden random changes.
- Every displayed change should have a reason in player-facing language.
- Values must be labelled as game simulation values.

### 9.3 City score

Proposed internal formula:

`CityScore = 0.35 × Environment + 0.25 × CommunityWellbeing + 0.20 × Economy + 0.20 × ResourceEfficiency`

This is a game score only. It does not represent an official SDG score, sustainability index, or real-world city rating.

## 10. State Management

Use Zustand for shared application/domain state. Suggested slices:

- `playerSlice`: XP, level, badges;
- `citySlice`: budget and indicators;
- `missionSlice`: mission statuses and objectives;
- `assessmentSlice`: pre/post-test results;
- `journalSlice`: reflection entries;
- `settingsSlice`: audio and accessibility preferences.

Avoid creating many stores for a small MVP. One store with well-defined slices/actions is sufficient.

**Action examples:**

- `startMission(missionId)`
- `completeObjective(missionId, objectiveId)`
- `applyMissionDecision(missionId, decisionId)`
- `saveReflection(missionId, text)`
- `completeMission(missionId)`
- `recordAssessment(result)`
- `resetProgress()`

Actions that change city state should call the simulation engine; UI components should not calculate deltas themselves.

## 11. Content Data Design

Keep learning and mission content out of UI components. Store it in typed data files.

Example mission content shape:

```ts
interface MissionDefinition {
  id: MissionId;
  title: string;
  districtId: string;
  sdgTargets: string[];
  problemStatement: string;
  learningObjectives: string[];
  lessonIds: string[];
  objectiveIds: string[];
  decisionOptions: DecisionOption[];
  reflectionPrompt: string;
  sources: Array<{ label: string; url: string }>;
}
```

Content review should be possible without editing rendering code. Use IDs stable across mission, learning module, and assessment records.

## 12. Persistence and Save Schema

### 12.1 Storage key

Use a namespaced key such as `ecoquest.save.v1`.

### 12.2 Save policy

- Save after meaningful state transitions: objective completion, decision application, mission completion, assessment completion, journal update.
- Debounce non-critical UI preference writes if needed.
- Store `schemaVersion` and timestamps.
- Validate parsed data at load; malformed data should not crash application.
- Provide a reset-progress option with confirmation.

### 12.3 Migration

When schema changes:

1. read current version;
2. validate existing payload;
3. run a migration function for supported prior versions;
4. if migration fails, preserve graceful fallback and notify user that a new game may be required;
5. never silently treat corrupt save data as valid.

LocalStorage is browser-specific and can be cleared by the user/browser. The product should explain that progress is stored on the current device/browser and is not cloud-synced.

## 13. Phaser Scene Design

Suggested scenes:

| Scene | Responsibility |
|---|---|
| `BootScene` | Minimal startup and dependency readiness |
| `PreloadScene` | Load core assets and show loading state |
| `WorldScene` | Render Nusantara Valley and character exploration |
| `MissionScene` | Handle mission-specific objects and objectives |
| `MiniGameScene` | Run a focused mini-game when appropriate |

Do not create a separate scene for every small UI panel. React should render the majority of educational and decision UI. Phaser scenes should focus on world/game rendering and interaction.

## 14. Error Handling

- If an asset fails to load, show a fallback/placeholder and log the error for development.
- If the Phaser instance fails to initialize, show a friendly recovery screen rather than a blank page.
- If LocalStorage is unavailable, allow a temporary session with a clear notice.
- If a decision is invalid, do not mutate state; show a player-readable explanation.
- Prevent duplicate event listeners and duplicate decision application.

## 15. Testing Strategy

### Unit tests

- applyDecision budget validation;
- indicator clamping;
- duplicate action prevention;
- city score calculation;
- mission unlock rules;
- assessment score calculation;
- save schema validation and migrations.

### Integration tests

- React decision panel dispatches the correct domain action;
- Phaser interaction requests the right React panel;
- applying a decision updates visible indicators;
- completing a mission unlocks the next mission;
- save and reload restore progress.

### Manual/E2E tests

- complete full journey from landing to Learning Report;
- play using mouse/keyboard;
- test touch controls on mobile;
- refresh at different progress points;
- test audio off and small screen;
- verify all outbound content references.

## 16. Deployment and Build

- Use Vite production build.
- Ensure asset paths work under deployment base path.
- Set Vercel output to the generated build directory according to project configuration.
- Verify SPA fallback/routing if client-side routes are used.
- Run production build locally before deployment.
- Test the deployed URL in an incognito/private window and on mobile.

## 17. Security and Privacy

- No authentication or server-side secrets required for MVP.
- Do not put private API keys in frontend environment variables.
- Avoid external APIs that expose participant information.
- Do not collect personal data in the Learning Report.
- Treat LocalStorage content as untrusted input; validate it before use.

## 18. Technical Risks and Decisions

| Risk / decision | Mitigation / action |
|---|---|
| React and Phaser lifecycle mismatch | One managed game instance; destroy on unmount |
| Dual state between React and Phaser | Zustand owns shared domain state; Phaser owns transient render state |
| Phaser major-version differences | Pin exact version; do not mix API examples |
| Large 2D assets | Compress, atlas where appropriate, lazy-load non-core assets |
| Over-engineering | No backend, no multiplayer, no generative AI in MVP |
| Save corruption | Version, validate, migrate, and fallback |

## 19. References

- Phaser documentation: https://www.phaser.io/oss/docs/
- Phaser scenes: https://docs.phaser.io/phaser/concepts/scenes
- Phaser React + TypeScript starter: https://github.com/phaserjs/template-react-ts
- React documentation: https://react.dev/learn
- React and TypeScript: https://react.dev/learn/typescript
- Vite guide: https://vite.dev/guide/
- TypeScript handbook: https://www.typescriptlang.org/docs/
- Zustand documentation: https://zustand.docs.pmnd.rs/

---

**Architecture principle:** React presents the learning experience, Phaser presents the playable world, and the simulation engine owns the rules. Keep these responsibilities separate.
