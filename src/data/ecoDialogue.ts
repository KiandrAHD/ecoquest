import type { MissionDefinition } from "@/domain/types";

/**
 * Storytelling ECO yang data-driven.
 *
 * Tidak ada copy misi yang ditulis ulang di sini: setiap baris diambil dari
 * panduan misi (`MissionDefinition.guidance`). Dengan begitu misi 01, 02, dan 03
 * otomatis punya dialog ECO yang benar tanpa duplikasi.
 */
export type EcoDialogueEvent =
  | "mission-introduction"
  | "objective-complete"
  | "decision-explanation"
  | "world-impact"
  | "reflection-prompt"
  | "mission-complete"
  | "next-mission-introduction";

export type EcoMood = "idle" | "hint" | "talk";

export interface EcoDialogueLine {
  event: EcoDialogueEvent;
  mood: EcoMood;
  text: string;
}

export interface EcoDialogueOptions {
  /** Teks eksplisit (mis. instruksi objective yang baru selesai). */
  text?: string;
  /** Misi berikutnya untuk pengenalan. */
  nextDefinition?: MissionDefinition;
}

/** Memilih baris ECO untuk sebuah event; null bila tidak ada yang relevan. */
export function getEcoLine(
  event: EcoDialogueEvent,
  definition: MissionDefinition | undefined,
  options: EcoDialogueOptions = {},
): EcoDialogueLine | null {
  if (!definition?.guidance) return null;
  const guidance = definition.guidance;

  const line = (mood: EcoMood, text: string | undefined): EcoDialogueLine | null =>
    text ? { event, mood, text } : null;

  switch (event) {
    case "mission-introduction":
      return line("hint", guidance.briefing.background);
    case "objective-complete":
      return line("talk", options.text);
    case "decision-explanation":
      return line("hint", guidance.decision.instructions);
    case "world-impact":
      return line("talk", guidance.consequence.instructions);
    case "reflection-prompt":
      return line("hint", guidance.reflection.instructions);
    case "mission-complete":
      return line("talk", guidance.completion.instructions);
    case "next-mission-introduction":
      return line("hint", options.nextDefinition?.guidance?.briefing.goal);
    default:
      return null;
  }
}