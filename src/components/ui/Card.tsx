import type { HTMLAttributes, ReactNode } from "react";

interface CardProps extends HTMLAttributes<HTMLDivElement> {
  interactive?: boolean;
  selected?: boolean;
  disabled?: boolean;
}

/**
 * Content surface. States: default, interactive (hover/press affordance),
 * selected (forest ring), disabled (dimmed, no pointer events).
 */
export function Card({ children, interactive, selected, disabled, className = "", ...props }: CardProps) {
  const base = "rounded-card bg-paper border transition-all duration-150";
  const state = disabled
    ? "border-border opacity-70"
    : selected
      ? "border-forest shadow-md shadow-forest/25 ring-2 ring-forest/25"
      : "border-border hover:border-forest/50";
  const interact = interactive && !disabled
    ? "cursor-pointer hover:shadow-md hover:shadow-forest/15 active:scale-[0.99] focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-forest"
    : "";

  return (
    <div
      className={`${base} ${state} ${interact} ${className}`}
      tabIndex={interactive && !disabled ? 0 : undefined}
      aria-disabled={disabled || undefined}
      {...props}
    >
      {children}
    </div>
  );
}

export function CardContent({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <div className={`p-6 ${className}`}>{children}</div>;
}

export function CardTitle({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <h3 className={`font-display text-xl font-bold text-ink ${className}`}>{children}</h3>;
}

export function CardDescription({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <p className={`mt-2 font-body text-base text-muted ${className}`}>{children}</p>;
}
