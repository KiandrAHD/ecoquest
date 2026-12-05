import type { HTMLAttributes, KeyboardEvent, ReactNode } from "react";

interface CardProps extends HTMLAttributes<HTMLDivElement> {
  interactive?: boolean;
  selected?: boolean;
  disabled?: boolean;
}

/**
 * Content surface. States: default, interactive (hover/press affordance),
 * selected (forest ring), disabled (dimmed, no pointer events).
 *
 * Interactive cards expose `role="button"` and are operable with Enter/Space so
 * keyboard and screen-reader users get the same affordance as mouse users. A
 * nested control (e.g. an inner CTA button) keeps its own keyboard handling:
 * the default activation is skipped when the key event originated on a child.
 */
export function Card({
  children,
  interactive,
  selected,
  disabled,
  className = "",
  onClick,
  onKeyDown,
  role,
  tabIndex,
  ...props
}: CardProps) {
  const base = "rounded-card bg-paper border transition-all duration-150";
  const state = disabled
    ? "border-border opacity-70"
    : selected
      ? "border-forest shadow-md shadow-forest/25 ring-2 ring-forest/25"
      : "border-border hover:border-forest/50";
  const isActivatable = Boolean(interactive && !disabled);
  const interact = isActivatable
    ? "cursor-pointer hover:shadow-md hover:shadow-forest/15 active:scale-[0.99] focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-forest"
    : "";

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>): void => {
    onKeyDown?.(event);
    if (event.defaultPrevented) return;
    // Only activate from the card itself, never from a nested interactive child.
    if (event.target !== event.currentTarget) return;
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      event.currentTarget.click();
    }
  };

  return (
    <div
      className={`${base} ${state} ${interact} ${className}`}
      role={role ?? (isActivatable ? "button" : undefined)}
      tabIndex={isActivatable ? (tabIndex ?? 0) : tabIndex}
      aria-disabled={disabled || undefined}
      onClick={onClick}
      onKeyDown={isActivatable ? handleKeyDown : onKeyDown}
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
