import { useEffect, useRef } from "react";
import { EcoMascot } from "@/components/ui/EcoMascot";
import { PrimaryButton } from "@/components/ui/PrimaryButton";
import { SecondaryButton } from "@/components/ui/SecondaryButton";
import { gameBridge } from "@/game/bridge/eventBridge";
import { GAME_EVENTS } from "@/game/bridge/events";
import { useAppStore } from "@/stores/appStore";
import { useGameStore } from "@/stores/gameStore";
import { getNpcReactionsForDecision } from "@/data/npcReactions";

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
  "clue-waste": {
    title: "Sampah di tepi sungai",
    body: "Sampah yang terbawa hujan dapat menyumbat saluran dan masuk ke sungai. Pemilahan, tempat penampungan, dan aksi warga membantu mencegahnya.",
    fact: "Solusi yang kuat tidak hanya membersihkan akibatnya. Solusi juga mengurangi sampah sejak dari sumbernya.",
  },
  "eco-companion": {
    title: "Petunjuk dari ECO",
    body: "Amati hubungan antara rumah, saluran air, sampah, dan sungai. Satu masalah lingkungan sering membutuhkan tindakan bersama dari banyak pihak.",
    fact: "Cari dua petunjuk lagi untuk memahami masalah dari beberapa sudut pandang.",
  },
};

/** React-owned learning overlay. Opening it pauses Phaser; closing resumes it. */
export function LearningPanel() {
  const panel = useAppStore((s) => s.activePanel);
  const closePanel = useAppStore((s) => s.closePanel);
  const setPaused = useAppStore((s) => s.setPaused);
  const learningObjectId = useAppStore((s) => s.learningObjectId);
  const completeLearning = useGameStore((s) => s.completeLearning);
  const panelRef = useRef<HTMLElement>(null);

  useEffect(() => {
    if (panel !== "learning") return;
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

  if (panel !== "learning") return null;
  const objectId = learningObjectId ?? "knowledge-eco";
  const lesson = LESSONS[objectId] ?? LESSONS["knowledge-eco"];

  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-ink/50 p-3 sm:p-6" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) closePanel(); }}>
      <section ref={panelRef} tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby="learning-title" className="max-h-[90dvh] w-full max-w-2xl overflow-y-auto rounded-card border border-border bg-paper p-5 shadow-2xl sm:p-8">
        <div className="flex items-start gap-4"><EcoMascot size={64} mood="hint"/><div className="min-w-0 flex-1"><p className="font-body text-sm font-bold text-leaf">PANEL BELAJAR · MISI 01</p><h2 id="learning-title" className="font-display text-2xl font-bold text-ink sm:text-3xl">{lesson.title}</h2></div><button type="button" onClick={closePanel} aria-label="Tutup panel belajar" className="grid h-11 w-11 shrink-0 place-items-center rounded-control border border-border text-xl text-muted hover:bg-mint focus-visible:outline-3 focus-visible:outline-forest">×</button></div>
        <p className="mt-6 font-body leading-relaxed text-ink">{lesson.body}</p>
        <div className="mt-5 rounded-control border border-water/20 bg-water/10 p-4"><p className="font-body text-sm font-bold text-ink">Tahukah kamu?</p><p className="mt-1 font-body text-sm text-ink">{lesson.fact}</p></div>
        <p className="mt-4 font-body text-xs text-muted">Materi memakai konteks dunia fiktif ECOQUEST. Nilai dampak dalam game adalah simulasi pembelajaran.</p>
        <div className="mt-6 flex flex-wrap justify-end gap-3"><SecondaryButton variant="outline" onClick={closePanel}>Tutup & Lanjutkan</SecondaryButton><PrimaryButton onClick={() => { completeLearning(objectId); closePanel(); }}>Saya Mengerti</PrimaryButton></div>
      </section>
    </div>
  );
}

const DIALOGUES: Record<string, { speaker: string; title: string; body: string; action: string }> = {
  "Bu Sari (warga sungai)": {
    speaker: "BU SARI",
    title: "Sungai adalah bagian dari hidup warga",
    body: "Saat hujan deras, sampah dari selokan mudah terbawa ke sungai. Kami butuh cara yang bisa dilakukan bersama, bukan hanya bersih-bersih sesaat.",
    action: "Cari saluran air dan bukti sampah untuk memahami sumber masalah.",
  },
  "Posko aksi warga": {
    speaker: "WARGA SUNGAI",
    title: "Aksi bersama dimulai dari informasi",
    body: "Kami ingin memilah sampah dan menjaga saluran, tetapi perlu tahu titik mana yang paling bermasalah.",
    action: "Catat temuanmu, lalu kembali ketika siap membandingkan solusi.",
  },
};

/** React-owned dialogue overlay for Bu Sari and community interactions. */
export function DialoguePanel() {
  const panel = useAppStore((s) => s.activePanel);
  const closePanel = useAppStore((s) => s.closePanel);
  const setPaused = useAppStore((s) => s.setPaused);
  const lastEvent = useAppStore((s) => s.lastGameEvent);
  const selectedMissionId = useAppStore((s) => s.selectedMissionId);
  const appliedDecisionIds = useGameStore(
    (s) => (selectedMissionId ? s.progression.missions[selectedMissionId]?.appliedDecisionIds : undefined) ?? [],
  );
  const panelRef = useRef<HTMLElement>(null);

  useEffect(() => {
    if (panel !== "dialogue") return;
    const frame = requestAnimationFrame(() => panelRef.current?.focus());
    gameBridge.emit(GAME_EVENTS.PAUSE_GAME, { reason: "dialogue-open" });
    setPaused(true);
    return () => {
      cancelAnimationFrame(frame);
      gameBridge.emit(GAME_EVENTS.RESUME_GAME, { reason: "dialogue-close" });
      setPaused(false);
    };
  }, [panel, setPaused]);

  if (panel !== "dialogue") return null;
  const label = lastEvent?.split("— ")[1] ?? "Bu Sari (warga sungai)";
  const dialogue = DIALOGUES[label] ?? DIALOGUES["Bu Sari (warga sungai)"];
  const npcId = label.startsWith("Bu Sari") ? "bu-sari" : label.startsWith("Posko") ? "warga-sungai" : null;
  const reactions = npcId
    ? appliedDecisionIds.flatMap((decisionId) => getNpcReactionsForDecision(decisionId).filter((reaction) => reaction.npcId === npcId))
    : [];

  return (
    <div className="fixed inset-0 z-50 grid place-items-end bg-ink/45 p-3 sm:place-items-center sm:p-6" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) closePanel(); }}>
      <section ref={panelRef} tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby="dialogue-title" className="w-full max-w-2xl rounded-card border border-border bg-paper p-5 shadow-2xl sm:p-8">
        <div className="flex gap-4"><div className="grid h-16 w-16 shrink-0 place-items-center rounded-full bg-[#f4d3bb] text-3xl shadow-inner">👩</div><div><p className="font-body text-sm font-extrabold tracking-[0.12em] text-leaf">{dialogue.speaker}</p><h2 id="dialogue-title" className="font-display text-2xl font-bold text-ink sm:text-3xl">{dialogue.title}</h2></div></div>
        <p className="mt-5 font-body text-lg leading-relaxed text-ink">{dialogue.body}</p>
        {reactions.map((reaction) => (
          <aside key={reaction.id} className="mt-3 rounded-control border border-leaf/25 bg-mint p-3" aria-label="Reaksi warga">
            <p className="font-body text-xs font-bold uppercase tracking-wide text-forest">Reaksi warga</p>
            <p className="mt-1 font-body text-sm leading-relaxed text-ink">{reaction.text}</p>
          </aside>
        ))}
        <p className="mt-4 rounded-control border border-leaf/20 bg-mint p-4 font-body text-sm font-semibold text-forest">{dialogue.action}</p>
        <div className="mt-6 flex justify-end"><PrimaryButton onClick={closePanel}>Lanjut menjelajah <span aria-hidden="true">→</span></PrimaryButton></div>
      </section>
    </div>
  );
}