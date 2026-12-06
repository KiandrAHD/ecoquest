import { useEffect, useState } from "react";
import { getStoryCharacter } from "@/data/story-mode/characterDefinitions";
import { getStoryDialogue } from "@/data/story-mode/dialogueDefinitions";
import {
  getAvailableChoices,
  resolveNextNode,
  resolveStartNode,
} from "@/engine/story-mode/dialogueEngine";
import type { DialogueNode } from "@/domain/story-mode/dialogueTypes";
import { useGameStore } from "@/stores/gameStore";
import {
  chooseDialogueOption,
  completeStoryDialogue,
  enterDialogueNode,
} from "./storyModeActions";

interface StoryDialogueOverlayProps {
  dialogueId: string;
  onClose: () => void;
}

/** React-owned dialogue modal. Domain actions commit effects; Phaser stays paused. */
export function StoryDialogueOverlay({ dialogueId, onClose }: StoryDialogueOverlayProps) {
  const storyMode = useGameStore((state) => state.storyMode);
  const definition = getStoryDialogue(dialogueId);
  const [node, setNode] = useState<DialogueNode | null>(() =>
    definition ? resolveStartNode(definition, useGameStore.getState().storyMode) : null,
  );

  useEffect(() => {
    if (node) enterDialogueNode(dialogueId, node);
    // Node entry effects fire once per visible node; the executor is idempotent.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dialogueId, node?.id]);

  if (!definition || !node) return null;

  const speaker = node.speakerId ? getStoryCharacter(node.speakerId) : undefined;
  const choices = getAvailableChoices(node, storyMode);
  const close = () => {
    completeStoryDialogue(dialogueId);
    onClose();
  };
  const advance = () => {
    const currentState = useGameStore.getState().storyMode;
    const next = resolveNextNode(definition, node, currentState);
    if (!next) {
      close();
      return;
    }
    setNode(next);
  };

  return (
    <div className="absolute inset-0 z-40 flex items-end bg-ink/45 p-3 sm:items-center sm:justify-center sm:p-6" role="presentation">
      <section
        aria-label="Dialog cerita"
        aria-live="polite"
        className="w-full max-w-2xl rounded-card border border-border bg-paper p-5 shadow-card sm:p-7"
      >
        <div className="flex items-start gap-3">
          <span
            aria-hidden="true"
            className="mt-1 h-3 w-3 shrink-0 rounded-full"
            style={{ backgroundColor: speaker?.accent ?? "#3f7a52" }}
          />
          <div className="min-w-0 flex-1">
            <p className="font-display text-lg font-bold text-ink">{speaker?.name ?? "Catatan"}</p>
            {speaker?.role ? <p className="font-body text-xs font-bold uppercase tracking-wide text-muted">{speaker.role}</p> : null}
          </div>
          <button type="button" onClick={close} className="min-h-11 min-w-11 rounded-full border border-border px-3 font-body text-sm font-bold text-ink" aria-label="Tutup dialog">
            Tutup
          </button>
        </div>
        <p className="mt-5 font-body text-base leading-relaxed text-ink sm:text-lg">{node.text}</p>
        <div className="mt-6 grid gap-2">
          {choices.length > 0
            ? choices.map((choice) => (
                <button
                  key={choice.id}
                  type="button"
                  onClick={() => {
                    chooseDialogueOption(dialogueId, choice);
                    const target = definition.nodes.find((entry) => entry.id === choice.nextNodeId);
                    if (target) setNode(target);
                    else close();
                  }}
                  className="min-h-12 rounded-panel border border-leaf/35 bg-leaf-soft px-4 py-3 text-left font-body text-sm font-bold text-ink transition-colors hover:bg-leaf/20 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-leaf"
                >
                  {choice.label}
                </button>
              ))
            : (
              <button type="button" onClick={advance} className="min-h-12 rounded-full bg-leaf px-5 py-3 font-body text-sm font-bold text-white">
                {node.nextNodeId ? "Lanjut" : "Selesai"}
              </button>
            )}
        </div>
      </section>
    </div>
  );
}
