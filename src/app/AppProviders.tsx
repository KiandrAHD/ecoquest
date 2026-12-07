import { useEffect, type ReactNode } from "react";
import {
  bodyFontStack,
  displayFontStack,
} from "@/data/settings";
import { gameBridge } from "@/game/bridge/eventBridge";
import { GAME_EVENTS } from "@/game/bridge/events";
import { audioManager, type MusicCategory } from "@/services/audio/AudioManager";
import {
  applySettingsToDocument,
  effectiveFontScale,
} from "@/services/settings/applySettings";
import { useAppStore } from "@/stores/appStore";
import { useGameStore } from "@/stores/gameStore";
import { useSettings } from "@/stores/settingsStore";
import type { ScreenId } from "@/types";

/** Screen → background music category. Music is requested, not forced. */
const MUSIC_BY_SCREEN: Record<ScreenId, MusicCategory> = {
  landing: "menu",
  menu: "menu",
  "how-to-play": "menu",
  "world-map": "map",
  "district-detail": "map",
  "district-mission": "map",
  "mission-select": "map",
  "pre-test": "menu",
  "post-test": "menu",
  "learning-report": "menu",
  "game-prototype": "game",
  "story-mode": "game",
  "save-slots": "menu",
  "campaign-save-slots": "menu",
  "story-save-slots": "menu",
};

/**
 * Applies preferences to the document, syncs the audio engine and mirrors
 * gameplay preferences to Phaser.
 *
 * This component renders its children unchanged. All the work happens in
 * effects so a preference change never recreates the Phaser instance or remounts
 * the active screen.
 */
export function AppProviders({ children }: { children: ReactNode }) {
  const settings = useSettings();
  const screen = useAppStore((state) => state.screen);
  const hydrateProgress = useAppStore((state) => state.hydrateProgress);
  const hydrateGame = useGameStore((state) => state.hydrate);

  // Typography, contrast, motion and control sizing: pure DOM application.
  useEffect(() => {
    applySettingsToDocument(settings, document);
  }, [settings]);

  // Persisted exploration progress (journal) is restored once per app mount.
  useEffect(() => {
    hydrateProgress();
    hydrateGame();
  }, [hydrateGame, hydrateProgress]);

  // Audio preferences feed the single engine; it applies them to live gain nodes.
  useEffect(() => {
    audioManager.setPreferences({
      musicEnabled: settings.musicEnabled,
      sfxEnabled: settings.sfxEnabled,
      musicVolume: settings.musicVolume,
      sfxVolume: settings.sfxVolume,
    });
  }, [settings.musicEnabled, settings.sfxEnabled, settings.musicVolume, settings.sfxVolume]);

  // Request the right ambience per screen. Duplicate requests are ignored by the
  // manager, so re-renders and round-trips never stack tracks.
  useEffect(() => {
    audioManager.playMusic(MUSIC_BY_SCREEN[screen]);
  }, [screen]);

  // Browsers require a gesture before audio starts. Unlock once per session.
  useEffect(() => {
    const unlock = (): void => audioManager.unlock();
    window.addEventListener("pointerdown", unlock, { once: true });
    window.addEventListener("keydown", unlock, { once: true });
    return () => {
      window.removeEventListener("pointerdown", unlock);
      window.removeEventListener("keydown", unlock);
    };
  }, []);

  // One delegated listener gives every real UI control a consistent click cue
  // without attaching audio calls inside render paths.
  useEffect(() => {
    const handleClick = (event: MouseEvent): void => {
      const target = event.target;
      if (!(target instanceof Element)) return;
      if (!target.closest('button, [role="button"], a, label, input[type="radio"]')) return;
      audioManager.playSfx("click");
    };
    document.addEventListener("click", handleClick);
    return () => document.removeEventListener("click", handleClick);
  }, []);

  // Diegetic feedback: discoveries and NPC dialogue get their own cue, while
  // success/error hooks stay available for later mission flows.
  useEffect(() => {
    const offInteracted = gameBridge.on(GAME_EVENTS.PLAYER_INTERACTED, () => {
      audioManager.playSfx("discover");
    });
    const offDialogue = gameBridge.on(GAME_EVENTS.REQUEST_OPEN_DIALOGUE, () => {
      audioManager.playSfx("npc");
    });
    const offReady = gameBridge.on(GAME_EVENTS.GAME_READY, () => {
      audioManager.playSfx("select");
    });
    const offError = gameBridge.on(GAME_EVENTS.GAME_ERROR, () => {
      audioManager.playSfx("error");
    });
    return () => {
      offInteracted();
      offDialogue();
      offReady();
      offError();
    };
  }, []);

  // Mirror gameplay/tipography preferences into the Phaser scenes. Re-sent when
  // a scene reports ready because it may mount after the first push.
  const { showInteractionPrompts, cameraFollow, reducedMotion, bodyFont, displayFont, fontScale, interfaceScale, tapToMove } =
    settings;
  useEffect(() => {
    const push = (): void => {
      gameBridge.emit(GAME_EVENTS.SET_WORLD_PREFS, {
        interactionPrompts: showInteractionPrompts,
        cameraFollow,
        reducedMotion,
        bodyFont: bodyFontStack(bodyFont),
        displayFont: displayFontStack(displayFont),
        fontScale: effectiveFontScale({ fontScale, interfaceScale }),
        tapToMove,
      });
    };
    push();
    const offReady = gameBridge.on(GAME_EVENTS.GAME_READY, push);
    const offMapReady = gameBridge.on(GAME_EVENTS.MAP_READY, push);
    return () => {
      offReady();
      offMapReady();
    };
  }, [showInteractionPrompts, cameraFollow, reducedMotion, bodyFont, displayFont, fontScale, interfaceScale, tapToMove]);

  return <>{children}</>;
}