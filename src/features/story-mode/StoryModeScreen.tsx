import { useEffect, useMemo, useRef, useState } from "react";
import { StoryDialogueOverlay } from "./StoryDialogueOverlay";
import { StoryEndingOverlay } from "./StoryEndingOverlay";
import { StoryAdventureBag, type StoryBagTab } from "./StoryAdventureBag";
import { StoryDocumentViewer } from "./StoryDocumentViewer";
import { StoryHud, type StoryRegionTransition } from "./StoryHud";
import { GameCanvas } from "@/game/components/GameCanvas";
import { VirtualController } from "@/features/game-ui/VirtualController";
import { gameBridge } from "@/game/bridge/eventBridge";
import { GAME_EVENTS, type StoryInteractTargetPayload, type StoryPlayerMovedPayload } from "@/game/bridge/events";
import { useAppStore } from "@/stores/appStore";
import { useGameStore } from "@/stores/gameStore";
import { getStoryRegion } from "@/data/story-mode/regionDefinitions";
import { getStoryRegionMap } from "@/data/story-mode/regionMaps";
import { STORY_QUEST_TYPE_LABEL } from "@/data/story-mode/questDefinitions";
import { isStoryDocument } from "@/data/story-mode/documentDefinitions";
import {
  dominantDirectionLabel,
  navigationStatusLine,
  planStoryRoute,
  resolveExitTarget,
  routeToWorld,
  selectStoryObjective,
} from "./storyNavigation";
import { resolveObjectiveGuidanceView, resolveObjectiveWorldTarget } from "./storyGuidance";
import type { StoryQuestObjective } from "@/domain/story-mode/questTypes";
import { forwardExitForRegion, getStoryRegionProgression } from "@/data/story-mode/regionProgression";
import { evaluateStoryConditions } from "@/engine/story-mode/storyConditionEvaluator";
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
  const [lockedExit, setLockedExit] = useState<string | null>(null);
  const [target, setTarget] = useState<StoryInteractTargetPayload>({ id: null, label: "", prompt: "", kind: null });
  const [paused, setPaused] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [dialogueId, setDialogueId] = useState<string | null>(null);
  const [documentItemId, setDocumentItemId] = useState<string | null>(null);
  const [documentFromBag, setDocumentFromBag] = useState(false);
  const [bagOpen, setBagOpen] = useState(false);
  const [bagTab, setBagTab] = useState<StoryBagTab>("inventaris");
  const [newItemIds, setNewItemIds] = useState<string[]>([]);
  const [player, setPlayer] = useState<StoryPlayerMovedPayload | null>(null);
  const [stamina, setStamina] = useState({ stamina: 100, sprinting: false, exhausted: false });
  const endingId = storyMode.endingId;
  const toastTimer = useRef<number | undefined>(undefined);
  const initialised = useRef(false);
  // Monotonic navigation request id: every push to the world (including
  // clears) advances it, so the scene can ignore stale/duplicate payloads
  // and a completed objective's target can never be redrawn by an old event.
  const navRevision = useRef(0);
  // Guards against a duplicate region transition while the destination scene
  // is loading; reset when the destination reports STORY_REGION_CHANGED.
  const transitioning = useRef(false);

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
  // The quest-engine objective reshaped for target resolution/guidance.
  const guidanceObjective = useMemo<StoryQuestObjective | null>(
    () =>
      objective
        ? {
            id: objective.objectiveId,
            type: objective.targetType,
            targetId: objective.targetId,
            description: objective.description,
          }
        : null,
    [objective],
  );
  const worldTarget = useMemo(
    () =>
      guidanceObjective && map
        ? resolveObjectiveWorldTarget(guidanceObjective, map, storyMode)
        : null,
    [guidanceObjective, map, storyMode],
  );
  const playerPos = useMemo<{ x: number; y: number }>(() => {
    if (player) return { x: player.x, y: player.y };
    if (map) return { x: map.spawn.tileX * map.tileSize + map.tileSize / 2, y: map.spawn.tileY * map.tileSize + map.tileSize / 2 };
    return { x: 0, y: 0 };
  }, [player, map]);
  const route = useMemo(() => {
    if (!map || !guidanceObjective) return null;
    return planStoryRoute({
      map,
      player: playerPos,
      objective: guidanceObjective,
      target: worldTarget,
    });
  }, [map, guidanceObjective, playerPos, worldTarget]);
  const progression = getStoryRegionProgression(regionId);
  const forwardExit = map ? forwardExitForRegion(regionId, map) : undefined;
  // Region complete = the forward exit's own authored prerequisites hold
  // (the region's main-quest completion flag plus the destination unlock).
  // This is the SAME rule Phaser's `updateExits()` uses, so a marker can never
  // appear unlocked while the in-world exit is still gated.
  const completedRegion = Boolean(forwardExit && evaluateStoryConditions(storyMode, forwardExit.requires));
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
  // Region-completion → next-destination panel. Direction derives from the
  // actual exit coordinates, never a hardcoded compass label.
  const regionTransition = useMemo<StoryRegionTransition | null>(
    () =>
      completedRegion && forwardExit && progression?.nextRegionName && progression.nextRegionReason
        ? {
            regionName,
            completionText: progression.completionText,
            nextRegionName: progression.nextRegionName,
            nextRegionReason: progression.nextRegionReason,
            exitLabel: forwardExit.label,
            direction: dominantDirectionLabel(forwardExit.x - playerPos.x, forwardExit.y - playerPos.y),
          }
        : null,
    [completedRegion, forwardExit, progression, regionName, playerPos.x, playerPos.y],
  );
  // If prerequisites are incomplete, keep the actual remaining main objective
  // visible and explain that the exit stays closed until it finishes. Never
  // guide to a locked region as if it were available.
  const lockedExitHint = forwardExit && !completedRegion
    ? lockedExit
      ? `Jalur ke ${lockedExit} masih terkunci. Selesaikan tujuan utama yang sedang ditandai agar jalur perjalanan terbuka.`
      : `Tujuan berikutnya ${progression?.nextRegionName ?? "kawasan berikutnya"} belum terbuka. Selesaikan tujuan utama yang sedang ditandai agar jalur perjalanan terbuka.`
    : null;
  // Guided intent: unlocked transition beats active (side) objectives; an
  // active objective beats idle exploration.
  const activeTarget = regionTransition ? exitTarget : objective ? worldTarget : exitTarget;
  const guidanceView = useMemo(
    () =>
      guidanceObjective
        ? resolveObjectiveGuidanceView(guidanceObjective, worldTarget, route)
        : null,
    [guidanceObjective, worldTarget, route],
  );
  const instruction = regionTransition
    ? `Semua tujuan ${regionName} selesai. ${regionTransition.completionText}`
    : objective
      ? (guidanceView?.instruction ?? objective.description)
      : (progression?.arrivalText ?? `Jelajahi ${regionName} untuk menemukan petunjuk misi berikutnya.`);
  const hint = regionTransition
    ? `Tujuan berikutnya ${regionTransition.nextRegionName}. ${regionTransition.nextRegionReason} Ikuti garis emas ${regionTransition.direction} menuju ${regionTransition.exitLabel}, lalu tekan E saat dekat.`
    : objective
      ? `${guidanceView?.hint ?? objective.description}${lockedExitHint ? ` ${lockedExitHint}` : ""}`
      : `Jelajahi ${regionName} untuk menemukan petunjuk misi berikutnya. ${progression?.arrivalText ?? ""}`.trim();
  const arrivalMessage = regionTransition ? null : (guidanceView?.arrivalMessage ?? null);
  const statusLine = regionTransition && exitTarget
    ? navigationStatusLine(exitRoute, exitTarget, playerPos)
    : objective
      ? navigationStatusLine(route, worldTarget, playerPos)
      : `Jelajahi ${regionName}`;

  const showToast = (message: string) => {
    setToast(message);
    window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(null), 3200);
  };

  // Bag entry point. Opening clears the "new item" badge, and the tab is
  // chosen by intent (satwa/misi short cuts keep the bag as the single hub).
  const openBag = (tab: StoryBagTab = "inventaris") => {
    setBagTab(tab);
    setBagOpen(true);
    setNewItemIds([]);
  };

  const markNewItem = (itemId: string) => {
    setNewItemIds((current) => (current.includes(itemId) ? current : [...current, itemId]));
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
        transitioning.current = false;
        setLockedExit(null);
        enterStoryRegion(payload.regionId, payload.episodeId);
        const progression = getStoryRegionProgression(payload.regionId);
        showToast(
          `Tiba di ${getStoryRegion(payload.regionId)?.name ?? payload.regionId}. ${progression?.arrivalText ?? "Periksa tujuan yang ditandai."}`,
        );
      }),
      gameBridge.on(GAME_EVENTS.STORY_INTERACT_TARGET_CHANGED, (payload) => setTarget(payload)),
      gameBridge.on(GAME_EVENTS.STORY_INTERACTION_REQUESTED, (payload) => {
        if (payload.collectibleId) {
          // Documents open before collection: paper stays on the notice board
          // until the player explicitly saves it to the journal.
          if (isStoryDocument(payload.collectibleId)) {
            setDocumentItemId(payload.collectibleId);
            gameBridge.emit(GAME_EVENTS.STORY_DIALOGUE_OPEN, {});
          } else if (collectStoryItem(payload.collectibleId) === "new") {
            markNewItem(payload.collectibleId);
            showToast("Koleksi baru tersimpan di Tas Petualang.");
          }
        } else if (payload.dialogueId) {
          recordDialogueEvent(payload.dialogueId, payload.characterId, payload.objectId);
          setDialogueId(payload.dialogueId);
          gameBridge.emit(GAME_EVENTS.STORY_DIALOGUE_OPEN, {});
        }
      }),
      gameBridge.on(GAME_EVENTS.STORY_WILDLIFE_OBSERVED, (payload) => {
        discoverStoryLocation(`wildlife:${payload.wildlifeId}`, payload.species);
        showToast(`${payload.species}: ${payload.observation}`);
      }),
      gameBridge.on(GAME_EVENTS.STORY_LOCATION_DISCOVERED, (payload) => {
        discoverStoryLocation(payload.locationId, payload.label);
        reachStoryTarget(payload.locationId);
        showToast(`Lokasi ditemukan: ${payload.label}`);
      }),
      gameBridge.on(GAME_EVENTS.STORY_EXIT_ENTERED, (payload) => {
        if (transitioning.current) return;
        // Revalidate against authoritative state: the payload must name a
        // forward exit of the CURRENT region, with a real destination map and
        // episode. A stale or malformed event must never move the player.
        const state = useGameStore.getState().storyMode;
        const sourceRegion = state.checkpoint?.regionId ?? state.activeRegionId ?? DEFAULT_REGION;
        const sourceMap = getStoryRegionMap(sourceRegion);
        const forward = sourceMap ? forwardExitForRegion(sourceRegion, sourceMap) : undefined;
        if (!forward || forward.id !== payload.exitId) return;
        if (forward.toRegionId !== payload.toRegionId || forward.toEpisodeId !== payload.toEpisodeId) return;
        const destinationMap = getStoryRegionMap(payload.toRegionId);
        if (!destinationMap) return;
        transitioning.current = true;
        enterStoryRegion(payload.toRegionId, payload.toEpisodeId);
        saveStoryCheckpoint(payload.toRegionId, payload.toEpisodeId, {
          x: destinationMap.spawn.tileX * destinationMap.tileSize + destinationMap.tileSize / 2,
          y: destinationMap.spawn.tileY * destinationMap.tileSize + destinationMap.tileSize / 2,
          facing: destinationMap.spawn.facing,
        });
        gameBridge.emit(GAME_EVENTS.STORY_SET_REGION, {
          regionId: payload.toRegionId,
          episodeId: payload.toEpisodeId,
          spawn: {
            x: destinationMap.spawn.tileX * destinationMap.tileSize + destinationMap.tileSize / 2,
            y: destinationMap.spawn.tileY * destinationMap.tileSize + destinationMap.tileSize / 2,
            facing: destinationMap.spawn.facing,
          },
        });
        setPaused(false);
      }),
      gameBridge.on(GAME_EVENTS.STORY_EXIT_LOCKED, (payload) => setLockedExit(payload?.label ?? null)),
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
    const navigationRoute = regionTransition ? exitRoute : objective ? route : exitRoute;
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
      objectiveId: regionTransition ? undefined : objective?.objectiveId,
      regionId: map.regionId,
      revision,
    });
  }, [activeTarget, exitRoute, map, objective, playerPos, regionTransition, route, worldTarget]);

  const togglePause = () => {
    if (dialogueId || documentItemId || bagOpen || endingId) return;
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
          onClick={() => openBag("inventaris")}
          aria-label={newItemIds.length > 0 ? `Buka Tas Petualang, ${newItemIds.length} barang baru` : "Buka Tas Petualang"}
          className="relative min-h-11 rounded-full border border-border px-3 py-1.5 font-body text-sm font-bold text-ink"
        >
          Tas
          {newItemIds.length > 0 ? (
            <span
              data-testid="story-bag-badge"
              className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-leaf px-1 font-body text-[11px] font-bold text-white"
            >
              {newItemIds.length}
            </span>
          ) : null}
        </button>
        <button
          type="button"
          onClick={() => openBag("jurnal")}
          aria-label="Buka jurnal di Tas Petualang"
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
            arrivalMessage={arrivalMessage}
            regionTransition={regionTransition}
            onJournal={() => openBag("jurnal")}
            onPause={togglePause}
            paused={paused}
            onBag={() => openBag("inventaris")}
            bagBadge={newItemIds.length}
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

        <StoryDocumentViewer
          itemId={documentItemId}
          alreadySaved={documentFromBag || (documentItemId ? storyMode.collectedItemIds.includes(documentItemId) : false)}
          onClose={() => {
            setDocumentItemId(null);
            setDocumentFromBag(false);
            gameBridge.emit(GAME_EVENTS.STORY_DIALOGUE_CLOSE, {});
          }}
          onSave={(itemId) => {
            const outcome = collectStoryItem(itemId);
            setDocumentItemId(null);
            gameBridge.emit(GAME_EVENTS.STORY_DIALOGUE_CLOSE, {});
            if (outcome === "new") {
              markNewItem(itemId);
              showToast("Dokumen disimpan ke Tas Petualang.");
            } else if (outcome === "duplicate") showToast("Dokumen sudah tersimpan di jurnal.");
          }}
        />

        <StoryAdventureBag
          key={bagTab}
          open={bagOpen}
          initialTab={bagTab}
          onClose={() => setBagOpen(false)}
          onOpenDocument={(itemId) => {
            setBagOpen(false);
            setDocumentFromBag(true);
            setDocumentItemId(itemId);
          }}
        />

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
                  onClick={() => openBag("misi")}
                  className="min-h-11 rounded-full border border-border px-5 py-2.5 font-body font-bold text-ink"
                >
                  Tas Petualang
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
            <VirtualController disabled={paused || Boolean(dialogueId || documentItemId || bagOpen || endingId)} sprint />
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
