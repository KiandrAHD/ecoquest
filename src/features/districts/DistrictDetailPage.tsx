import type { CSSProperties } from "react";
import { Badge } from "@/components/ui/Badge";
import { Card, CardContent, CardDescription, CardTitle } from "@/components/ui/Card";
import { PrimaryButton } from "@/components/ui/PrimaryButton";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { SecondaryButton } from "@/components/ui/SecondaryButton";
import { getDistrictById, getDistrictStatus } from "@/data/districts";
import { getMission } from "@/data/missions";
import { getMissionDefinition, getDecisionDefinition, MISSION_COMPLETE_REWARD } from "@/data/missionDefinitions";
import { useAppStore } from "@/stores/appStore";
import { useGameStore } from "@/stores/gameStore";
import { DISTRICT_PAGE_CONFIG } from "@/features/districts/districtPageConfig";
import { DistrictStoryPanel } from "@/features/districts/DistrictStoryPanel";
import type { DistrictId, MissionId } from "@/types";

/** Shared district page. One district config resolves to exactly one primary mission. */
export function DistrictDetailPage() {
  const selectedDistrictId = useAppStore((state) => state.selectedDistrictId);
  const selectMission = useAppStore((state) => state.selectMission);
  const navigate = useAppStore((state) => state.navigate);
  const progression = useGameStore((state) => state.progression);
  const decisionHistory = useGameStore((state) => state.decisionHistory);

  const districtId = (selectedDistrictId ?? "river") as DistrictId;
  const district = getDistrictById(districtId) ?? getDistrictById("river")!;
  const missionId = district.missionId as MissionId;
  const mission = getMission(missionId)!;
  const definition = getMissionDefinition(missionId)!;
  const config = DISTRICT_PAGE_CONFIG[district.id];
  const status = getDistrictStatus(district, progression);
  const progress = progression.missions[missionId];
  const requiredObjectives = definition.objectives.filter((objective) => objective.required);
  const completedRequired = requiredObjectives.filter((objective) => progress?.objectives[objective.id] === "completed").length;
  const progressValue = requiredObjectives.length ? Math.round((completedRequired / requiredObjectives.length) * 100) : 0;
  const latestDecision = [...decisionHistory]
    .reverse()
    .find((entry) => definition.decisions.some((decision) => decision.id === entry.decisionId));
  const estimatedSections = definition.guidance?.briefing.steps.length ?? definition.objectives.length;
  const locked = status === "locked";

  const openMissionPage = (): void => {
    selectMission(missionId);
    navigate("district-mission");
  };

  return (
    <main
      className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:py-10"
      style={{ "--district-accent": district.accent } as CSSProperties}
    >
      <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-2 font-body text-sm font-bold">
        <button
          type="button"
          className="text-forest focus-visible:outline-3 focus-visible:outline-forest"
          onClick={() => navigate("world-map")}
        >
          ← Peta Dunia
        </button>
        <span aria-hidden="true" className="text-muted">/</span>
        <span aria-current="page" className="text-ink">{district.name}</span>
      </nav>

      <section className="mt-6 overflow-hidden rounded-card border border-border bg-paper shadow-sm">
        <div className="h-2" style={{ backgroundColor: district.accent }} />
        <div className="grid gap-6 p-6 sm:p-8 lg:grid-cols-[1.25fr_.75fr]">
          <div>
            <p className="font-body text-xs font-extrabold tracking-[0.14em] text-leaf">
              BAB {config.chapter} · {district.role}
            </p>
            <h1 className="mt-2 font-display text-4xl font-bold text-ink sm:text-5xl">{district.name}</h1>
            <p className="mt-2 font-body text-lg font-semibold" style={{ color: district.accent }}>{mission.title}</p>
            <p className="mt-4 max-w-2xl font-body leading-relaxed text-muted">{district.description}</p>
            <div className="mt-5 flex flex-wrap gap-1.5">
              {district.sdg.map((goal) => (
                <span key={goal} className="rounded-badge border border-border bg-cream px-2.5 py-1 font-body text-xs font-bold text-ink">SDG {goal}</span>
              ))}
              {mission.sdgTargets.map((target) => (
                <span key={target} className="rounded-badge border border-border bg-mint px-2.5 py-1 font-body text-xs font-bold text-forest">{target}</span>
              ))}
            </div>
          </div>

          <div className="relative overflow-hidden rounded-card border border-paper/60 p-5 text-paper" style={{ background: `linear-gradient(150deg, ${district.accent}, #164a32)` }}>
            <div aria-hidden="true" className="absolute -right-10 -top-10 h-36 w-36 rounded-full bg-white/15" />
            <p className="relative font-body text-xs font-extrabold tracking-[0.14em] text-paper/80">LINGKUNGAN DISTRIK</p>
            <p className="relative mt-3 font-display text-2xl font-bold leading-tight">{config.environment}</p>
            <p className="relative mt-2 font-body text-sm text-paper/85">{config.heroLabel}</p>
            <p className="relative mt-5 inline-flex rounded-badge bg-paper/90 px-3 py-1.5 font-body text-xs font-bold text-forest">Pratinjau dunia misi</p>
          </div>
        </div>
      </section>

      <div className="mt-6">
        <DistrictStoryPanel config={config} />
      </div>

      <section className="mt-6 grid gap-5 lg:grid-cols-[1.15fr_.85fr]" aria-label="Detail misi distrik">
        <Card className="overflow-hidden">
          <div className="h-2" style={{ backgroundColor: mission.accent }} />
          <CardContent>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="font-body text-sm font-bold text-muted">MISI 0{mission.number} · HANYA MISI DISTRIK INI</p>
              <Badge status={status} />
            </div>
            <CardTitle className="mt-3">{mission.titleIndonesia}</CardTitle>
            <p className="font-body font-semibold text-forest">{mission.title}</p>
            <CardDescription>{mission.summary}</CardDescription>

            <ul className="mt-5 grid gap-2" aria-label="Pratinjau objective">
              {definition.objectives.map((objective) => {
                const done = progress?.objectives[objective.id] === "completed";
                return (
                  <li key={objective.id} className="flex items-center gap-3 rounded-control border border-border bg-cream px-3 py-2 font-body text-sm text-ink">
                    <span aria-hidden="true" className={done ? "text-leaf" : "text-muted"}>{done ? "✓" : "○"}</span>
                    <span className="flex-1">{objective.title}</span>
                    {!objective.required ? <span className="rounded-badge bg-paper px-2 py-0.5 text-xs font-bold text-muted">Opsional</span> : null}
                  </li>
                );
              })}
            </ul>

            <div className="mt-5 grid gap-2 sm:grid-cols-3">
              <div className="rounded-control bg-mint p-3">
                <p className="font-body text-xs font-bold text-muted">Bagian misi</p>
                <p className="font-display text-xl font-bold text-forest">{estimatedSections} tahap</p>
              </div>
              <div className="rounded-control bg-mint p-3">
                <p className="font-body text-xs font-bold text-muted">Hadiah selesai</p>
                <p className="font-display text-xl font-bold text-forest">+{MISSION_COMPLETE_REWARD} koin</p>
              </div>
              <div className="rounded-control bg-mint p-3">
                <p className="font-body text-xs font-bold text-muted">Status distrik</p>
                <p className="font-display text-xl font-bold text-forest">{status === "active" ? "Berjalan" : status}</p>
              </div>
            </div>

            {latestDecision ? (
              <p className="mt-4 rounded-control border border-leaf/30 bg-mint p-3 font-body text-sm text-forest">
                Keputusan sebelumnya: <b>{getDecisionDefinition(latestDecision.decisionId)?.title ?? latestDecision.title}</b>. Dampaknya tetap tersimpan di kota dan dunia.
              </p>
            ) : null}

            {locked ? (
              <p className="mt-5 rounded-control border border-border bg-cream p-3 font-body text-sm text-muted">
                Distrik ini masih terkunci. Selesaikan misi sebelumnya untuk membuka gameplay. Kamu tetap dapat membaca cerita dan tujuan distrik di sini.
              </p>
            ) : (
              <PrimaryButton className="mt-5 w-full" onClick={openMissionPage}>
                {status === "completed" ? "Lihat Detail Misi" : status === "active" ? "Lanjutkan ke Detail Misi" : "Lihat Detail Misi"} <span aria-hidden="true">→</span>
              </PrimaryButton>
            )}
          </CardContent>
        </Card>

        <div className="grid content-start gap-5">
          <Card>
            <CardContent>
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-display text-xl font-bold text-ink">Progres objective</h2>
                <span className="font-body text-sm font-bold text-forest">{completedRequired}/{requiredObjectives.length}</span>
              </div>
              <ProgressBar className="mt-4" value={progressValue} label={`${completedRequired} dari ${requiredObjectives.length} objective wajib selesai`} />
              <p className="mt-3 font-body text-sm leading-relaxed text-muted">
                {locked ? "Progres misi baru terbuka setelah distrik sebelumnya selesai." : status === "completed" ? "Misi selesai. Kamu dapat membuka detail misi untuk replay yang aman tanpa hadiah ganda." : "Selesaikan objective wajib di dunia distrik ini untuk membuka keputusan kota."}
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardContent>
              <h2 className="font-display text-xl font-bold text-ink">Hasil belajar</h2>
              <ul className="mt-3 list-disc space-y-1.5 pl-5 font-body text-sm leading-relaxed text-muted">
                {(definition.guidance?.briefing.outcomes ?? []).map((outcome) => <li key={outcome}>{outcome}</li>)}
              </ul>
              <p className="mt-4 rounded-control bg-cream p-3 font-body text-sm leading-relaxed text-ink">{config.learningPreview}</p>
              <p className="mt-3 font-body text-sm leading-relaxed text-muted">{config.decisionPreview}</p>
            </CardContent>
          </Card>

          <Card>
            <CardContent>
              <h2 className="font-display text-xl font-bold text-ink">Navigasi petualangan</h2>
              <p className="mt-2 font-body text-sm leading-relaxed text-muted">Urutan tetap linear: Sungai → Pasar → Pendidikan → Hijau → Energi → Waste. Halaman ini hanya menampilkan misi {district.name}.</p>
              <div className="mt-4 grid gap-2">
                <SecondaryButton variant="outline" onClick={() => navigate("mission-select")}>Enam Bab Petualangan</SecondaryButton>
                <SecondaryButton variant="outline" onClick={() => navigate("world-map")}>Kembali ke Peta Dunia</SecondaryButton>
              </div>
            </CardContent>
          </Card>
        </div>
      </section>
    </main>
  );
}
