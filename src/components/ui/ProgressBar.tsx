interface ProgressBarProps {
  /** Current value, will be clamped to [0, max]. */
  value: number;
  max?: number;
  label?: string;
  /** Visual accent class for the filled bar, e.g. `bg-forest`. */
  barClassName?: string;
  className?: string;
}

/** Semantic progress bar with accessible value text. */
export function ProgressBar({ value, max = 100, label, barClassName = "bg-forest", className = "" }: ProgressBarProps) {
  const clamped = Math.max(0, Math.min(max, value));
  const percent = Math.round((clamped / max) * 100);
  return (
    <div
      role="progressbar"
      aria-valuenow={clamped}
      aria-valuemin={0}
      aria-valuemax={max}
      aria-valuetext={`${percent}%${label ? ` — ${label}` : ""}`}
      aria-label={label}
      className={`h-3 w-full overflow-hidden rounded-full bg-cream ring-1 ring-inset ring-border ${className}`}
    >
      <div
        className={`h-full rounded-full transition-[width] duration-500 ${barClassName}`}
        style={{ width: `${percent}%` }}
      />
    </div>
  );
}
