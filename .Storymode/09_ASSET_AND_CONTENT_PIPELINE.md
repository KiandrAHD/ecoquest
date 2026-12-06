# 09 — Asset and Content Pipeline

## 1. Art direction status

The art direction is not finalized. Top-down 2D does not automatically mean pixel art. Before producing a large asset set, compare the proposed style with the existing EcoQuest identity and approve:
- Pixel art or non-pixel stylized 2D.
- Character proportions.
- Tile scale.
- Outline/shading language.
- Color palette.
- Animation frame conventions.
- UI visual language.

Do not mix pixel-perfect sprites with smooth vector assets unless the art direction intentionally supports it.

## 2. Suggested asset structure

Adapt to the repository's existing public asset conventions:

```text
public/assets/story-mode/
  characters/
    player/
    npcs/
  environments/
    greenhaven/
    whispering-woods/
    silverstream/
    emberfield/
    sunpeak/
    sanctuary/
  tilesets/
  objects/
  portraits/
  collectibles/
  effects/
  audio/
  ui/
```

## 3. Naming conventions

Use lowercase kebab-case and stable semantic names:
- `player-idle-down`
- `npc-guide-walk-left`
- `greenhaven-ground-tiles`
- `silverstream-water-loop`
- `collectible-river-report`

Avoid filenames based only on temporary export names such as `final2-new.png`.

## 4. Tilemaps

Prefer a format already supported by the repository. If there is no established format, evaluate Tiled JSON or a documented internal format.

Each map should define:
- Tile dimensions.
- Map dimensions.
- Visual layers.
- Collision layer.
- Object/interactable layer.
- Spawn points.
- Transition points.
- Trigger zones.
- Region ID and map version.

Do not put collision logic solely into visual artwork. Collision must be explicit and testable.

## 5. Sprite and animation requirements

Define:
- Frame dimensions.
- Animation names.
- Frame rate.
- Direction naming.
- Foot-point anchor.
- Collision body size.
- Idle and movement states.
- Interaction/gesture states where needed.

Depth sorting should use a consistent foot-point anchor, not arbitrary sprite origin.

## 6. Audio

Separate:
- Region ambience.
- Music.
- UI sounds.
- Interaction feedback.
- Cutscene audio.

Audio must respect global settings and Story Mode settings. Prevent duplicate loops when changing scenes. Provide graceful fallback if an audio asset fails to load.

## 7. Content authoring

Keep narrative and gameplay definitions in data files where practical. Every content entry must have:
- Stable ID.
- Display title.
- Description or text.
- Valid references.
- Conditions/effects where applicable.
- Localization-ready structure where reasonable.

## 8. Asset validation

Create automated or documented checks for:
- Missing asset files.
- Duplicate content IDs.
- Invalid animation keys.
- Invalid map object references.
- Missing collision layers.
- Incorrect image dimensions where strict dimensions are required.
- Unused assets, where safely detectable.

Do not commit placeholder assets as if they were final production assets. Clearly label placeholders.
