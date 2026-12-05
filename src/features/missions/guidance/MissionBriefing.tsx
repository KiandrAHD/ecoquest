import { useRef } from "react";
import { PrimaryButton } from "@/components/ui/PrimaryButton";
import { SecondaryButton } from "@/components/ui/SecondaryButton";
import { EcoMascot } from "@/components/ui/EcoMascot";
import { useDialogFocusTrap } from "@/features/game-ui/useDialogFocusTrap";
import type { MissionDefinition } from "@/domain/types";

interface MissionBriefingProps {
  mission: MissionDefinition;
  onStart: () => void;
  onHowToPlay: () => void;
  onSkip: () => void;
}

/** Briefing wajib sebelum gameplay; copy seluruhnya dari definition. */
export function MissionBriefing({ mission, onStart, onHowToPlay, onSkip }: MissionBriefingProps) {
  const briefing = mission.guidance?.briefing;
  const panelRef = useRef<HTMLElement>(null);
  useDialogFocusTrap(Boolean(briefing), panelRef);
  if (!briefing) return null;
  return (
    <div className="absolute inset-0 z-40 overflow-y-auto bg-ink/75 p-3 sm:p-8">
      <section ref={panelRef} tabIndex={-1} className="mx-auto my-4 max-w-3xl rounded-card border border-border bg-paper p-5 shadow-2xl sm:my-8 sm:p-8" role="dialog" aria-modal="true" aria-labelledby="mission-briefing-title">
        <div className="flex items-start gap-4"><EcoMascot size={72} mood="talk" /><div><p className="font-body text-xs font-extrabold tracking-[0.14em] text-leaf">BRIEFING · MISI 0{mission.number}</p><h2 id="mission-briefing-title" className="font-display text-3xl font-bold text-ink">{briefing.goal}</h2></div></div>
        <p className="mt-5 font-body leading-relaxed text-ink">{briefing.background}</p>
        <div className="mt-5 grid gap-4 sm:grid-cols-2"><section className="rounded-control bg-mint p-4"><h3 className="font-display font-bold text-ink">Yang akan kamu pelajari</h3><ul className="mt-2 list-disc space-y-1 pl-5 font-body text-sm text-ink">{briefing.outcomes.map((item) => <li key={item}>{item}</li>)}</ul></section><section className="rounded-control bg-cream/70 p-4"><h3 className="font-display font-bold text-ink">Langkah misi</h3><ol className="mt-2 list-decimal space-y-1 pl-5 font-body text-sm text-ink">{briefing.steps.map((item) => <li key={item}>{item}</li>)}</ol></section></div>
        <div className="mt-4 grid gap-3 sm:grid-cols-2"><section><h3 className="font-display font-bold text-ink">Tokoh</h3><ul className="mt-1 space-y-1 font-body text-sm text-muted">{briefing.npc.map((item) => <li key={item.name}><b className="text-ink">{item.name}</b> · {item.role}</li>)}</ul></section><section><h3 className="font-display font-bold text-ink">SDG</h3><p className="mt-1 font-body text-sm text-muted">{briefing.sdg.join(" · ")}</p></section></div>
        <div className="mt-7 flex flex-wrap justify-end gap-2"><SecondaryButton variant="outline" onClick={onSkip}>Lewati briefing</SecondaryButton><SecondaryButton variant="outline" onClick={onHowToPlay}>Lihat cara bermain</SecondaryButton><PrimaryButton onClick={onStart}>Mulai petualangan</PrimaryButton></div>
      </section>
    </div>
  );
}
