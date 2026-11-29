import { useId } from "react";

export interface SegmentedOption<T extends string> {
  id: T;
  label: string;
  note?: string;
  disabled?: boolean;
  disabledReason?: string;
}

interface SegmentedControlProps<T extends string> {
  label: string;
  value: T;
  options: ReadonlyArray<SegmentedOption<T>>;
  onChange: (value: T) => void;
  /** Rendered under the label, e.g. to explain the effect of the choice. */
  description?: string;
  columnsClassName?: string;
}

/**
 * Choice group built on native radio inputs, so arrow-key navigation, grouping
 * and screen-reader semantics come from the platform instead of custom key
 * handling. Each option can carry a short note that explains its effect.
 */
export function SegmentedControl<T extends string>({
  label,
  value,
  options,
  onChange,
  description,
  columnsClassName = "grid-cols-2 sm:grid-cols-4",
}: SegmentedControlProps<T>) {
  const name = useId();
  const descriptionId = description ? `${name}-desc` : undefined;

  return (
    <fieldset className="py-2.5">
      <legend className="font-body text-sm font-bold text-ink">{label}</legend>
      {description ? (
        <p id={descriptionId} className="mt-0.5 font-body text-xs text-muted">
          {description}
        </p>
      ) : null}
      <div
        className={`mt-2 grid gap-2 ${columnsClassName}`}
        role="radiogroup"
        aria-label={label}
        aria-describedby={descriptionId}
      >
        {options.map((option) => {
          const checked = option.id === value;
          const disabled = option.disabled === true;
          return (
            <label
              key={option.id}
              aria-disabled={disabled || undefined}
              className={`flex flex-col rounded-control border px-3 py-2.5 transition-colors focus-within:outline-3 focus-within:outline-offset-2 focus-within:outline-forest ${
                disabled
                  ? "cursor-not-allowed border-border bg-cream/70 opacity-70"
                  : checked
                    ? "cursor-pointer border-forest bg-mint"
                    : "cursor-pointer border-border bg-paper hover:border-forest/40 hover:bg-mint/50"
              }`}
            >
              <span className="flex items-center gap-2">
                <input
                  type="radio"
                  name={name}
                  value={option.id}
                  checked={checked}
                  disabled={disabled}
                  onChange={() => onChange(option.id)}
                  className="h-4 w-4 accent-forest"
                />
                <span className="font-body text-sm font-bold text-ink">{option.label}</span>
              </span>
              {option.note || option.disabledReason ? (
                <span className="mt-1 font-body text-xs leading-snug text-muted">
                  {option.note}
                  {option.disabledReason ? (
                    <span className="mt-0.5 block font-semibold text-market">{option.disabledReason}</span>
                  ) : null}
                </span>
              ) : null}
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}
