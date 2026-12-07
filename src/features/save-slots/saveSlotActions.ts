import { useGameStore } from "@/stores/gameStore";
import { useAppStore } from "@/stores/appStore";
import { loadModeSlots, getSlot, createModeSlot, deleteModeSlot, setModeActiveSlot, type SaveSlotId, type SaveSlotMode, type SaveSlot } from "@/services/storage/saveSlots";
import type { ScreenId } from "@/types";
export type { SaveSlotId, SaveSlotMode, SaveSlot };
export function listSlots(mode: SaveSlotMode = "mission"): SaveSlot[] { return loadModeSlots(mode).slots; }
export function nextScreenForMode(mode: SaveSlotMode): ScreenId { return mode === "story" ? "story-mode" : "world-map"; }
export function startNewGameInSlot(id: SaveSlotId, mode: SaveSlotMode): boolean {
  const created = createModeSlot(id, mode); if (!created?.state) return false;
  useGameStore.getState().loadDomainState(created.state); useGameStore.setState({ activeSaveMode: mode }); setModeActiveSlot(mode, id);
  useAppStore.getState().navigate(nextScreenForMode(mode)); return true;
}
export function continueSlot(id: SaveSlotId, mode: SaveSlotMode): boolean {
  const slot = getSlot(loadModeSlots(mode), id); if (!slot?.state) return false;
  useGameStore.getState().loadDomainState(slot.state); useGameStore.setState({ activeSaveMode: mode }); setModeActiveSlot(mode, id);
  useAppStore.getState().navigate(nextScreenForMode(mode)); return true;
}
export function deleteSlotById(id: SaveSlotId, mode: SaveSlotMode = "mission"): boolean { return deleteModeSlot(mode, id); }
export function formatLastPlayed(iso: string | null): string { if (!iso) return "Belum dimainkan"; const date = new Date(iso); return Number.isNaN(date.getTime()) ? "Tidak diketahui" : new Intl.DateTimeFormat("id-ID", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" }).format(date); }
export function formatPlaytime(ms: number): string { if (!Number.isFinite(ms) || ms <= 0) return "0 mnt"; const m = Math.floor(ms / 60000); return m < 60 ? `${m} mnt` : `${Math.floor(m / 60)} jam${m % 60 ? ` ${m % 60} mnt` : ""}`; }
export function slotCompletionPercent(slot: SaveSlot, mode?: SaveSlotMode): number { if (!slot.state) return 0; const story = mode === "story"; const done = story ? slot.state.storyMode.completedEpisodeIds.length : Object.values(slot.state.progression.missions).filter((m) => m.status === "completed").length; const total = story ? 6 : Object.values(slot.state.progression.missions).length || 6; return Math.min(100, Math.round(done / total * 100)); }
export function slotEpisodeLabel(slot: SaveSlot, mode?: SaveSlotMode): string { if (!slot.state) return "—"; const story = mode === "story"; if (story) { const s = slot.state.storyMode; return [s.activeEpisodeId?.replace("ep-", "Bab "), s.activeRegionId?.replace(/-/g, " ")].filter(Boolean).join(" · ") || "Baru"; } const current = Object.entries(slot.state.progression.missions).find(([, p]) => p.status === "in-progress"); return current ? `Misi berjalan: ${current[0].replace(/-/g, " ")}` : "Baru"; }
export function slotIsOccupied(slot: SaveSlot): boolean { return slot.state !== null; }
export function slotHasProgress(slot: SaveSlot, mode?: SaveSlotMode): boolean { if (!slot.state) return false; return mode === "story" ? slot.state.storyMode.status !== "not-started" || slot.state.storyMode.completedQuestIds.length > 0 : Object.values(slot.state.progression.missions).some((m) => m.status === "in-progress" || m.status === "completed"); }
export function slotIsCompleted(slot: SaveSlot, mode?: SaveSlotMode): boolean { if (!slot.state) return false; return mode === "story" ? slot.state.storyMode.status === "completed" || Boolean(slot.state.storyMode.endingId) : Object.values(slot.state.progression.missions).every((m) => m.status === "completed"); }
