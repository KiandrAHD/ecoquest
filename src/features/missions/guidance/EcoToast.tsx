import { useEffect, useState } from "react";
import { EcoMascot } from "@/components/ui/EcoMascot";
import { getMissionDefinition } from "@/data/missionDefinitions";
import { getEcoLine, type EcoDialogueEvent } from "@/data/ecoDialogue";
import type { MissionId } from "@/types";

interface EcoToastProps {
  missionId: MissionId;
  /** Event + teks yang memicu pesan baru. null = tidak ada pesan. */
  event: EcoDialogueEvent | null;
  message: string | null;
  /** Kunci pesan unik. Pesan dengan kunci sama tidak ditampilkan dua kali. */
  messageKey: string | null;
}

/**
 * Toast singkat dari ECO untuk langkah yang baru selesai (mis. objective,
 * keputusan, konsekuensi). Isi diturunkan dari data misi lewat `getEcoLine`.
 *
 * Kunci pesan pertama dianggap sudah dibaca, sehingga toast tidak muncul saat
 * halaman dimuat ulang; hanya perubahan progres yang memicunya. Auto-hilang dan
 * bisa ditutup manual.
 */
export function EcoToast({ missionId, event, message, messageKey }: EcoToastProps) {
  // Kunci awal dianggap sudah dibaca agar reload tidak memunculkan toast lama.
  const [dismissedKey, setDismissedKey] = useState<string | null>(messageKey);
  const definition = getMissionDefinition(missionId);
  const line = event && message ? getEcoLine(event, definition, { text: message }) : null;
  const active = Boolean(line && messageKey && messageKey !== dismissedKey);

  useEffect(() => {
    if (!active || !messageKey) return;
    const timer = setTimeout(() => setDismissedKey(messageKey), 6500);
    return () => clearTimeout(timer);
  }, [active, messageKey]);

  if (!active || !line) return null;
  return (
    <div role="status" aria-live="polite" className="pointer-events-auto absolute right-3 top-20 z-30 w-[min(20rem,calc(100vw-1.5rem))] rounded-card border border-leaf/40 bg-paper/95 shadow-xl backdrop-blur-sm">
      <div className="flex gap-3 p-3">
        <EcoMascot size={44} mood={line.mood} className="shrink-0" />
        <div className="min-w-0 flex-1">
          <p className="font-body text-[0.62rem] font-extrabold uppercase tracking-[0.12em] text-leaf">Pesan ECO</p>
          <p className="mt-1 font-body text-xs leading-relaxed text-ink">{line.text}</p>
        </div>
        <button type="button" onClick={() => setDismissedKey(messageKey)} aria-label="Tutup pesan ECO" className="grid h-11 w-11 shrink-0 place-items-center rounded-control text-muted hover:bg-mint focus-visible:outline-3 focus-visible:outline-forest">×</button>
      </div>
    </div>
  );
}

export type { EcoDialogueEvent };
