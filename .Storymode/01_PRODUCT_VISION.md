# 01 — Product Vision and Scope

## 1. Product definition

Story Mode is a standalone Top-Down 2D educational adventure experience inside EcoQuest. It allows players to explore an independent world, meet characters, investigate environmental problems, make choices, complete quests, discover collectibles, and experience consequences across a narrative campaign.

Story Mode complements Mission Mode; it does not replace it.

## 2. Product goals

1. Deliver a coherent adventure with a clear beginning, middle, and conclusion.
2. Teach environmental concepts through situations, exploration, and player decisions.
3. Make the world feel alive through NPCs, environmental changes, discoveries, and side quests.
4. Provide meaningful but manageable branching choices.
5. Support keyboard, mouse, and touch devices.
6. Persist Story Mode progression independently.
7. Preserve Mission Mode without regressions.

## 3. Design pillars

### Exploration
Players discover locations, characters, clues, hidden paths, and optional content.

### Narrative
The story is delivered through dialogue, cutscenes, environmental storytelling, and journal entries.

### Choice and consequence
Choices influence later dialogue, quest availability, relationships, region conditions, and the ending.

### Discovery
Collectibles and environmental observations reward curiosity and reinforce learning.

### Education
Environmental concepts are embedded in the world and gameplay rather than presented only as lectures.

### Accessibility
Players should understand where to go, how to interact, and what to do next without requiring prior game experience.

## 4. Mode separation

| Concern | Mission Mode | Story Mode |
|---|---|---|
| Purpose | Structured environmental missions | Narrative adventure and exploration |
| World | Existing mission world | Independent story world |
| Camera | Preserve existing camera | Top-Down 2D |
| Progression | Existing mission progression | Story episodes, regions, quests |
| IDs | Existing mission IDs | Story-specific IDs |
| Narrative state | Preserve existing semantics | Separate `storyMode` state |
| Objectives | Existing mission objectives | Story quest objectives |
| Save | Preserve existing fields | Add isolated Story Mode data |

## 5. Out of scope for initial release

Unless separately approved, the first release does not require:
- Online multiplayer or co-op.
- Competitive leaderboards.
- User-generated maps.
- Real-money purchases.
- Cloud account synchronization.
- Procedural story generation.
- Voice acting for every line.
- Fully open-world streaming across a huge map.

## 6. Target experience

The player should be able to:
- Start a new Story Mode save without affecting Mission Mode.
- Learn movement and interaction in a safe tutorial area.
- Understand the current main quest and its next actionable objective.
- Talk to NPCs and inspect important objects.
- Make choices and see understandable consequences.
- Complete optional quests and collect discoveries.
- Save, leave, and resume without losing progress.
- Reach an ending determined by accumulated story state.

## 7. Definition of success

Story Mode is ready for an initial release when:
- The opening chapter can be completed from beginning to end.
- The player never becomes permanently stuck due to missing guidance or broken triggers.
- Main progression is deterministic and save-safe.
- Optional content is truly optional.
- Choices have observable consequences.
- The ending evaluator is deterministic and tested.
- All supported input modes work.
- Mission Mode regression suite passes.
- Existing save data survives the migration.
