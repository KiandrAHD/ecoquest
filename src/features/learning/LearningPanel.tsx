import { useEffect, useRef } from "react";
import { EcoMascot } from "@/components/ui/EcoMascot";
import { PrimaryButton } from "@/components/ui/PrimaryButton";
import { SecondaryButton } from "@/components/ui/SecondaryButton";
import { gameBridge } from "@/game/bridge/eventBridge";
import { GAME_EVENTS } from "@/game/bridge/events";
import { useAppStore } from "@/stores/appStore";

const LESSONS: Record<string, { title: string; body: string; fact: string }> = {
  "knowledge-eco": {
    title: "Air bersih dan pengolahan limbah",
    body: "Air limbah dari rumah tangga perlu dikelola sebelum kembali ke lingkungan. Mengurangi pencemaran dari sumbernya membantu menjaga kualitas air.",
    fact: "Membersihkan sungai mengatasi sampah yang sudah ada, tetapi pencegahan dan pengolahan limbah membantu menangani sumber masalah.",
  },
  "clue-drain": {
    title: "Periksa saluran air",
    body: "Saluran air dapat membawa berbagai material menuju sungai. Menemukan sumber masalah membantu warga menentukan tindakan yang lebih sesuai.",
    fact: "Dalam ECOQUEST, dampak yang terlihat adalah nilai simulasi game, bukan hasil pengukuran kualitas air nyata.",
  },
};

export function LearningPanel() {
  const panel = useAppStore((s) => s.activePanel);
  const closePanel = useAppStore((s) => s.closePanel);
  const setPaused = useAppStore((s) => s.setPaused);
  const lastEvent = useAppStore((s) => s.lastGameEvent);
  const panelRef = useRef<HTMLElement>(null);

  useEffect(() => {
    if (!panel) return;
    const previouslyFocused = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const frame = requestAnimationFrame(() => panelRef.current?.focus());
    gameBridge.emit(GAME_EVENTS.PAUSE_GAME, { reason: "learning-panel-open" });
    setPaused(true);
    return () => {
      cancelAnimationFrame(frame);
      gameBridge.emit(GAME_EVENTS.RESUME_GAME, { reason: "learning-panel-close" });
      setPaused(false);
      previouslyFocused?.focus();
    };
  }, [panel, setPaused]);

  if (!panel) return null;
  const objectId = lastEvent?.split("— ")[1]?.split(" (")[0] ?? "knowledge-eco";
  const lesson = LESSONS[objectId] ?? LESSONS["knowledge-eco"];

  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-ink/50 p-3 sm:p-6" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) closePanel(); }}>
      <section ref={panelRef} tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby="learning-title" className="max-h-[90dvh] w-full max-w-2xl overflow-y-auto rounded-card border border-border bg-paper p-5 shadow-2xl sm:p-8">
        <div className="flex items-start gap-4"><EcoMascot size={64} mood="hint"/><div className="min-w-0 flex-1"><p className="font-body text-sm font-bold text-leaf">PANEL BELAJAR · PROTOTIPE</p><h2 id="learning-title" className="font-display text-2xl font-bold text-ink sm:text-3xl">{lesson.title}</h2></div><button type="button" onClick={closePanel} aria-label="Tutup panel belajar" className="grid h-11 w-11 shrink-0 place-items-center rounded-control border border-border text-xl text-muted hover:bg-mint focus-visible:outline-3 focus-visible:outline-forest">×</button></div>
        <p className="mt-6 font-body leading-relaxed text-ink">{lesson.body}</p>
        <div className="mt-5 rounded-control border border-water/20 bg-water/10 p-4"><p className="font-body text-sm font-bold text-ink">Tahukah kamu?</p><p className="mt-1 font-body text-sm text-ink">{lesson.fact}</p></div>
        <p className="mt-4 font-body text-xs text-muted">Materi edukasi final dan sumber rujukan akan ditambahkan setelah content review. Prototipe ini memakai ringkasan placeholder.</p>
        <div className="mt-6 flex flex-wrap justify-end gap-3"><SecondaryButton variant="outline" onClick={closePanel}>Tutup & Lanjutkan</SecondaryButton><PrimaryButton onClick={closePanel}>Saya Mengerti</PrimaryButton></div>
      </section>
    </div>
  );
}
