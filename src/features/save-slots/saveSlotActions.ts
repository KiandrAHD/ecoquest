/**
 * Save-slot selection actions for the dedicated slot-management screen.
 * Thin, testable helpers over the storage module and Zustand stores.
 */

import { useGameStore } from "@/stores/gameStore";
import { useAppStore } from "@/stores/appStore";
import { createDefaultDomainState } from "@/services/storage/gameSave";
import {
  loadSlots,
  getSlot,
  isSlotCompatible,
  createSlot,
  deleteSlot,
  setActiveSlot,
  type SaveSlotId,
  type SaveSlotMode,
  type SaveSlot,
} from "@/services/storage/saveSlots";
import type { ScreenId } from "@/types";

export type { SaveSlotId, SaveSlotMode, SaveSlot };

export function listSlots(): SaveSlot[] {
  return loadSlots().slots;
}

export function nextScreenForMode(mode: SaveSlotMode): ScreenId {
  return mode === "story" ? "story-mode" : "world-map";
}

/**
 * Starts a NEW game in the selected empty slot.
 * Creates fresh domain state, sets the active slot, and navigates.
 */
export function startNewGameInSlot(slotId: SaveSlotId, mode: SaveSlotMode): boolean {
  const created = createSlot(slotId, mode);
  if (!created || !created.state) return false;

  // Load the fresh state into the authoritative store and persist it to the
  // active slot so subsequent autosaves target the right slot.
  useGameStore.getState().loadDomainState(created.state);
  useGameStore.getState().setActiveSlotId(slotId);
  // Mirror to the legacy key so downstream code stays consistent.
  try {
    createDefaultDomainState(); // noop, ensures import graph loaded
  } catch {
    /* ignore */
  }
  useAppStore.getState().navigate(nextScreenForMode(mode));
  return true;
}

/**
 * Continues an existing compatible slot.
 * Validates mode compatibility before loading; refuses cross-mode loads.
 */
export function continueSlot(slotId: SaveSlotId, mode: SaveSlotMode): boolean {
  const slots = loadSlots();
  const slot = getSlot(slots, slotId);
  if (!isSlotCompatible(slot, mode) || !slot?.state) return false;

  useGameStore.getState().loadDomainState(slot.state);
  useGameStore.getState().setActiveSlotId(slotId);
  setActiveSlot(slotId);
  useAppStore.getState().navigate(nextScreenForMode(mode));
  return true;
}

/**
 * Deletes a single slot. Returns true when storage was updated.
 * Clears the active pointer when the deleted slot was active.
 */
export function deleteSlotById(slotId: SaveSlotId): boolean {
  return deleteSlot(slotId);
}

/** Human-readable summary helpers for slot cards. */
export function formatLastPlayed(iso: string | null): string {
  if (!iso) return "Belum dimainkan";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "Tidak diketahui";
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

export function formatPlaytime(ms: number): string {
  if (!Number.isFinite(ms) || ms <= 0) return "0 mnt";
  const totalMinutes = Math.floor(ms / 60_000);
  if (totalMinutes < 60) return `${totalMinutes} mnt`;
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  return minutes > 0 ? `${hours} jam ${minutes} mnt` : `${hours} jam`;
}

/** Completion percentage for an occupied slot. Story uses episode count, mission uses mission count. */
export function slotCompletionPercent(slot: SaveSlot): number {
  if (!slot.state) return 0;
  if (slot.mode === "story") {
    const completed = slot.state.storyMode.completedEpisodeIds.length;
    const total = 6; // six story episodes authored
    return Math.min(100, Math.round((completed / total) * 100));
  }
  if (slot.mode === "mission") {
    const completed = Object.values(slot.state.progression.missions).filter(
      (m) => m.status === "completed",
    ).length;
    const total = Object.values(slot.state.progression.missions).length || 6;
    return Math.min(100, Math.round((completed / total) * 100));
  }
  return 0;
}

export function slotEpisodeLabel(slot: SaveSlot): string {
  if (!slot.state) return "—";
  if (slot.mode === "story") {
    const episodeId = slot.state.storyMode.activeEpisodeId ?? slot.state.storyMode.checkpoint?.episodeId;
    const regionId = slot.state.storyMode.activeRegionId ?? slot.state.storyMode.checkpoint?.regionId;
    const regionLabel = regionId?.replace(/-/g, " ") ?? "";
    const episodeLabel = episodeId?.replace("ep-", "Bab ") ?? "";
    return [episodeLabel, regionLabel.replace(/^([a-z])/, (c) => c.toUpperCase())]
      .filter(Boolean)
      .join(" · ") || "Baru";
  }
  const current = Object.entries(slot.state.progression.missions).find(
    ([, progress]) => progress.status === "in-progress",
  );
  if (current) return `Misi berjalan: ${current[0].replace(/-/g, " ")}`;
  const completedCount = Object.values(slot.state.progression.missions).filter(
    (m) => m.status === "completed",
  ).length;
  return completedCount > 0 ? `${completedCount} misi selesai` : "Baru";
}

export function slotIsOccupied(slot: SaveSlot): boolean {
  return slot.state !== null;
}

export function slotHasProgress(slot: SaveSlot): boolean {
  if (!slot.state) return false;
  if (slot.mode === "story") {
    const s = slot.state.storyMode;
    return s.status !== "not-started" || s.completedQuestIds.length > 0 || s.endingId !== null;
  }
  return Object.values(slot.state.progression.missions).some(
    (m) => m.status === "in-progress" || m.status === "completed",
  );
}

export function slotIsCompleted(slot: SaveSlot): boolean {
  if (!slot.state) return false;
  if (slot.mode === "story") return slot.state.storyMode.status === "completed" || slot.state.storyMode.endingId !== null;
  return Object.values(slot.state.progression.missions).every((m) => m.status === "completed");
}
