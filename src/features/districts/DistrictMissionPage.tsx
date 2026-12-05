import type { CSSProperties } from "react";
import { Badge } from "@/components/ui/Badge";
import { Card, CardContent, CardDescription, CardTitle } from "@/components/ui/Card";
import { PrimaryButton } from "@/components/ui/PrimaryButton";
import { SecondaryButton } from "@/components/ui/SecondaryButton";
import { getDistrictById, getDistrictStatus, missionBelongsToDistrict } from "@/data/districts";
import { getMission } from "@/data/missions";
import { getDecisionDefinition, getMissionDefinition, MISSION_COMPLETE_REWARD } from "@/data/missionDefinitions";
import { useAppStore } from "@/stores/appStore";
import { useGameStore } from "@/stores/gameStore";
import { DISTRICT_PAGE_CONFIG } from "@/features/districts/districtPageConfig";
import { DistrictStoryPanel } from "@/features/districts/DistrictStoryPanel";
import type { DistrictId, MissionId } from "@/types";

/** District-specific mission page. It never renders another district's mission. */
export function DistrictMissionPage() {
  const navigate = useAppStore((state) => state.navigate);
  const selectMission = useAppStore((state) => state.selectMission);
  const selectedDistrictId = useAppStore((state) => state.selectedDistrictId);
  const selectedMissionId = useAppStore((state) => state.selectedMissionId);
  const progression = useGameStore((state) => state.progression);
  const startMission = useGameStore((state) => state.startMission);
  const replayMission = useGameStore((state) => state.replayMission);
  const decisionHistory = useGameStore((state) => state.decisionHistory);
  const preTestDone = useGameStore((state) => state.assessments.pre !== null);

  const districtId = (selectedDistrictId ?? "river") as DistrictId;
  const district = getDistrictById(districtId) ?? getDistrictById("river")!;
  const missionId = district.missionId as MissionId;
  const mission = getMission(missionId)!;
  const definition = getMissionDefinition(missionId)!;
  const config = DISTRICT_PAGE_CONFIG[district.id];
  const status = getDistrictStatus(district, progression);
  const progress = progression.missions[missionId];
  const briefing = definition.guidance?.briefing;
  const estimatedSections = briefing?.steps.length ?? definition.objectives.length;
  const inconsistent = selectedMissionId !== null && !missionBelongsToDistrict(district.id, selectedMissionId);
  const locked = status === "locked" || inconsistent;
  const completed = status === "completed";
  const active = status === "active";
  const latestDecision = [...decisionHistory]
    .reverse()
    .find((entry) => definition.decisions.some((decision) => decision.id === entry.decisionId));

  const startOrContinue = (): void => {
    selectMission(missionId);
    if (!preTestDone && !completed) {
      navigate("pre-test");
      return;
    }
    if (completed) replayMission(missionId);
    else startMission(missionId);
    navigate("game-prototype");
  };

  return (
    <main
      className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:py-10"
      style={{ "--district-accent": district.accent } as CSSProperties}
    >
      <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-2 font-body text-sm font-bold">
        <button type="button" className="text-forest focus-visible:outline-3 focus-visible:outline-forest" onClick={() => navigate("world-map")}>Peta Dunia</button>
        <span aria-hidden="true" className="text-muted">/</span>
        <button type="button" className="text-forest focus-visible:outline-3 focus-visible:outline-forest" onClick={() => navigate("district-detail")}>{district.name}</button>
        <span aria-hidden="true" className="text-muted">/</span>
        <span aria-current="page" className="text-ink">Misi {mission.titleIndonesia}</span>
      </nav>

      <section className="mt-6 overflow-hidden rounded-card border border-border bg-paper shadow-sm">
        <div className="h-2" style={{ backgroundColor: mission.accent }} />
        <div className="p-6 sm:p-8">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="font-body text-xs font-extrabold tracking-[0.14em] text-leaf">BAB {config.chapter} · MISI DISTRIK {district.name.replace("Distrik ", "").toUpperCase()}</p>
              <h1 className="mt-2 font-display text-4xl font-bold text-ink sm:text-5xl">{mission.titleIndonesia}</h1>
              <p className="mt-2 font-body text-lg font-semibold" style={{ color: mission.accent }}>{mission.title}</p>
            </div>
            <Badge status={status} />
          </div>
          <p className="mt-4 max-w-3xl font-body leading-relaxed text-muted">{mission.tagline} {mission.summary}</p>

          <div className="mt-6 grid gap-3 sm:grid-cols-3">
            <div className="rounded-control bg-mint p-4">
              <p className="font-body text-xs font-bold text-muted">Perkiraan bagian misi</p>
              <p className="mt-1 font-display text-2xl font-bold text-forest">{estimatedSections} tahap</p>
            </div>
            <div className="rounded-control bg-mint p-4">
              <p className="font-body text-xs font-bold text-muted">Hadiah penyelesaian</p>
              <p className="mt-1 font-display text-2xl font-bold text-forest">{completed ? "Sudah diterima" : `+${MISSION_COMPLETE_REWARD} Eco Coins`}</p>
            </div>
            <div className="rounded-control bg-mint p-4">
              <p className="font-body text-xs font-bold text-muted">Dunia gameplay</p>
              <p className="mt-1 font-body text-sm font-bold leading-relaxed text-forest">{config.environment}</p>
            </div>
          </div>
        </div>
      </section>

      <div className="mt-6">
        <DistrictStoryPanel config={config} />
      </div>

      <section className="mt-6 grid gap-5 lg:grid-cols-[1.15fr_.85fr]" aria-label="Briefing dan objective misi">
        <Card>
          <CardContent>
            <p className="font-body text-xs font-extrabold tracking-[0.12em] text-leaf">BRIEFING MISI</p>
            <CardTitle className="mt-2">Latar belakang & tujuan</CardTitle>
            <CardDescription>{briefing?.background ?? config.story}</CardDescription>
            <p className="mt-4 font-body leading-relaxed text-ink"><b>Tujuan:</b> {briefing?.goal ?? config.challenge}</p>

            <h3 className="mt-6 font-display text-xl font-bold text-ink">Gameplay overview</h3>
            <p className="mt-2 font-body leading-relaxed text-muted">{config.gameplay}</p>
            <ol className="mt-3 grid gap-2">
              {(briefing?.steps ?? []).map((step, index) => (
                <li key={step} className="flex gap-3 rounded-control border border-border bg-cream px-3 py-2 font-body text-sm text-ink">
                  <span className="font-display font-bold text-forest">0{index + 1}</span><span>{step}</span>
                </li>
              ))}
            </ol>

            <h3 className="mt-6 font-display text-xl font-bold text-ink">Objective</h3>
            <ul className="mt-3 grid gap-2">
              {definition.objectives.map((objective) => {
                const objectiveStatus = progress?.objectives[objective.id] ?? "not-started";
                const done = objectiveStatus === "completed";
                return (
                  <li key={objective.id} className="flex items-center gap-3 rounded-control border border-border bg-paper px-3 py-2 font-body text-sm">
                    <span aria-hidden="true" className={done ? "text-leaf" : "text-muted"}>{done ? "✓" : "○"}</span>
                    <span className="flex-1 text-ink">{objective.title}</span>
                    <span className="rounded-badge bg-cream px-2 py-0.5 text-xs font-bold text-muted">{objective.required ? "Wajib" : "Opsional"} · {objectiveStatus}</span>
                  </li>
                );
              })}
            </ul>

            {latestDecision ? (
              <p className="mt-5 rounded-control border border-leaf/30 bg-mint p-3 font-body text-sm text-forest">
                Konsekuensi sebelumnya: <b>{getDecisionDefinition(latestDecision.decisionId)?.title ?? latestDecision.title}</b> tetap tercatat di kota.
              </p>
            ) : null}
          </CardContent>
        </Card>

        <div className="grid content-start gap-5">
          <Card>
            <CardContent>
              <h2 className="font-display text-xl font-bold text-ink">Hasil belajar</h2>
              <ul className="mt-3 list-disc space-y-1.5 pl-5 font-body text-sm leading-relaxed text-muted">
                {(briefing?.outcomes ?? []).map((outcome) => <li key={outcome}>{outcome}</li>)}
              </ul>
              <div className="mt-4 flex flex-wrap gap-1.5">
                {(briefing?.sdg ?? mission.sdgTargets).map((target) => (
                  <span key={target} className="rounded-badge border border-border bg-cream px-2.5 py-1 font-body text-xs font-bold text-ink">{target}</span>
                ))}
              </div>
              <p className="mt-4 rounded-control bg-cream p-3 font-body text-sm leading-relaxed text-ink">{config.learningPreview}</p>
            </CardContent>
          </Card>

          <Card>
            <CardContent>
              <h2 className="font-display text-xl font-bold text-ink">Keputusan & refleksi</h2>
              <p className="mt-2 font-body text-sm leading-relaxed text-muted">{config.decisionPreview}</p>
              <p className="mt-3 rounded-control border border-border bg-paper p-3 font-body text-sm text-ink"><b>Refleksi:</b> {config.reflectionPrompt}</p>

              {locked ? (
                <p className="mt-4 rounded-control border border-market/30 bg-yellow-soft p-3 font-body text-sm text-ink">
                  {inconsistent ? "Pilihan misi tidak cocok dengan distrik yang dipilih. Kembali ke peta, lalu pilih distrik yang benar." : "Misi ini masih terkunci. Selesaikan misi sebelumnya untuk membuka distrik ini."}
                </p>
              ) : (
                <PrimaryButton className="mt-5 w-full" onClick={startOrContinue}>
                  {completed ? "Putar Ulang Misi" : active ? "Lanjutkan Misi" : "Mulai Misi"} <span aria-hidden="true">→</span>
                </PrimaryButton>
              )}
              {completed ? <p className="mt-3 font-body text-xs leading-relaxed text-muted">Replay aman: objective dan mini-game dijalankan ulang, tetapi Eco Coins, indikator kota, ledger penyelesaian, dan efek permanen tidak digandakan.</p> : null}

              <div className="mt-4 grid gap-2">
                <SecondaryButton variant="outline" onClick={() => navigate("district-detail")}>Kembali ke Detail Distrik</SecondaryButton>
                <SecondaryButton variant="outline" onClick={() => navigate("mission-select")}>Lihat Enam Bab Petualangan</SecondaryButton>
              </div>
            </CardContent>
          </Card>
        </div>
      </section>
    </main>
  );
}
