import { useEffect, useMemo, useRef, useState } from "react";
import { getStoryCharacter } from "@/data/story-mode/characterDefinitions";
import { getStoryDialogue } from "@/data/story-mode/dialogueDefinitions";
import {
  getAvailableChoices,
  resolveNextNode,
  resolveStartNode,
} from "@/engine/story-mode/dialogueEngine";
import type { DialogueNode } from "@/domain/story-mode/dialogueTypes";
import { useGameStore } from "@/stores/gameStore";
import { CharacterPortrait } from "./CharacterPortrait";
import {
  chooseDialogueOption,
  completeStoryDialogue,
  enterDialogueNode,
} from "./storyModeActions";

interface StoryDialogueOverlayProps {
  dialogueId: string;
  onClose: () => void;
}

const TYPEWRITER_INTERVAL_MS = 14;

function useReducedMotion(): boolean {
  const [reduced, setReduced] = useState(
    () => typeof window !== "undefined" && typeof window.matchMedia === "function" && window.matchMedia("(prefers-reduced-motion: reduce)").matches,
  );
  useEffect(() => {
    if (typeof window === "undefined" || typeof window.matchMedia !== "function") return;
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const onChange = () => setReduced(query.matches);
    query.addEventListener?.("change", onChange);
    return () => query.removeEventListener?.("change", onChange);
  }, []);
  return reduced;
}

/**
 * React-owned portrait dialogue.
 *
 * Layout: portrait (left, always visible) + speaker name/role + text +
 * typewriter reveal with a continue indicator + stacked choices. On narrow
 * screens the portrait stays beside the text and choices stack full-width.
 * Narration (no speaker) uses the parchment portrait and italic text.
 */
export function StoryDialogueOverlay({ dialogueId, onClose }: StoryDialogueOverlayProps) {
  const storyMode = useGameStore((state) => state.storyMode);
  const definition = getStoryDialogue(dialogueId);
  const reducedMotion = useReducedMotion();
  const [node, setNode] = useState<DialogueNode | null>(() =>
    definition ? resolveStartNode(definition, useGameStore.getState().storyMode) : null,
  );
  const [shownLength, setShownLength] = useState(0);
  const [lastNodeId, setLastNodeId] = useState<string | undefined>(() => node?.id);
  const actedNodeRef = useRef<string | null>(null);

  // Reset the typewriter when the visible node changes (React-docs render
  // adjustment pattern; avoids synchronous setState inside an effect).
  if (node?.id !== lastNodeId) {
    setLastNodeId(node?.id);
    setShownLength(0);
  }

  useEffect(() => {
    if (node) enterDialogueNode(dialogueId, node);
    // Node entry effects fire once per visible node; the executor is idempotent.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dialogueId, node?.id]);

  const text = node?.text ?? "";
  const effectiveShown = reducedMotion ? text.length : shownLength;
  const typingDone = effectiveShown >= text.length;

  useEffect(() => {
    if (reducedMotion || !node) return;
    const timer = window.setInterval(() => {
      setShownLength((prev) => (prev >= text.length ? prev : prev + 1));
    }, TYPEWRITER_INTERVAL_MS);
    return () => window.clearInterval(timer);
  }, [node?.id, reducedMotion, text.length, node]);

  const choices = useMemo(
    () => (node ? getAvailableChoices(node, storyMode) : []),
    [node, storyMode],
  );

  if (!definition || !node) return null;

  const speaker = node.speakerId ? getStoryCharacter(node.speakerId) : undefined;
  const isNarration = !speaker;
  const shownText = reducedMotion ? text : text.slice(0, shownLength);

  const close = () => {
    completeStoryDialogue(dialogueId);
    onClose();
  };

  const advance = () => {
    if (actedNodeRef.current === node.id) return;
    if (!typingDone) {
      setShownLength(text.length);
      return;
    }
    actedNodeRef.current = node.id;
    const currentState = useGameStore.getState().storyMode;
    const next = resolveNextNode(definition, node, currentState);
    if (!next) {
      close();
      return;
    }
    setNode(next);
  };

  const pick = (choice: (typeof choices)[number]) => {
    if (actedNodeRef.current === node.id) return;
    actedNodeRef.current = node.id;
    chooseDialogueOption(dialogueId, choice);
    const target = definition.nodes.find((entry) => entry.id === choice.nextNodeId);
    if (target) setNode(target);
    else close();
  };

  const hasChoices = choices.length > 0;

  return (
    <div className="absolute inset-0 z-40 flex items-end bg-ink/45 p-3 sm:items-center sm:justify-center sm:p-6" role="presentation">
      <section
        aria-label="Dialog cerita"
        aria-live="polite"
        className="w-full max-w-3xl rounded-card border border-border bg-paper shadow-card"
      >
        <div className="flex gap-3 p-4 sm:gap-4 sm:p-6">
          <div className="shrink-0">
            <CharacterPortrait
              characterId={node.speakerId ?? null}
              expression={node.expression ?? "neutral"}
              size={84}
              className="h-[72px] w-[72px] sm:h-[84px] sm:w-[84px]"
            />
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="truncate font-display text-lg font-bold leading-tight text-ink">
                  {speaker?.name ?? "Narasi"}
                </p>
                {speaker?.role ? (
                  <p className="font-body text-[11px] font-bold uppercase tracking-wide text-muted">{speaker.role}</p>
                ) : (
                  <p className="font-body text-[11px] font-bold uppercase tracking-wide text-muted">Cerita Verdantia</p>
                )}
              </div>
              <button
                type="button"
                onClick={close}
                className="min-h-11 min-w-11 shrink-0 rounded-full border border-border px-3 font-body text-sm font-bold text-ink transition-colors hover:bg-mint focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-leaf"
                aria-label="Tutup dialog"
              >
                Tutup
              </button>
            </div>

            <p
              className={`mt-3 font-body text-base leading-relaxed text-ink sm:text-lg ${isNarration ? "italic text-muted" : ""}`}
            >
              {shownText}
              {!typingDone ? <span aria-hidden="true" className="animate-pulse">▍</span> : null}
            </p>

            {!hasChoices ? (
              <button
                type="button"
                onClick={advance}
                className="mt-4 inline-flex min-h-12 items-center gap-2 rounded-full bg-leaf px-5 py-3 font-body text-sm font-bold text-white shadow-[0_3px_0_0_var(--color-forest-dark)] transition-all hover:bg-forest-dark focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-leaf"
                aria-label={typingDone ? (node.nextNodeId ? "Lanjut ke dialog berikutnya" : "Selesai") : "Tampilkan teks lengkap"}
              >
                {typingDone ? (node.nextNodeId ? "Lanjut" : "Selesai") : "Lewati teks"}
                {typingDone ? (
                  <span aria-hidden="true" className={reducedMotion ? "" : "animate-bounce"}>▾</span>
                ) : null}
              </button>
            ) : null}
          </div>
        </div>

        {hasChoices ? (
          <div className="grid gap-2 border-t border-border p-4 sm:p-5" role="group" aria-label="Pilihan dialog">
            {choices.map((choice) => (
              <button
                key={choice.id}
                type="button"
                onClick={() => pick(choice)}
                className="min-h-12 rounded-panel border border-leaf/35 bg-mint px-4 py-3 text-left font-body text-sm font-bold text-ink transition-all hover:border-leaf hover:bg-mint/60 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-leaf"
              >
                {choice.label}
              </button>
            ))}
          </div>
        ) : null}
      </section>
    </div>
  );
}
