import { useId } from "react";

interface ToggleProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label: string;
  description?: string;
  disabled?: boolean;
  disabledReason?: string;
}

/**
 * Accessible on/off switch (role="switch"), visually paired with a label and an
 * optional description. Disabled state always explains itself via
 * `disabledReason` so a control is never silently inert.
 */
export function Toggle({ checked, onChange, label, description, disabled, disabledReason }: ToggleProps) {
  const id = useId();
  const descriptionId = description || disabledReason ? `${id}-desc` : undefined;

  return (
    <div className="flex items-start justify-between gap-4 py-2.5">
      <div className="min-w-0">
        <label htmlFor={id} className={`block font-body text-sm font-bold ${disabled ? "text-muted" : "text-ink"}`}>
          {label}
        </label>
        {description ? (
          <p id={descriptionId} className="mt-0.5 font-body text-xs leading-relaxed text-muted">
            {description}
          </p>
        ) : null}
        {disabled && disabledReason ? (
          <p className="mt-0.5 font-body text-xs font-semibold text-market">{disabledReason}</p>
        ) : null}
      </div>
      <button
        id={id}
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        aria-describedby={descriptionId}
        disabled={disabled}
        data-compact="true"
        onClick={() => onChange(!checked)}
        className={`relative inline-flex h-11 w-16 shrink-0 items-center rounded-full border transition-colors focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-forest disabled:cursor-not-allowed disabled:opacity-50 ${
          checked ? "border-forest bg-forest" : "border-border bg-cream"
        }`}
      >
        <span
          aria-hidden="true"
          className={`ml-1 inline-block h-8 w-8 rounded-full bg-paper shadow transition-transform ${
            checked ? "translate-x-7" : "translate-x-0"
          }`}
        />
      </button>
    </div>
  );
}
