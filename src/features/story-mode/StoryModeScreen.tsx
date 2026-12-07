import { useEffect, useMemo, useRef, useState } from "react";
import { StoryDialogueOverlay } from "./StoryDialogueOverlay";
import { StoryJournalDialog } from "./StoryJournalDialog";
import { StoryEndingOverlay } from "./StoryEndingOverlay";
import { StoryHud } from "./StoryHud";
import { GameCanvas } from "@/game/components/GameCanvas";
import { VirtualController } from "@/features/game-ui/VirtualController";
import { gameBridge } from "@/game/bridge/eventBridge";
import { GAME_EVENTS, type StoryInteractTargetPayload, type StoryPlayerMovedPayload } from "@/game/bridge/events";
import { useAppStore } from "@/stores/appStore";
import { useGameStore } from "@/stores/gameStore";
import { getStoryRegion } from "@/data/story-mode/regionDefinitions";
import { getStoryRegionMap } from "@/data/story-mode/regionMaps";
import { STORY_QUESTS, STORY_QUEST_TYPE_LABEL } from "@/data/story-mode/questDefinitions";
import {
  buildObjectiveHint,
  dominantDirectionLabel,
  navigationStatusLine,
  planStoryRoute,
  resolveExitTarget,
  resolveObjectiveTarget,
  routeToWorld,
  selectStoryObjective,
} from "./storyNavigation";
import { forwardExitForRegion, getStoryRegionProgression } from "@/data/story-mode/regionProgression";
import {
  applyStoryEvent,
  collectStoryItem,
  discoverStoryLocation,
  enterStoryRegion,
  recordDialogueEvent,
  reachStoryTarget,
  saveStoryCheckpoint,
  evaluateAndRecordEnding,
  resetStoryAdventure,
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
  const [dialogueId, setDialogueId] = useState<string | null>(null);
  const [journalOpen, setJournalOpen] = useState(false);
  const [player, setPlayer] = useState<StoryPlayerMovedPayload | null>(null);
  const [stamina, setStamina] = useState({ stamina: 100, sprinting: false, exhausted: false });
  const endingId = storyMode.endingId;
  const toastTimer = useRef<number | undefined>(undefined);
  const initialised = useRef(false);
  // Monotonic navigation request id: every push to the world (including
  // clears) advances it, so the scene can ignore stale/duplicate payloads
  // and a completed objective's target can never be redrawn by an old event.
  const navRevision = useRef(0);

  const regionId = storyMode.checkpoint?.regionId ?? storyMode.activeRegionId ?? DEFAULT_REGION;
  const episodeId = storyMode.checkpoint?.episodeId ?? storyMode.activeEpisodeId ?? DEFAULT_EPISODE;
  // Captured once for Phaser boot only. Region changes never push a new prop,
  // so GameCanvas cannot tear down and recreate its Phaser runtime.
  const [bootRegion] = useState(() => ({ regionId, episodeId }));
  const region = getStoryRegion(regionId);
  const map = getStoryRegionMap(regionId);
  const regionName = region?.name ?? regionId;

  // Live objective → world target → A* route. Recomputed only when the
  // authoritative objective, region, or player tile changes, never per frame.
  const objective = useMemo(() => selectStoryObjective(storyMode), [storyMode]);
  const worldTarget = useMemo(
    () =>
      objective && map
        ? resolveObjectiveTarget(
            { id: objective.objectiveId, type: objective.targetType, targetId: objective.targetId, description: objective.description },
            { map, state: storyMode },
          )
        : null,
    [objective, map, storyMode],
  );
  const playerPos = useMemo<{ x: number; y: number }>(() => {
    if (player) return { x: player.x, y: player.y };
    if (map) return { x: map.spawn.tileX * map.tileSize + map.tileSize / 2, y: map.spawn.tileY * map.tileSize + map.tileSize / 2 };
    return { x: 0, y: 0 };
  }, [player, map]);
  const route = useMemo(() => {
    if (!map || !objective) return null;
    return planStoryRoute({
      map,
      player: playerPos,
      objective: { id: objective.objectiveId, type: objective.targetType, targetId: objective.targetId, description: objective.description },
      target: worldTarget,
    });
  }, [map, objective, playerPos, worldTarget]);
  const progression = getStoryRegionProgression(regionId);
  const completedRegion = Boolean(map && forwardExitForRegion(regionId, map) && STORY_QUESTS.some(
    (quest) => quest.regionId === regionId && quest.type === "main" && storyMode.questProgress[quest.id]?.status === "completed",
  ));
  const forwardExit = map ? forwardExitForRegion(regionId, map) : undefined;
  const exitTarget = forwardExit && completedRegion ? resolveExitTarget(forwardExit) : null;
  const exitRoute = useMemo(
    () =>
      map && exitTarget
        ? planStoryRoute({
            map,
            player: playerPos,
            objective: { id: `transition-${exitTarget.id}`, type: "reach", targetId: exitTarget.id, description: exitTarget.label },
            target: exitTarget,
          })
        : null,
    [exitTarget, map, playerPos],
  );
  const direction = forwardExit ? dominantDirectionLabel(forwardExit.x - playerPos.x, forwardExit.y - playerPos.y) : "";
  const transitionInstruction = progression?.nextRegionName
    ? `Tujuan berikutnya: ${progression.nextRegionName} — gerbangnya ${direction} dari posisimu. Tekan E saat dekat untuk berpindah kawasan.`
    : "Selesaikan misi utama kawasan ini.";
  const instruction = objective?.description ?? (completedRegion ? transitionInstruction : "Jelajahi area ini.");
  const activeTarget = objective ? worldTarget : exitTarget;
  const hint = objective
    ? buildObjectiveHint(
        { id: objective.objectiveId, type: objective.targetType, targetId: objective.targetId, description: objective.description },
        worldTarget,
        route,
      )
    : completedRegion
      ? `Tujuan berikutnya sudah terbuka: ${progression?.nextRegionName ?? "kawasan berikutnya"}. Jalan keluar berada ${direction} dari posisimu. Ikuti penanda tujuan atau tekan E pada gerbang untuk berpindah.`
      : `Jelajahi ${regionName} untuk menemukan petunjuk misi berikutnya.`;
  const statusLine = completedRegion && exitTarget
    ? `${exitTarget.label} — ${navigationStatusLine(exitRoute, exitTarget, playerPos)}`
    : navigationStatusLine(route, worldTarget, playerPos);

  const showToast = (message: string) => {
    setToast(message);
    window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(null), 3200);
  };

  // Ending commitment: `evaluateAndRecordEnding` commits to the store and
  // returns the ending id, so the overlay reads `storyMode.endingId` with no
  // duplicated React state. Idempotent: an already-recorded ending is a no-op.
  useEffect(() => {
    if (storyMode.endingId) return;
    if (!storyMode.flags.includes("campaign-ready-to-end")) return;
    evaluateAndRecordEnding();
  }, [storyMode.flags, storyMode.endingId]);

  useEffect(() => {
    const offs = [
      // Fresh adventure bootstrap runs on world readiness, an event callback,
      // so the opening region, first quest, and intro dialogue are committed
      // exactly once without a state-in-effect cascade.
      gameBridge.on(GAME_EVENTS.STORY_SCENE_READY, () => {
        if (initialised.current) return;
        initialised.current = true;
        const state = useGameStore.getState().storyMode;
        if (state.status !== "not-started") return;
        enterStoryRegion(DEFAULT_REGION, DEFAULT_EPISODE);
        applyStoryEvent({
          effects: [
            { type: "set-flag", flag: "ep-prologue-started" },
            { type: "start-quest", questId: "mq-arrival" },
          ],
        });
        setDialogueId("dlg-intro");
        gameBridge.emit(GAME_EVENTS.STORY_DIALOGUE_OPEN, {});
      }),
      gameBridge.on(GAME_EVENTS.STORY_REGION_CHANGED, (payload) => {
        enterStoryRegion(payload.regionId, payload.episodeId);
        const progression = getStoryRegionProgression(payload.regionId);
        showToast(
          `Tiba di ${getStoryRegion(payload.regionId)?.name ?? payload.regionId}. ${progression?.arrivalText ?? "Periksa tujuan yang ditandai."}`,
        );
      }),
      gameBridge.on(GAME_EVENTS.STORY_INTERACT_TARGET_CHANGED, (payload) => setTarget(payload)),
      gameBridge.on(GAME_EVENTS.STORY_INTERACTION_REQUESTED, (payload) => {
        if (payload.collectibleId) {
          if (collectStoryItem(payload.collectibleId)) showToast("Koleksi baru tersimpan di jurnal.");
        } else if (payload.dialogueId) {
          recordDialogueEvent(payload.dialogueId, payload.characterId, payload.objectId);
          setDialogueId(payload.dialogueId);
          gameBridge.emit(GAME_EVENTS.STORY_DIALOGUE_OPEN, {});
        }
      }),
      gameBridge.on(GAME_EVENTS.STORY_LOCATION_DISCOVERED, (payload) => {
        discoverStoryLocation(payload.locationId, payload.label);
        reachStoryTarget(payload.locationId);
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
      gameBridge.on(GAME_EVENTS.STORY_PLAYER_MOVED, (payload) => setPlayer(payload)),
      gameBridge.on(GAME_EVENTS.STORY_STAMINA_CHANGED, (payload) => setStamina(payload)),
    ];
    return () => offs.forEach((off) => off());
  }, []);

  // Push the current route to the Phaser world so it draws the marker + path.
  // React stays the owner of navigation intent; Phaser only renders it.
  useEffect(() => {
    if (!map) return;
    navRevision.current += 1;
    const revision = navRevision.current;
    const navigationTarget = activeTarget;
    const navigationRoute = objective ? route : exitRoute;
    if (!navigationTarget || !navigationRoute) {
      // No active objective (or no resolvable target): clear the world
      // marker and route. The scene keeps the last accepted revision, so a
      // stale duplicate of the previous target cannot resurrect it.
      gameBridge.emit(GAME_EVENTS.STORY_SET_NAV_TARGET, { clear: true, revision });
      return;
    }
    gameBridge.emit(GAME_EVENTS.STORY_SET_NAV_TARGET, {
      targetId: navigationTarget.id,
      label: navigationTarget.label,
      x: navigationTarget.x,
      y: navigationTarget.y,
      state: navigationRoute.state,
      route: routeToWorld(map, navigationRoute.waypoints, playerPos),
      objectiveId: objective?.objectiveId ?? `transition-${navigationTarget.id}`,
      regionId: map.regionId,
      revision,
    });
  }, [activeTarget, exitRoute, map, objective, playerPos, route, worldTarget]);

  const togglePause = () => {
    if (dialogueId || journalOpen || endingId) return;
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
          <p className="truncate font-display text-base font-bold text-ink">{regionName}</p>
          <p className="truncate font-body text-xs text-muted">
            {objective ? `${objective.questTitle} — ${objective.description}` : "Jelajahi Verdantia"}
          </p>
        </div>
        <span className="hidden rounded-full bg-leaf-soft px-3 py-1 font-body text-xs font-bold text-leaf sm:block">
          Koleksi: {storyMode.collectedItemIds.length}
        </span>
        <button
          type="button"
          onClick={() => setJournalOpen(true)}
          aria-label="Buka jurnal"
          className="min-h-11 rounded-full border border-border px-3 py-1.5 font-body text-sm font-bold text-ink"
        >
          Jurnal
        </button>
        <button
          type="button"
          onClick={togglePause}
          aria-label={paused ? "Lanjutkan" : "Jeda"}
          className="min-h-11 rounded-full border border-border px-3 py-1.5 font-body text-sm font-bold text-ink"
        >
          {paused ? "Lanjut" : "Jeda"}
        </button>
      </header>

      <section className="relative flex-1">
        <GameCanvas kind="story" storyRegionId={bootRegion.regionId} storyEpisodeId={bootRegion.episodeId} className="absolute inset-0" />

        <div className="pointer-events-none absolute right-3 top-3 z-20 w-36 rounded-full bg-ink/70 p-1 shadow-card" aria-label={`Stamina ${Math.round(stamina.stamina)} persen`}>
          <div className="h-2 overflow-hidden rounded-full bg-white/30"><div className={`h-full rounded-full ${stamina.exhausted ? "bg-red-300" : "bg-yellow-300"}`} style={{ width: `${stamina.stamina}%` }} /></div>
        </div>

        {map ? (
          <StoryHud
            map={map}
            regionName={regionName}
            objective={objective}
            questTypeLabel={objective ? STORY_QUEST_TYPE_LABEL[objective.questType] : undefined}
            instruction={instruction}
            hint={hint}
            statusLine={statusLine}
            target={activeTarget}
            player={player}
            onJournal={() => setJournalOpen(true)}
            onPause={togglePause}
            paused={paused}
          />
        ) : null}

        {toast ? (
          <p role="status" className="pointer-events-none absolute left-1/2 top-3 z-20 -translate-x-1/2 rounded-full bg-ink px-4 py-2 font-body text-sm font-bold text-paper shadow-card">
            {toast}
          </p>
        ) : null}

        {dialogueId ? (
          <StoryDialogueOverlay
            key={dialogueId}
            dialogueId={dialogueId}
            onClose={() => {
              setDialogueId(null);
              gameBridge.emit(GAME_EVENTS.STORY_DIALOGUE_CLOSE, {});
            }}
          />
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
                  className="min-h-11 rounded-full bg-leaf px-5 py-2.5 font-body font-bold text-white"
                >
                  Lanjutkan
                </button>
                <button
                  type="button"
                  onClick={() => setJournalOpen(true)}
                  className="min-h-11 rounded-full border border-border px-5 py-2.5 font-body font-bold text-ink"
                >
                  Jurnal Petualangan
                </button>
                <button
                  type="button"
                  onClick={() => navigate("menu")}
                  className="min-h-11 rounded-full border border-border px-5 py-2.5 font-body font-bold text-ink"
                >
                  Kembali ke Menu
                </button>
              </div>
            </div>
          </div>
        ) : null}

        <div className="pointer-events-none absolute inset-x-0 bottom-0 z-10 flex items-end justify-between gap-3 p-3 sm:p-4">
          <div className="pointer-events-auto">
            <VirtualController disabled={paused || Boolean(dialogueId || journalOpen || endingId)} sprint />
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

        <StoryJournalDialog open={journalOpen} onClose={() => setJournalOpen(false)} />

        {endingId ? (
          <StoryEndingOverlay
            endingId={endingId}
            onMenu={() => navigate("menu")}
            onNewAdventure={() => {
              resetStoryAdventure();
              navigate("story-mode");
            }}
          />
        ) : null}
      </section>
    </main>
  );
}
