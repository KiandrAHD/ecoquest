import type { ButtonHTMLAttributes } from "react";

interface PrimaryButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "default" | "outline";
}

export function PrimaryButton({
  children,
  variant = "default",
  className = "",
  disabled,
  ...props
}: PrimaryButtonProps) {
  const base =
    "inline-flex items-center justify-center gap-2 px-8 py-4 rounded-control font-body font-semibold text-lg transition-all duration-150 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-forest disabled:opacity-50 disabled:cursor-not-allowed select-none";
  const styles =
    variant === "default"
      ? "bg-forest text-paper hover:bg-forest-dark active:scale-95 shadow-sm hover:shadow-md"
      : "border-2 border-forest text-forest bg-paper hover:bg-mint active:scale-95";

  return (
    <button className={`${base} ${styles} ${className}`} disabled={disabled} {...props}>
      {children}
    </button>
  );
}
