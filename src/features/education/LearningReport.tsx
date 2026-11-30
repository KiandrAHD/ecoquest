import { useMemo, type ReactNode } from "react";
import { PrimaryButton } from "@/components/ui/PrimaryButton";
import { SecondaryButton } from "@/components/ui/SecondaryButton";
import { useAppStore } from "@/stores/appStore";
import { useGameStore } from "@/stores/gameStore";
import { PRE_TEST, POST_TEST } from "@/data/assessment";
import { MISSION_DEFINITIONS } from "@/data/missionDefinitions";
import { MISSIONS } from "@/data/missions";
import { getLesson } from "@/data/learningContent";
import { compareAssessments, evaluateAssessment } from "@/engine/assessment";

function formatPercent(value: number | null): string {
  return value === null ? "Belum dikerjakan" : `${value}/100`;
}

function formatGain(gain: number | null): string {
  if (gain === null) return "Belum bisa dibandingkan";
  return `${gain >= 0 ? "+" : ""}${gain} poin persentase`;
}

function outcomeLabel(outcomeId: string): string {
  const labels: Record<string, string> = {
    "LO-01": "Mengidentifikasi tantangan keberlanjutan (air, sampah, energi)",
    "LO-02": "Menjelaskan hubungan aktivitas manusia dan dampak lingkungan",
    "LO-03": "Membandingkan pilihan solusi dengan keterbatasan sumber daya",
    "LO-04": "Menjelaskan konsep pengolahan limbah, pengurangan sampah, energi",
    "LO-05": "Menghubungkan topik dengan target SDGs terkait",
    "LO-06": "Merefleksikan hasil keputusan dan tindakan sehari-hari",
  };
  return labels[outcomeId] ?? outcomeId;
}

/**
 * Learning Report (Phase 5).
 *
 * Reports only persisted, real data: pre/post attempts, mini-game best scores,
 * applied decisions, learning modules, and reflections. Missing data is shown as
 * "Belum dikerjakan"; a learning gain is shown only when both attempts exist. The
 * report never claims the game alone caused an improvement.
 */
export function LearningReport(): ReactNode {
  const navigate = useAppStore((state) => state.navigate);
  const assessments = useGameStore((state) => state.assessments);
  const learning = useGameStore((state) => state.learning);
  const miniGames = useGameStore((state) => state.miniGames);
  const decisionHistory = useGameStore((state) => state.decisionHistory);
  const reflections = useGameStore((state) => state.reflections);
  const progression = useGameStore((state) => state.progression);

  const pre = assessments.pre;
  const post = assessments.post;

  const comparison = useMemo(
    () => compareAssessments(pre, post, PRE_TEST, POST_TEST),
    [pre, post],
  );

  const preResult = useMemo(() => (pre ? evaluateAssessment(PRE_TEST, pre.answers) : null), [pre]);
  const postResult = useMemo(() => (post ? evaluateAssessment(POST_TEST, post.answers) : null), [post]);

  const completedModules = learning.completedIds
    .map((id) => ({ id, lesson: getLesson(id) }))
    .filter((entry) => entry.lesson !== null);

  const decisions = decisionHistory;

  const recommendations: string[] = [];
  if (!pre || !post) {
    recommendations.push(
      "Selesaikan pre-test dan post-test agar perbandingan skor dan rekomendasi belajar bisa dibuat.",
    );
  }
  for (const theme of comparison.byTheme) {
    if (theme.total === 0) continue;
    if (!post) break;
    const postCorrect = theme.postCorrect;
    if (postCorrect < theme.total) {
      recommendations.push(
        `Tinjau kembali materi ${theme.label.toLowerCase()} — ${postCorrect}/${theme.total} jawaban benar pada post-test.`,
      );
    }
  }
  if (comparison.gain !== null && comparison.gain <= 0) {
    recommendations.push(
      "Skor tidak meningkat pada percobaan ini. Baca ulang modul belajar dan mini-game, lalu diskusikan keputusan dengan alasanmu.",
    );
  }
  if (decisions.length === 0) {
    recommendations.push("Terapkan setidaknya satu keputusan kota untuk melihat konsekuensinya di dunia.");
  }
  if (reflections.length === 0) {
    recommendations.push("Tulis refleksi misi di Jurnal Petualangan agar alasan keputusanmu tercatat.");
  }

  return (
    <main className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
      <p className="font-body text-xs font-bold uppercase tracking-wide text-leaf">Phase 5 · Education</p>
      <h1 className="mt-1 font-display text-4xl font-bold text-ink">Laporan Belajar</h1>
      <p className="mt-2 max-w-2xl font-body text-muted">
        Ringkasan data belajar yang benar-benar tersimpan di perangkat ini: hasil pre-test dan post-test,
        modul yang diselesaikan, mini-game, keputusan, dan refleksi.
      </p>

      <section aria-labelledby="report-score" className="mt-6 rounded-card border border-border bg-paper p-5">
        <h2 id="report-score" className="font-display text-2xl font-bold text-ink">Perbandingan Skor</h2>
        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          <div className="rounded-control bg-mint p-3">
            <p className="font-body text-xs font-bold uppercase text-muted">Pre-Test</p>
            <p className="font-display text-3xl font-bold text-forest">{formatPercent(comparison.preScore)}</p>
            {preResult ? (
              <p className="font-body text-xs text-muted">
                {preResult.correct} benar · {preResult.total - preResult.correct} salah
              </p>
            ) : (
              <p className="font-body text-xs text-muted">Belum dikerjakan</p>
            )}
          </div>
          <div className="rounded-control bg-mint p-3">
            <p className="font-body text-xs font-bold uppercase text-muted">Post-Test</p>
            <p className="font-display text-3xl font-bold text-forest">{formatPercent(comparison.postScore)}</p>
            {postResult ? (
              <p className="font-body text-xs text-muted">
                {postResult.correct} benar · {postResult.total - postResult.correct} salah
              </p>
            ) : (
              <p className="font-body text-xs text-muted">Belum dikerjakan</p>
            )}
          </div>
          <div className="rounded-control bg-yellow-soft p-3">
            <p className="font-body text-xs font-bold uppercase text-muted">Perubahan</p>
            <p className="font-display text-2xl font-bold text-ink">{formatGain(comparison.gain)}</p>
            <p className="font-body text-xs text-muted">
              {comparison.direction === "improved"
                ? "Meningkat"
                : comparison.direction === "declined"
                  ? "Menurun"
                  : comparison.direction === "unchanged"
                    ? "Tidak berubah"
                    : "Belum lengkap"}
            </p>
          </div>
        </div>
        <p className="mt-3 font-body text-xs text-muted">
          Learning gain dihitung sebagai skor post-test dikurangi skor pre-test (poin persentase). Angka
          ini tidak membuktikan bahwa game saja menyebabkan perubahan; faktor lain dapat ikut berpengaruh.
        </p>
      </section>

      <section aria-labelledby="report-theme" className="mt-6 rounded-card border border-border bg-paper p-5">
        <h2 id="report-theme" className="font-display text-2xl font-bold text-ink">Rincian per Tema</h2>
        <div className="mt-3 overflow-x-auto">
          <table className="w-full min-w-[28rem] border-collapse font-body text-sm">
            <thead>
              <tr className="text-left text-muted">
                <th className="border-b border-border py-2 pr-3">Tema</th>
                <th className="border-b border-border py-2 pr-3">Pre</th>
                <th className="border-b border-border py-2 pr-3">Post</th>
                <th className="border-b border-border py-2">Total</th>
              </tr>
            </thead>
            <tbody>
              {comparison.byTheme.map((theme) => (
                <tr key={theme.theme}>
                  <td className="border-b border-border py-2 pr-3 font-semibold text-ink">{theme.label}</td>
                  <td className="border-b border-border py-2 pr-3">{pre ? `${theme.preCorrect}/${theme.total}` : "—"}</td>
                  <td className="border-b border-border py-2 pr-3">{post ? `${theme.postCorrect}/${theme.total}` : "—"}</td>
                  <td className="border-b border-border py-2">{theme.total}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section aria-labelledby="report-outcomes" className="mt-6 rounded-card border border-border bg-paper p-5">
        <h2 id="report-outcomes" className="font-display text-2xl font-bold text-ink">Learning Outcomes</h2>
        <ul className="mt-3 space-y-2">
          {comparison.byOutcome.map((outcome) => (
            <li key={outcome.outcomeId} className="rounded-control border border-border p-3">
              <p className="font-body text-sm font-semibold text-ink">{outcome.outcomeId} · {outcomeLabel(outcome.outcomeId)}</p>
              <p className="font-body text-xs text-muted">
                Pre: {pre ? `${outcome.preCorrect}/${outcome.total}` : "Belum dikerjakan"} · Post:{" "}
                {post ? `${outcome.postCorrect}/${outcome.total}` : "Belum dikerjakan"}
              </p>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="report-progress" className="mt-6 grid gap-4 sm:grid-cols-2">
        <div className="rounded-card border border-border bg-paper p-5">
          <h2 id="report-progress" className="font-display text-xl font-bold text-ink">Modul Belajar Selesai</h2>
          {completedModules.length > 0 ? (
            <ul className="mt-2 space-y-1 font-body text-sm text-ink">
              {completedModules.map((entry) => (
                <li key={entry.id}>✓ {entry.lesson?.title}</li>
              ))}
            </ul>
          ) : (
            <p className="mt-2 font-body text-sm text-muted">Belum ada modul yang diselesaikan.</p>
          )}
        </div>

        <div className="rounded-card border border-border bg-paper p-5">
          <h2 className="font-display text-xl font-bold text-ink">Mini-Game</h2>
          {MISSION_DEFINITIONS.some((definition) => miniGames[definition.id]) ? (
            <ul className="mt-2 space-y-2 font-body text-sm text-ink">
              {MISSION_DEFINITIONS.map((definition) => {
                const result = miniGames[definition.id];
                if (!result) return null;
                return (
                  <li key={definition.id}>
                    Misi 0{definition.number}: skor terbaik {result.bestScore}/100 ·{" "}
                    {result.passed ? "lulus" : "belum lulus"} · {result.attempts} percobaan
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="mt-2 font-body text-sm text-muted">Belum ada mini-game yang dikerjakan.</p>
          )}
        </div>
      </section>

      <section aria-labelledby="report-decisions" className="mt-6 rounded-card border border-border bg-paper p-5">
        <h2 id="report-decisions" className="font-display text-xl font-bold text-ink">Keputusan & Refleksi</h2>
        {decisions.length > 0 ? (
          <ul className="mt-2 space-y-2 font-body text-sm text-ink">
            {decisions.map((decision) => (
              <li key={decision.id} className="rounded-control border border-border p-2">
                <b>{decision.title}</b> — {decision.summary}
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-2 font-body text-sm text-muted">Belum ada keputusan yang diterapkan.</p>
        )}

        <h3 className="mt-4 font-body text-sm font-bold text-ink">Refleksi ({reflections.length})</h3>
        {reflections.length > 0 ? (
          <ul className="mt-1 space-y-2">
            {reflections.map((entry) => {
              const mission = entry.missionId ? MISSIONS.find((item) => item.id === entry.missionId) : undefined;
              return (
                <li key={entry.id} className="rounded-control bg-cream/70 p-3">
                  <p className="font-body text-xs font-bold text-muted">
                    {mission ? `Misi 0${mission.number} · ${mission.titleIndonesia}` : "Umum"}
                  </p>
                  <p className="mt-1 font-body text-sm text-ink">{entry.text}</p>
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="mt-1 font-body text-sm text-muted">Belum ada refleksi.</p>
        )}
      </section>

      <section aria-labelledby="report-progress-missions" className="mt-6 rounded-card border border-border bg-paper p-5">
        <h2 id="report-progress-missions" className="font-display text-xl font-bold text-ink">Progres Misi</h2>
        <ul className="mt-2 space-y-1 font-body text-sm text-ink">
          {MISSION_DEFINITIONS.map((definition) => {
            const status = progression.missions[definition.id]?.status ?? "locked";
            return (
              <li key={definition.id}>
                Misi 0{definition.number} · {definition.id}: <b>{status}</b>
              </li>
            );
          })}
        </ul>
      </section>

      <section aria-labelledby="report-sdg" className="mt-6 rounded-card border border-border bg-paper p-5">
        <h2 id="report-sdg" className="font-display text-xl font-bold text-ink">Pemetaan SDGs</h2>
        <p className="mt-1 font-body text-xs text-muted">
          Hubungan berikut adalah pemetaan konten edukasi, bukan klaim bahwa ECOQUEST mengukur pencapaian
          resmi SDGs.
        </p>
        <ul className="mt-2 space-y-2 font-body text-sm text-ink">
          {MISSIONS.map((mission) => (
            <li key={mission.id} className="rounded-control border border-border p-2">
              Misi 0{mission.number} · {mission.titleIndonesia}: {mission.sdgTargets.join(" · ")}
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="report-recommendations" className="mt-6 rounded-card border border-forest/30 bg-mint p-5">
        <h2 id="report-recommendations" className="font-display text-xl font-bold text-forest">
          Rekomendasi Belajar
        </h2>
        {recommendations.length > 0 ? (
          <ul className="mt-2 list-disc space-y-1 pl-5 font-body text-sm text-ink">
            {recommendations.map((item) => <li key={item}>{item}</li>)}
          </ul>
        ) : (
          <p className="mt-2 font-body text-sm text-ink">
            Semua tema sudah dijawab benar dan data belajar lengkap. Pertimbangkan mendiskusikan dampak
            keputusanmu dengan teman atau guru.
          </p>
        )}
      </section>

      <p className="mt-6 rounded-card border border-border bg-cream/70 p-4 font-body text-xs text-muted">
        <b>Disclaimer:</b> Skor pada laporan ini merupakan hasil assessment internal ECOQUEST, bukan
        sertifikasi, nilai resmi, atau pengukuran resmi Perserikatan Bangsa-Bangsa. Laporan disusun dari
        jawaban dan progres yang benar-benar tersimpan di browser ini.
      </p>

      <div className="mt-6 flex flex-wrap items-center justify-end gap-3">
        <SecondaryButton variant="outline" onClick={() => navigate("world-map")}>Peta Dunia</SecondaryButton>
        <PrimaryButton onClick={() => navigate("menu")}>Menu Utama</PrimaryButton>
      </div>
    </main>
  );
}