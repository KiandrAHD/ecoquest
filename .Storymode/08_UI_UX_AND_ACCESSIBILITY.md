# 08 — UI/UX and Accessibility Specification

## 1. Main mode selection

The player should clearly understand that Mission Mode and Story Mode are separate experiences.

Suggested menu entries:
- Continue
- Mission Mode
- Story Mode
- Settings
- Credits

Story Mode CTA:
- No save: `New Adventure`
- Existing save: `Continue Story`
- Completed save: `View Ending` / `New Adventure`, according to product design.

Do not hide or replace existing Mission Mode access.

## 2. Story Mode HUD

Recommended elements:
- Current main quest title.
- One concise next objective.
- Contextual interaction prompt.
- Journal button.
- Map/minimap button if map data supports it.
- Pause button.
- Mobile joystick and interaction control.

Keep HUD uncluttered. Avoid covering important gameplay space or placing controls under browser/system safe areas.

## 3. Dialogue panel

Include:
- Speaker name.
- Optional portrait.
- Readable dialogue text.
- Continue indicator.
- Choice buttons when relevant.
- Optional dialogue history.
- Clear visual indication when the player must choose.

Typewriter effect must be skippable by advancing once; repeated input must not accidentally skip multiple nodes or select a choice.

## 4. Quest tracker and journal

Journal sections:
- Quests.
- Characters.
- Discoveries.
- Collectibles.
- Story Records.

Quest detail should show:
- Quest title and type.
- Short context.
- Current objective.
- Progress count where relevant.
- Location hint.
- Completion state.

## 5. Pause menu

Provide:
- Resume.
- Journal.
- Settings.
- Return to Story Mode menu.
- Save status if relevant.

Returning to menu must safely stop or suspend the active scene and persist important state.

## 6. Responsive layout

Test at minimum:
- Desktop: 1920×1080 and 1366×768.
- Tablet portrait and landscape.
- Mobile: 360×800, 390×844, 412×915.

Requirements:
- No clipped dialogue or choices.
- No overlapping HUD controls.
- Touch targets large enough for reliable use.
- Safe-area padding on mobile.
- Text remains readable at supported sizes.
- Game viewport maintains intended aspect behavior without stretching sprites.
- UI scaling is independent of world camera zoom.

## 7. Accessibility

- Keyboard navigation for menus and dialogue choices.
- Visible focus state.
- Sufficient text/background contrast.
- Avoid relying on color alone to communicate quest state.
- Adjustable text speed or instant text option.
- Reduced-motion option for camera transitions and effects.
- Audio controls and captions/subtitles for meaningful spoken information.
- Clear error and save status messages.
- No time-limited choices unless essential and clearly communicated.

## 8. First-time player guidance

The first minutes must teach:
- How to move.
- How to approach an NPC.
- How to interact.
- How to read a quest.
- How to inspect a clue.
- How to return to the main objective.

Use progressive disclosure. Avoid displaying all control instructions at once. Tutorial prompts should not block movement or trap the player in a modal.
