import { DISTRICTS, getDistrictStatus } from "@/data/districts";
import { MISSIONS } from "@/data/missions";
import { DistrictMissionCard } from "@/features/districts/DistrictMissionCard";
import { DistrictMissionPage } from "@/features/districts/DistrictMissionPage";
import { useAppStore } from "@/stores/appStore";
import { useGameStore } from "@/stores/gameStore";

export interface MissionSelectProps {
  /**
   * `campaign` is the separate six-chapter overview. `district` is the
   * district-specific mission page; it is resolved from selectedDistrictId and
   * never enumerates other districts' missions.
   */
  mode?: "campaign" | "district";
}

function CampaignOverview() {
  const selectDistrict = useAppStore((state) => state.selectDistrict);
  const navigate = useAppStore((state) => state.navigate);
  const progression = useGameStore((state) => state.progression);

  return (
    <main className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <button className="font-body font-bold text-forest focus-visible:outline-3 focus-visible:outline-forest" onClick={() => navigate("world-map")}>← Kembali ke Peta</button>
      <p className="mt-6 font-body font-bold text-leaf">PILIH PETUALANGAN</p>
      <h1 className="font-display text-4xl font-bold text-ink">Enam Bab Petualangan</h1>
      <p className="mt-2 max-w-2xl font-body text-muted">
        Setiap bab terhubung ke distriknya sendiri. Untuk cerita, NPC, objective, dan status misi yang utuh, buka halaman distrik terkait; gameplay tetap berurutan dari Bab 01 sampai Bab 06.
      </p>
      <div className="mt-8 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
        {MISSIONS.map((mission) => {
          const district = DISTRICTS.find((item) => item.id === mission.districtId)!;
          return (
            <DistrictMissionCard
              key={mission.id}
              district={district}
              mission={mission}
              status={getDistrictStatus(district, progression)}
              onOpen={(item) => {
                selectDistrict(item.id);
                navigate("district-detail");
              }}
            />
          );
        })}
      </div>
      <p className="mt-8 rounded-card border border-yellow/40 bg-yellow-soft p-4 font-body text-sm text-ink">
        Urutan kampanye: Bab 01 Sungai → Bab 02 Pasar → Bab 03 Pendidikan → Bab 04 Hijau → Bab 05 Energi → Bab 06 Waste → Finale. Progres, Eco Coins, dan indikator kota tersimpan otomatis di perangkat ini.
      </p>
    </main>
  );
}

/**
 * Mission selection surface with two non-interchangeable modes.
 * Default (`campaign`): the six-chapter overview only.
 * `district`: delegates to the selected district's single primary mission page.
 */
export function MissionSelect({ mode = "campaign" }: MissionSelectProps) {
  if (mode === "district") return <DistrictMissionPage />;
  return <CampaignOverview />;
}
