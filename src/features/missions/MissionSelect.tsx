import { Badge } from "@/components/ui/Badge";
import { Card, CardContent, CardDescription, CardTitle } from "@/components/ui/Card";
import { PrimaryButton } from "@/components/ui/PrimaryButton";
import { DISTRICTS } from "@/data/districts";
import { MISSIONS } from "@/data/missions";
import { useAppStore } from "@/stores/appStore";
import { useGameStore } from "@/stores/gameStore";

/** Mission selection reads lifecycle from the authoritative store, not data. */
export function MissionSelect() {
  const selectedId = useAppStore((s) => s.selectedMissionId);
  const select = useAppStore((s) => s.selectMission);
  const navigate = useAppStore((s) => s.navigate);
  const progression = useGameStore((s) => s.progression);
  const startMission = useGameStore((s) => s.startMission);
  const replayMission = useGameStore((s) => s.replayMission);
  const preTestDone = useGameStore((s) => s.assessments.pre !== null);

  const openMission = (missionId: (typeof MISSIONS)[number]["id"], completed: boolean): void => {
    select(missionId);
    // Phase 5: the pre-test runs before the first mission. Existing saves that
    // already progressed are not blocked; only a brand-new player is routed.
    if (!preTestDone && !completed) {
      navigate("pre-test");
      return;
    }
    if (completed) replayMission(missionId);
    else startMission(missionId);
    navigate("game-prototype");
  };

  return (
    <main className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <button className="font-body font-bold text-forest focus-visible:outline-3 focus-visible:outline-forest" onClick={() => navigate("world-map")}>← Kembali ke Peta</button>
      <p className="mt-6 font-body font-bold text-leaf">PILIH PETUALANGAN</p>
      <h1 className="font-display text-4xl font-bold text-ink">Tiga Misi Utama</h1>
      <p className="mt-2 max-w-2xl font-body text-muted">Setiap misi mengajakmu memahami satu tantangan keberlanjutan. Selesaikan misi sebelumnya untuk membuka misi berikutnya.</p>
      <div className="mt-8 grid gap-5 lg:grid-cols-3">
        {MISSIONS.map((m) => {
          const district = DISTRICTS.find((d) => d.id === m.districtId);
          const progress = progression.missions[m.id];
          const status = progress?.status ?? "locked";
          const locked = status === "locked";
          const completed = status === "completed";
          return (
            <Card key={m.id} selected={selectedId === m.id} className="overflow-hidden">
              <div className="h-2" style={{ backgroundColor: m.accent }} />
              <CardContent>
                <div className="flex items-center justify-between gap-2">
                  <p className="font-body text-sm font-bold text-muted">MISI 0{m.number}</p>
                  <Badge status={completed ? "completed" : status === "in-progress" ? "active" : status === "available" ? "available" : "locked"} />
                </div>
                <CardTitle className="mt-3">{m.titleIndonesia}</CardTitle>
                <p className="font-body font-semibold text-forest">{m.title}</p>
                <CardDescription>{m.summary}</CardDescription>
                <p className="mt-4 font-body text-sm text-muted">{district?.name} · {m.sdgTargets.join(" · ")}</p>
                {locked ? (
                  <p className="mt-4 rounded-badge bg-cream p-3 font-body text-sm text-muted">Terkunci. Selesaikan misi sebelumnya untuk membuka.</p>
                ) : (
                  <PrimaryButton className="mt-5 w-full" onClick={() => openMission(m.id, completed)}>
                    {completed ? "Buka Lagi" : status === "in-progress" ? "Lanjutkan" : "Buka Prototipe"} <span aria-hidden="true">→</span>
                  </PrimaryButton>
                )}
              </CardContent>
            </Card>
          );
        })}
      </div>
      <p className="mt-8 rounded-card border border-yellow/40 bg-yellow-soft p-4 font-body text-sm text-ink">Misi terbuka berurutan: Mission 01 → Mission 02 → Mission 03. Progres, Eco Coins, dan indikator kota tersimpan otomatis di perangkat ini.</p>
    </main>
  );
}