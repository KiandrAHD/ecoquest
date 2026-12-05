import { useCallback, useEffect, useMemo } from "react";
import { Badge } from "@/components/ui/Badge";
import { Card, CardContent } from "@/components/ui/Card";
import { PrimaryButton } from "@/components/ui/PrimaryButton";
import { SecondaryButton } from "@/components/ui/SecondaryButton";
import {
  DISTRICTS,
  canOpenDistrictMission,
  getDistrictById,
  getDistrictStatusMap,
} from "@/data/districts";
import { useAppStore } from "@/stores/appStore";
import { useGameStore } from "@/stores/gameStore";
import { GameCanvas } from "@/game/components/GameCanvas";
import { gameBridge } from "@/game/bridge/eventBridge";
import { GAME_EVENTS } from "@/game/bridge/events";
import type { DistrictId, MissionStatus } from "@/types";

const STATUS_LABEL: Record<MissionStatus, string> = {
  available: "Tersedia",
  active: "Sedang berjalan",
  locked: "Terkunci",
  completed: "Selesai",
  supporting: "Pusat pendukung",
};

const STATUS_DOT: Record<MissionStatus, string> = {
  available: "bg-forest",
  active: "bg-market",
  locked: "bg-muted/50",
  completed: "bg-leaf",
  supporting: "bg-water",
};

/**
 * World map screen.
 *
 * Phaser owns the 2.5D valley render and pointer input; React owns the
 * contextual district panel and the accessible district list. District status
 * is derived from the authoritative mission progression on every render — never
 * from a hardcoded field — and the same derived state is pushed to Phaser
 * through the typed bridge.
 */
export function WorldMap() {
  const selectedRaw = useAppStore((state) => state.selectedDistrictId);
  const selectDistrict = useAppStore((state) => state.selectDistrict);
  const selectMission = useAppStore((state) => state.selectMission);
  const navigate = useAppStore((state) => state.navigate);
  const progression = useGameStore((state) => state.progression);

  const selectedId = (selectedRaw ?? "river") as DistrictId;
  const district = getDistrictById(selectedId) ?? DISTRICTS[0];

  // Correct dependency: the map (and the Phaser push below) updates whenever
  // progression changes, so completing Mission 01 immediately unlocks Market.
  const statuses = useMemo<Record<DistrictId, MissionStatus>>(
    () => getDistrictStatusMap(progression),
    [progression],
  );
  const districtStatus = statuses[district.id];

  // Push presentation state to Phaser: on mount, on selection/status change, and
  // again when the map scene reports ready (the scene may mount after this effect).
  useEffect(() => {
    const push = (): void => {
      gameBridge.emit(GAME_EVENTS.SET_MAP_STATE, { statuses, selectedDistrictId: selectedId });
    };
    push();
    const off = gameBridge.on(GAME_EVENTS.MAP_READY, push);
    return off;
  }, [selectedId, statuses]);

  const handleSelect = useCallback(
    (id: DistrictId): void => {
      selectDistrict(id);
      gameBridge.emit(GAME_EVENTS.FOCUS_DISTRICT, { districtId: id });
    },
    [selectDistrict],
  );

  const canOpenMission = canOpenDistrictMission(districtStatus) && district.missionId !== null;
  const openMission = (): void => {
    if (!district.missionId) return;
    selectMission(district.missionId);
    navigate("mission-select");
  };

  return (
    <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:py-10">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="font-body text-sm font-extrabold tracking-[0.14em] text-leaf">NUSANTARA VALLEY</p>
          <h1 className="mt-2 font-display text-4xl font-bold text-ink sm:text-5xl">Peta Dunia</h1>
          <p className="mt-3 max-w-2xl font-body leading-relaxed text-muted">
            Pilih distrik untuk melihat perannya. Setiap dari enam distrik menyimpan satu bab misi; selesaikan berurutan untuk memulihkan seluruh Nusantara Valley.
          </p>
        </div>
        <SecondaryButton variant="outline" onClick={() => navigate("menu")}>
          ← Menu Utama
        </SecondaryButton>
      </header>

      <div className="mt-7 grid gap-5 lg:grid-cols-[1fr_370px] lg:items-start">
        <section aria-label="Peta Nusantara Valley" className="min-w-0">
          <div className="relative aspect-[16/11] min-h-[300px] w-full overflow-hidden rounded-card border border-border bg-mint shadow-[0_24px_60px_-38px_rgba(22,74,50,.6)]">
            <GameCanvas kind="world-map" className="h-full w-full" />
            <p className="pointer-events-none absolute left-4 top-4 rounded-badge bg-paper/92 px-3 py-1.5 font-body text-xs font-bold text-forest shadow-sm">
              Klik penanda distrik pada peta
            </p>
            <div className="absolute bottom-4 right-4 flex items-center gap-1 rounded-control border border-border bg-paper/95 p-1 shadow-lg" aria-label="Kontrol zoom peta">
              <button type="button" className="grid h-10 w-10 place-items-center rounded-control text-lg font-bold text-forest hover:bg-mint focus-visible:outline-3 focus-visible:outline-forest" onClick={() => gameBridge.emit(GAME_EVENTS.MAP_ZOOM, { direction: "out" })} aria-label="Perkecil peta">−</button>
              <button type="button" className="grid h-10 min-w-14 place-items-center rounded-control px-2 text-xs font-bold text-muted hover:bg-mint focus-visible:outline-3 focus-visible:outline-forest" onClick={() => gameBridge.emit(GAME_EVENTS.RESET_MAP_VIEW, {})} aria-label="Reset tampilan peta">Reset</button>
              <button type="button" className="grid h-10 w-10 place-items-center rounded-control text-lg font-bold text-forest hover:bg-mint focus-visible:outline-3 focus-visible:outline-forest" onClick={() => gameBridge.emit(GAME_EVENTS.MAP_ZOOM, { direction: "in" })} aria-label="Perbesar peta">+</button>
            </div>
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 font-body text-xs font-semibold text-muted">
            {(["available", "active", "locked", "completed", "supporting"] as MissionStatus[]).map((status) => (
              <span key={status} className="inline-flex items-center gap-1.5">
                <span aria-hidden="true" className={`h-2.5 w-2.5 rounded-full ${STATUS_DOT[status]}`} />
                {STATUS_LABEL[status]}
              </span>
            ))}
            <span className="ml-auto">Nilai dan status adalah simulasi game.</span>
          </div>
        </section>

        <div className="grid gap-4">
          <Card className="overflow-hidden">
            <div className="h-2" style={{ backgroundColor: district.accent }} />
            <CardContent>
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="font-body text-xs font-extrabold tracking-[0.12em] text-muted">{district.role.toUpperCase()}</p>
                  <h2 className="mt-1 font-display text-2xl font-bold text-ink">{district.name}</h2>
                </div>
                <Badge status={districtStatus} />
              </div>
              <p className="mt-3 font-body leading-relaxed text-muted">{district.description}</p>

              <div className="mt-4 flex flex-wrap gap-1.5">
                {district.sdg.map((goal) => (
                  <span key={goal} className="rounded-badge border border-border bg-cream px-2.5 py-1 font-body text-xs font-bold text-ink">
                    SDG {goal}
                  </span>
                ))}
              </div>

              <div className="mt-5 grid gap-2">
                {canOpenMission ? (
                  <PrimaryButton onClick={openMission}>
                    {districtStatus === "completed" ? "Buka Lagi Misi" : districtStatus === "active" ? "Lanjutkan Misi" : "Pilih Misi"} <span aria-hidden="true">→</span>
                  </PrimaryButton>
                ) : districtStatus === "locked" ? (
                  <p className="rounded-control border border-border bg-cream p-3 font-body text-sm text-muted">
                    Selesaikan misi sebelumnya untuk membuka distrik ini.
                  </p>
                ) : (
                  <>
                    <p className="rounded-control border border-water/30 bg-water-soft p-3 font-body text-sm text-ink">
                      Pusat pendukung: tidak ada misi inti di sini. Gunakan untuk membaca materi dan merefleksikan pilihanmu.
                    </p>
                    <SecondaryButton variant="outline" onClick={() => navigate("how-to-play")}>
                      Cara Bermain
                    </SecondaryButton>
                  </>
                )}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4">
              <p className="font-body text-xs font-extrabold tracking-[0.12em] text-muted">DAFTAR DISTRIK</p>
              <ul className="mt-3 grid gap-1.5">
                {DISTRICTS.map((item) => {
                  const isSelected = item.id === selectedId;
                  const status = statuses[item.id];
                  return (
                    <li key={item.id}>
                      <button
                        type="button"
                        onClick={() => handleSelect(item.id)}
                        aria-pressed={isSelected}
                        aria-label={`${item.name}: ${STATUS_LABEL[status]}`}
                        className={`flex min-h-11 w-full items-center gap-3 rounded-control border px-3 py-2 text-left transition-colors focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-forest ${
                          isSelected ? "border-forest/60 bg-mint" : "border-transparent hover:bg-mint/60"
                        }`}
                      >
                        <span aria-hidden="true" className={`h-3 w-3 shrink-0 rounded-full ${STATUS_DOT[status]}`} />
                        <span className="min-w-0 flex-1">
                          <span className="block truncate font-body text-sm font-bold text-ink">{item.name}</span>
                          <span className="block truncate font-body text-xs text-muted">{item.role}</span>
                        </span>
                        <span aria-hidden="true" className={isSelected ? "text-forest" : "text-muted/60"}>
                          {isSelected ? "●" : "→"}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </CardContent>
          </Card>
        </div>
      </div>
    </main>
  );
}