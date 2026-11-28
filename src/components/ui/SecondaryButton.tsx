import type { ButtonHTMLAttributes } from "react";

interface SecondaryButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "ghost" | "outline";
}

export function SecondaryButton({
  children,
  variant = "ghost",
  className = "",
  disabled,
  ...props
}: SecondaryButtonProps) {
  const base =
    "inline-flex items-center justify-center gap-2 px-6 py-3 rounded-control font-body font-semibold text-base transition-all duration-150 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-forest disabled:opacity-50 disabled:cursor-not-allowed select-none";
  const styles =
    variant === "ghost"
      ? "bg-transparent text-forest hover:bg-mint active:scale-95"
      : "border border-border text-ink bg-paper hover:bg-mint hover:border-forest/40 active:scale-95";

  return (
    <button className={`${base} ${styles} ${className}`} disabled={disabled} {...props}>
      {children}
    </button>
  );
}
