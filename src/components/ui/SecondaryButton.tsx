import type { ButtonHTMLAttributes, Ref } from "react";

interface SecondaryButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "ghost" | "outline" | "danger";
  size?: "md" | "lg" | "sm";
  ref?: Ref<HTMLButtonElement>;
}

const SIZES = {
  sm: "px-4 py-2 text-sm rounded-control",
  md: "px-6 py-3 text-base rounded-control",
  lg: "px-8 py-4 text-lg rounded-control",
} as const;

/** Secondary action button: ghost (transparent) or outline (bordered). */
export function SecondaryButton({
  children,
  variant = "ghost",
  size = "md",
  className = "",
  disabled,
  ref,
  ...props
}: SecondaryButtonProps) {
  const base = `inline-flex select-none items-center justify-center gap-2 font-body font-semibold transition-all duration-150 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-forest disabled:cursor-not-allowed disabled:opacity-50 ${SIZES[size]}`;
  const styles =
    variant === "ghost"
      ? "bg-transparent text-forest hover:bg-mint active:translate-y-[1px]"
      : variant === "danger"
        ? "border border-red-800/40 bg-paper text-red-800 hover:border-red-800 hover:bg-red-50 active:translate-y-[1px]"
        : "border border-border bg-paper text-ink hover:border-forest/40 hover:bg-mint active:translate-y-[1px]";

  return (
    <button ref={ref} className={`${base} ${styles} ${className}`} disabled={disabled} {...props}>
      {children}
    </button>
  );
}
