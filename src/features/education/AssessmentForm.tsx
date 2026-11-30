import { useId, useMemo, useState, type ReactNode } from "react";
import { PrimaryButton } from "@/components/ui/PrimaryButton";
import { SecondaryButton } from "@/components/ui/SecondaryButton";
import {
  buildAnswerFeedback,
  evaluateAssessment,
  type AssessmentAnswers,
  type AssessmentDefinition,
  type AssessmentResult,
} from "@/engine/assessment";
import { useGameStore } from "@/stores/gameStore";

interface AssessmentFormProps {
  definition: AssessmentDefinition;
  /** Called after the attempt is persisted and the player continues. */
  onContinue: () => void;
  continueLabel: string;
  /** Optional secondary action, e.g. returning to the menu. */
  onCancel?: () => void;
  cancelLabel?: string;
}

function formatTimestamp(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleString("id-ID", { dateStyle: "medium", timeStyle: "short" });
}

/**
 * Shared pre-test/post-test form (Phase 5).
 *
 * - Every question must be answered before submitting, so the score denominator
 *   matches what the learner actually saw.
 * - The score is computed from real answers by the deterministic engine; nothing
 *   is invented client-side.
 * - After submitting, each item reveals why the answer was right/wrong, the
 *   concept explanation, the related module, and a traceable source.
 * - An existing attempt is shown as a completed, read-only result so pre/post
 *   gain cannot be gamed by retaking the pre-test after learning.
 */
export function AssessmentForm({
  definition,
  onContinue,
  continueLabel,
  onCancel,
  cancelLabel = "Kembali",
}: AssessmentFormProps): ReactNode {
  const formId = useId();
  const existing = useGameStore((state) => state.assessments[definition.phase]);
  const submitAssessment = useGameStore((state) => state.submitAssessment);
  const [answers, setAnswers] = useState<AssessmentAnswers>(existing?.answers ?? {});
  const [result, setResult] = useState<AssessmentResult | null>(
    existing ? evaluateAssessment(definition, existing.answers) : null,
  );

  const answeredCount = Object.keys(answers).length;
  const allAnswered = definition.questions.every((question) => Boolean(answers[question.id]));

  const themes = useMemo(() => {
    const grouped = new Map<string, typeof definition.questions>();
    for (const question of definition.questions) {
      const bucket = grouped.get(question.theme) ?? [];
      bucket.push(question);
      grouped.set(question.theme, bucket);
    }
    return Array.from(grouped.entries());
  }, [definition]);

  const handleSubmit = (): void => {
    if (!allAnswered) return;
    const attempt = submitAssessment(definition.phase, answers);
    setResult(evaluateAssessment(definition, attempt.answers));
  };

  if (result) {
    return (
      <main className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
        <p className="font-body text-xs font-bold uppercase tracking-wide text-leaf">
          {definition.phase === "pre" ? "Pre-Test" : "Post-Test"}
        </p>
        <h1 className="mt-1 font-display text-3xl font-bold text-ink">{definition.title}</h1>

        <section
          className="mt-6 rounded-card border border-border bg-paper p-5"
          aria-live="polite"
          aria-labelledby={`${formId}-score`}
        >
          <h2 id={`${formId}-score`} className="font-display text-xl font-bold text-ink">Hasil</h2>
          <p className="mt-2 font-display text-5xl font-bold text-forest">
            {result.score}<span className="font-body text-lg text-muted">/100</span>
          </p>
          <p className="mt-1 font-body text-sm text-ink">
            {result.correct} benar · {result.total - result.correct} salah · kategori {result.category}
          </p>
          <p className="mt-2 font-body text-xs text-muted">
            Skor dihitung dari {result.total} pertanyaan yang kamu jawab. Ini assessment internal
            ECOQUEST, bukan sertifikasi atau pengukuran resmi.
          </p>
        </section>

        <ol className="mt-6 space-y-4">
          {result.perQuestion.map((question, index) => {
            const feedback = buildAnswerFeedback(question);
            const selected = question.selectedOptionId
              ? definition.questions[index].options.find((option) => option.id === question.selectedOptionId)?.label
              : null;
            const correctLabel = definition.questions[index].options.find(
              (option) => option.id === question.correctOptionId,
            )?.label;
            return (
              <li key={question.questionId} className="rounded-card border border-border bg-paper p-4">
                <p className="font-body text-xs font-bold uppercase tracking-wide text-muted">
                  Pertanyaan {index + 1}
                </p>
                <p className="mt-1 font-body text-sm font-semibold text-ink">{question.prompt}</p>
                <p
                  className={`mt-2 inline-block rounded-badge px-2 py-0.5 font-body text-xs font-bold ${
                    question.correct ? "bg-mint text-forest" : "bg-red-100 text-red-800"
                  }`}
                >
                  {feedback.verdict}
                </p>
                <p className="mt-2 font-body text-sm text-ink">
                  <b>Jawabanmu:</b> {selected ?? "Belum dijawab"}
                </p>
                {!question.correct ? (
                  <p className="mt-1 font-body text-sm text-ink">
                    <b>Jawaban tepat:</b> {correctLabel}
                  </p>
                ) : null}
                <p className="mt-2 font-body text-sm text-muted">{feedback.body}</p>
                <p className="mt-1 font-body text-xs text-muted">{feedback.explanation}</p>
                {question.learningId ? (
                  <p className="mt-1 font-body text-xs text-muted">
                    Materi terkait: <code>{question.learningId}</code>
                  </p>
                ) : null}
                {feedback.source ? (
                  <p className="mt-1 font-body text-xs">
                    <a
                      className="font-semibold text-forest underline"
                      href={feedback.source.url}
                      target="_blank"
                      rel="noreferrer noopener"
                    >
                      Sumber: {feedback.source.label}
                    </a>
                  </p>
                ) : null}
              </li>
            );
          })}
        </ol>

        <div className="mt-6 flex flex-wrap items-center justify-end gap-3">
          {onCancel ? (
            <SecondaryButton variant="outline" onClick={onCancel}>{cancelLabel}</SecondaryButton>
          ) : null}
          <PrimaryButton onClick={onContinue}>{continueLabel}</PrimaryButton>
        </div>
        {existing ? (
          <p className="mt-3 font-body text-xs text-muted">
            Percobaan disimpan {formatTimestamp(existing.completedAt)}. Pre-test dan post-test
            masing-masing hanya diambil satu kali agar perbandingan skor tetap jujur.
          </p>
        ) : null}
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <p className="font-body text-xs font-bold uppercase tracking-wide text-leaf">
        {definition.phase === "pre" ? "Pre-Test" : "Post-Test"}
      </p>
      <h1 className="mt-1 font-display text-3xl font-bold text-ink">{definition.title}</h1>
      <p className="mt-2 font-body text-sm text-muted">{definition.instructions}</p>

      <form
        className="mt-6 space-y-6"
        onSubmit={(event) => {
          event.preventDefault();
          handleSubmit();
        }}
      >
        {themes.map(([theme, questions]) => (
          <fieldset key={theme} className="rounded-card border border-border bg-paper p-4">
            <legend className="px-1 font-body text-xs font-bold uppercase tracking-wide text-leaf">
              {questions[0].theme === "air"
                ? "Air bersih"
                : questions[0].theme === "sampah"
                  ? "Sampah & konsumsi"
                  : questions[0].theme === "energi"
                    ? "Energi"
                    : "Pemetaan SDGs"}
            </legend>
            <div className="mt-2 space-y-4">
              {questions.map((question) => (
                <div key={question.id}>
                  <p className="font-body text-sm font-semibold text-ink">{question.prompt}</p>
                  <div className="mt-2 space-y-1.5">
                    {question.options.map((option) => (
                      <label
                        key={option.id}
                        className="flex cursor-pointer items-start gap-2 rounded-control border border-border px-3 py-2 font-body text-sm text-ink hover:bg-mint focus-within:outline-3 focus-within:outline-forest"
                      >
                        <input
                          type="radio"
                          name={question.id}
                          value={option.id}
                          checked={answers[question.id] === option.id}
                          onChange={() =>
                            setAnswers((current) => ({ ...current, [question.id]: option.id }))
                          }
                        />
                        <span>{option.label}</span>
                      </label>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </fieldset>
        ))}

        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="font-body text-sm text-muted" aria-live="polite">
            {answeredCount}/{definition.questions.length} pertanyaan dijawab
          </p>
          <div className="flex items-center gap-3">
            {onCancel ? (
              <SecondaryButton variant="outline" type="button" onClick={onCancel}>{cancelLabel}</SecondaryButton>
            ) : null}
            <PrimaryButton type="submit" disabled={!allAnswered}>
              Kumpulkan Jawaban
            </PrimaryButton>
          </div>
        </div>
        <p className="font-body text-xs text-muted">
          Skor dihitung dari jawaban aktual. Tidak ada nilai rapor dan tidak ada data pribadi yang
          dikumpulkan; jawaban hanya tersimpan di browser ini.
        </p>
      </form>
    </main>
  );
}