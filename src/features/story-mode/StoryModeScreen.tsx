import { useEffect, useRef, useState } from "react";
import { GameCanvas } from "@/game/components/GameCanvas";
import { VirtualController } from "@/features/game-ui/VirtualController";
import { gameBridge } from "@/game/bridge/eventBridge";
import { GAME_EVENTS, type StoryInteractTargetPayload } from "@/game/bridge/events";
import { useAppStore } from "@/stores/appStore";
import { useGameStore } from "@/stores/gameStore";
import { getStoryRegion } from "@/data/story-mode/regionDefinitions";
import { getStoryRegionMap } from "@/data/story-mode/regionMaps";
import { STORY_QUESTS } from "@/data/story-mode/questDefinitions";
import { getCurrentObjective } from "@/engine/story-mode/questEngine";
import {
  applyStoryEvent,
  collectStoryItem,
  discoverStoryLocation,
  enterStoryRegion,
  recordDialogueEvent,
  saveStoryCheckpoint,
} from "./storyModeActions";

const DEFAULT_REGION = "greenhaven-village";
const DEFAULT_EPISODE = "ep-prologue";

/**
 * Story Mode screen: hosts the isolated top-down Phaser runtime and translates
 * its bridge events into validated Story Mode domain actions. React owns this
 * shell (HUD, tracker, mobile controls); Phaser owns movement and proximity.
 */
export function StoryModeScreen() {
  const navigate = useAppStore((state) => state.navigate);
  const storyMode = useGameStore((state) => state.storyMode);
  const [target, setTarget] = useState<StoryInteractTargetPayload>({ id: null, label: "", prompt: "", kind: null });
  const [paused, setPaused] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const toastTimer = useRef<number | undefined>(undefined);
  const initialised = useRef(false);

  const regionId = storyMode.checkpoint?.regionId ?? storyMode.activeRegionId ?? DEFAULT_REGION;
  const episodeId = storyMode.checkpoint?.episodeId ?? storyMode.activeEpisodeId ?? DEFAULT_EPISODE;
  const region = getStoryRegion(regionId);

  const activeMainQuest = STORY_QUESTS.find(
    (quest) => quest.type === "main" && storyMode.questProgress[quest.id]?.status === "active",
  );
  const objective = activeMainQuest
    ? getCurrentObjective(activeMainQuest, storyMode.questProgress[activeMainQuest.id])
    : null;

  const showToast = (message: string) => {
    setToast(message);
    window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(null), 3200);
  };

  // Fresh adventure: enter the prologue region and offer the opening quest.
  // Later dialogue/cutscene systems take over these transitions idempotently.
  useEffect(() => {
    if (initialised.current) return;
    initialised.current = true;
    const state = useGameStore.getState().storyMode;
    if (state.status === "not-started") {
      enterStoryRegion(DEFAULT_REGION, DEFAULT_EPISODE);
      applyStoryEvent({
        effects: [
          { type: "set-flag", flag: "ep-prologue-started" },
          { type: "start-quest", questId: "mq-arrival" },
        ],
      });
    }
  }, []);

  useEffect(() => {
    const offs = [
      gameBridge.on(GAME_EVENTS.STORY_REGION_CHANGED, (payload) => {
        enterStoryRegion(payload.regionId, payload.episodeId);
      }),
      gameBridge.on(GAME_EVENTS.STORY_INTERACT_TARGET_CHANGED, (payload) => setTarget(payload)),
      gameBridge.on(GAME_EVENTS.STORY_INTERACTION_REQUESTED, (payload) => {
        if (payload.collectibleId) {
          if (collectStoryItem(payload.collectibleId)) showToast("Koleksi baru tersimpan di jurnal.");
        } else if (payload.dialogueId) {
          recordDialogueEvent(payload.dialogueId, payload.characterId, payload.objectId);
        }
      }),
      gameBridge.on(GAME_EVENTS.STORY_LOCATION_DISCOVERED, (payload) => {
        discoverStoryLocation(payload.locationId, payload.label);
        showToast(`Lokasi ditemukan: ${payload.label}`);
      }),
      gameBridge.on(GAME_EVENTS.STORY_EXIT_ENTERED, (payload) => {
        const map = getStoryRegionMap(payload.toRegionId);
        enterStoryRegion(payload.toRegionId, payload.toEpisodeId);
        if (map) {
          saveStoryCheckpoint(payload.toRegionId, payload.toEpisodeId, {
            x: map.spawn.tileX * map.tileSize + map.tileSize / 2,
            y: map.spawn.tileY * map.tileSize + map.tileSize / 2,
            facing: map.spawn.facing,
          });
        }
        gameBridge.emit(GAME_EVENTS.STORY_SET_REGION, {
          regionId: payload.toRegionId,
          episodeId: payload.toEpisodeId,
        });
        setPaused(false);
      }),
      gameBridge.on(GAME_EVENTS.STORY_CHECKPOINT_SAVED, (payload) => {
        saveStoryCheckpoint(payload.regionId, payload.episodeId, {
          x: payload.x,
          y: payload.y,
          facing: payload.facing,
        });
      }),
      gameBridge.on(GAME_EVENTS.STORY_PAUSE_GAME, () => setPaused(true)),
      gameBridge.on(GAME_EVENTS.STORY_RESUME_GAME, () => setPaused(false)),
    ];
    return () => offs.forEach((off) => off());
  }, []);

  const togglePause = () => {
    if (paused) {
      gameBridge.emit(GAME_EVENTS.STORY_RESUME_GAME, {});
    } else {
      gameBridge.emit(GAME_EVENTS.STORY_PAUSE_GAME, {});
    }
  };

  return (
    <main className="relative flex h-[100dvh] flex-col overflow-hidden bg-cream">
      <header className="z-20 flex items-center gap-3 border-b border-border bg-paper px-4 py-2">
        <button
          type="button"
          onClick={() => navigate("menu")}
          className="rounded-full border border-border px-3 py-1.5 font-body text-sm font-bold text-ink"
        >
          ← Menu
        </button>
        <div className="min-w-0 flex-1">
          <p className="truncate font-display text-base font-bold text-ink">{region?.name ?? regionId}</p>
          <p className="truncate font-body text-xs text-muted">
            {activeMainQuest ? `${activeMainQuest.title} — ${objective?.description ?? "Selesai"}` : "Jelajahi Verdantia"}
          </p>
        </div>
        <span className="hidden rounded-full bg-leaf-soft px-3 py-1 font-body text-xs font-bold text-leaf sm:block">
          Koleksi: {storyMode.collectedItemIds.length}
        </span>
        <button
          type="button"
          onClick={togglePause}
          aria-label={paused ? "Lanjutkan" : "Jeda"}
          className="rounded-full border border-border px-3 py-1.5 font-body text-sm font-bold text-ink"
        >
          {paused ? "▶ Lanjut" : "⏸ Jeda"}
        </button>
      </header>

      <section className="relative flex-1">
        <GameCanvas kind="story" storyRegionId={regionId} storyEpisodeId={episodeId} className="absolute inset-0" />

        {toast ? (
          <p role="status" className="pointer-events-none absolute left-1/2 top-3 z-20 -translate-x-1/2 rounded-full bg-ink px-4 py-2 font-body text-sm font-bold text-paper shadow-card">
            {toast}
          </p>
        ) : null}

        {paused ? (
          <div className="absolute inset-0 z-30 flex items-center justify-center bg-ink/55 px-4">
            <div className="w-full max-w-sm rounded-card border border-border bg-paper p-6 text-center shadow-card">
              <h2 className="font-display text-2xl font-bold text-ink">Jeda</h2>
              <p className="mt-2 font-body text-sm text-muted">WASD/panah untuk bergerak · E untuk berinteraksi · Esc untuk jeda.</p>
              <div className="mt-5 grid gap-2">
                <button
                  type="button"
                  onClick={togglePause}
                  className="rounded-full bg-leaf px-5 py-2.5 font-body font-bold text-white"
                >
                  Lanjutkan
                </button>
                <button
                  type="button"
                  onClick={() => navigate("menu")}
                  className="rounded-full border border-border px-5 py-2.5 font-body font-bold text-ink"
                >
                  Kembali ke Menu
                </button>
              </div>
            </div>
          </div>
        ) : null}

        <div className="pointer-events-none absolute inset-x-0 bottom-0 z-10 flex items-end justify-between gap-3 p-3 sm:p-4">
          <div className="pointer-events-auto">
            <VirtualController disabled={paused} />
          </div>
          <button
            type="button"
            disabled={!target.id || paused}
            onClick={() => gameBridge.emit(GAME_EVENTS.STORY_REQUEST_INTERACT, {})}
            className="pointer-events-auto min-h-14 min-w-14 rounded-full bg-leaf px-5 font-body text-sm font-bold text-white shadow-card disabled:opacity-40"
          >
            {target.prompt || "Interaksi"}
          </button>
        </div>
      </section>
    </main>
  );
}
