import type { ButtonHTMLAttributes, Ref } from "react";

interface PrimaryButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "default" | "outline";
  size?: "md" | "lg" | "sm";
  loading?: boolean;
  ref?: Ref<HTMLButtonElement>;
}

const SIZES = {
  sm: "px-4 py-2 text-sm rounded-control",
  md: "px-6 py-3 text-base rounded-control",
  lg: "px-8 py-4 text-lg rounded-control",
} as const;

/**
 * Primary action button. States: default, outline, hover, active (press),
 * focus-visible ring, disabled, and loading (spinner + label preserved).
 */
export function PrimaryButton({
  children,
  variant = "default",
  size = "md",
  loading = false,
  className = "",
  disabled,
  ref,
  ...props
}: PrimaryButtonProps) {
  const base = `inline-flex select-none items-center justify-center gap-2 font-body font-semibold transition-all duration-150 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-forest disabled:cursor-not-allowed disabled:opacity-50 ${SIZES[size]}`;
  const styles =
    variant === "default"
      ? "bg-forest text-paper shadow-[0_3px_0_0_var(--color-forest-dark)] hover:bg-forest-dark hover:shadow-[0_2px_0_0_var(--color-forest-dark)] active:translate-y-[2px] active:shadow-none"
      : "border-2 border-forest bg-paper text-forest hover:bg-mint active:translate-y-[1px]";

  return (
    <button ref={ref} className={`${base} ${styles} ${className}`} disabled={disabled || loading} aria-busy={loading || undefined} {...props}>
      {loading ? (
        <span
          aria-hidden="true"
          className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent"
        />
      ) : null}
      {children}
    </button>
  );
}
