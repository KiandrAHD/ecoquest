# EcoQuest — Story Mode Documentation Pack

**Status:** Product and engineering specification  
**Purpose:** Source of truth for AI agents and developers implementing Story Mode in EcoQuest.  
**Language:** Bahasa Indonesia, with technical terms in English where appropriate.

## Tujuan paket

Folder `Storymode/` berisi spesifikasi produk, desain gameplay, worldbuilding, arsitektur, data model, UI/UX, persistence, QA, dan roadmap untuk membangun **Story Mode** sebagai mode permainan baru yang berdiri sendiri.

Story Mode tidak boleh mengubah, mengganti, merusak, atau mengurangi fungsi Mission Mode yang sudah tersedia.

## Dokumen dalam paket

| File | Isi |
|---|---|
| `00_AGENT_RULES.md` | Aturan wajib untuk AI Agent sebelum dan selama bekerja |
| `01_PRODUCT_VISION.md` | Visi, tujuan, batasan, prinsip produk, dan definisi keberhasilan |
| `02_GAME_DESIGN_DOCUMENT.md` | GDD: genre, gameplay loop, progression, controls, difficulty |
| `03_WORLD_AND_NARRATIVE.md` | Dunia, region, karakter, konflik, struktur cerita, ending |
| `04_GAMEPLAY_SYSTEMS.md` | Movement, interaction, dialogue, choices, quests, collectibles, cutscenes |
| `05_TECHNICAL_ARCHITECTURE.md` | Integrasi ke repository, scene architecture, boundaries, event flow |
| `06_DATA_MODEL_AND_CONTENT.md` | TypeScript domain model dan format content-driven definitions |
| `07_SAVE_AND_MIGRATION.md` | Save isolation, migration, autosave, checkpoint, reset behavior |
| `08_UI_UX_AND_ACCESSIBILITY.md` | Screen flow, HUD, journal, responsive and accessibility requirements |
| `09_ASSET_AND_CONTENT_PIPELINE.md` | Asset structure, naming, map authoring, content validation |
| `10_QA_AND_ACCEPTANCE_CRITERIA.md` | Test plan, regression, acceptance criteria, release gates |
| `11_IMPLEMENTATION_ROADMAP.md` | Phases, dependencies, deliverables, commit strategy |
| `12_OPEN_CODE_EXECUTION_GUIDE.md` | Workflow and task execution guide for OpenCode or other coding agents |

## Product decisions already established

- Story Mode is a **separate mode**, not a new mission or district.
- Camera and gameplay: **Top-Down 2D**.
- Narrative: **Hybrid** — dialogue, cutscenes, environmental storytelling, and journal discoveries.
- World: **Independent world** from Mission Mode.
- Desired systems: dialogue, exploration, player choices, quests, cutscenes, collectibles, and multiple endings.
- Mission Mode and its existing six missions must remain functional and behaviorally unchanged.

## Decisions intentionally marked as provisional

The working world name **Verdantia**, region names, character names, chapter count, art direction, protagonist identity, and detailed plot are proposals. They must be reviewed and approved before being treated as final canon. Agents must not silently turn provisional ideas into irreversible architecture or expensive content production.

## How to use

1. Copy the complete `Storymode/` folder into the EcoQuest repository root.
2. Ask the coding agent to read `Storymode/00_AGENT_RULES.md` first, then all remaining documents.
3. Ask the agent to perform a read-only repository audit before proposing code changes.
4. Require an implementation plan with exact files, risks, tests, and rollback strategy.
5. Implement incrementally. Do not start all systems at once.
6. Run Mission Mode regression tests after every integration milestone.

## Non-negotiable rule

**Mission Mode is protected.** Any change that can affect existing Mission Mode scenes, mission progression, mission save data, controls, objectives, rewards, or campaign behavior must be justified, isolated, tested, and explicitly reported. If a Story Mode feature can be implemented without changing Mission Mode, it must be.
