import { useId, type ReactNode } from "react";

interface SliderProps {
  label: string;
  value: number;
  onChange: (value: number) => void;
  min?: number;
  max?: number;
  step?: number;
  disabled?: boolean;
  /** Text appended to the numeric readout, e.g. "%". */
  suffix?: string;
  /** Optional extra controls rendered next to the readout (e.g. a preview button). */
  trailing?: ReactNode;
  description?: string;
}

/**
 * Range slider with an always-visible numeric readout.
 *
 * The value is announced to assistive technology through the native input's
 * value text via aria-valuetext, and changes are applied on `input` so the
 * effect is immediate rather than only on release.
 */
export function Slider({
  label,
  value,
  onChange,
  min = 0,
  max = 100,
  step = 1,
  disabled,
  suffix = "%",
  trailing,
  description,
}: SliderProps) {
  const id = useId();
  const descriptionId = description ? `${id}-desc` : undefined;
  return (
    <div className="py-2.5">
      <div className="flex items-center justify-between gap-3">
        <label htmlFor={id} className={`font-body text-sm font-bold ${disabled ? "text-muted" : "text-ink"}`}>
          {label}
        </label>
        <div className="flex items-center gap-2">
          <span className="min-w-12 rounded-badge bg-mint px-2 py-0.5 text-right font-body text-sm font-bold text-forest">
            {value}
            {suffix}
          </span>
          {trailing}
        </div>
      </div>
      {description ? (
        <p id={descriptionId} className="mt-0.5 font-body text-xs text-muted">
          {description}
        </p>
      ) : null}
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        disabled={disabled}
        aria-valuetext={`${value}${suffix}`}
        aria-describedby={descriptionId}
        onChange={(event) => onChange(Number(event.target.value))}
        className="mt-2 h-2 w-full cursor-pointer appearance-none rounded-full bg-cream accent-forest ring-1 ring-inset ring-border focus-visible:outline-3 focus-visible:outline-offset-4 focus-visible:outline-forest disabled:cursor-not-allowed disabled:opacity-50"
      />
    </div>
  );
}
