import { useEffect, useRef } from "react";
import { Modal } from "@/components/ui/Modal";
import { PrimaryButton } from "@/components/ui/PrimaryButton";
import { SecondaryButton } from "@/components/ui/SecondaryButton";

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  body: string;
  /** Extra context shown in a highlighted block, e.g. consequences. */
  warning?: string;
  confirmLabel: string;
  cancelLabel?: string;
  tone?: "default" | "danger";
  onConfirm: () => void;
  onCancel: () => void;
}

/**
 * Confirmation dialog for irreversible or disruptive actions. Cancel is the
 * default focus target so an accidental Enter never confirms a destructive
 * action; the confirm button is clearly labelled with the exact action.
 */
export function ConfirmDialog({
  open,
  title,
  body,
  warning,
  confirmLabel,
  cancelLabel = "Batal",
  tone = "default",
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  const cancelRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const frame = requestAnimationFrame(() => cancelRef.current?.focus());
    return () => cancelAnimationFrame(frame);
  }, [open]);

  return (
    <Modal
      open={open}
      onClose={onCancel}
      title={title}
      size="sm"
      footer={
        <>
          <SecondaryButton ref={cancelRef} variant="outline" onClick={onCancel}>
            {cancelLabel}
          </SecondaryButton>
          <PrimaryButton
            onClick={onConfirm}
            className={tone === "danger" ? "bg-market shadow-[0_3px_0_0_#7c5606] hover:bg-[#a27112]" : undefined}
          >
            {confirmLabel}
          </PrimaryButton>
        </>
      }
    >
      <p className="font-body leading-relaxed text-ink">{body}</p>
      {warning ? (
        <p className="mt-4 rounded-control border border-market/30 bg-market-soft p-3 font-body text-sm text-ink">
          {warning}
        </p>
      ) : null}
    </Modal>
  );
}
