import type { ReactNode, HTMLAttributes } from "react";

interface CardProps extends HTMLAttributes<HTMLDivElement> {
  interactive?: boolean;
  selected?: boolean;
}

export function Card({ children, interactive, selected, className = "", ...props }: CardProps) {
  const base = "bg-paper rounded-card border transition-all duration-150";
  const border = selected
    ? "border-forest shadow-md shadow-forest/25"
    : "border-border hover:border-forest/50";
  const interact =
    interactive
      ? "cursor-pointer hover:shadow-md hover:shadow-forest/15 active:scale-[0.99] focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-forest"
      : "";

  return (
    <div className={`${base} ${border} ${interact} ${className}`} tabIndex={interactive ? 0 : undefined} {...props}>
      {children}
    </div>
  );
}

export function CardContent({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <div className={`p-6 ${className}`}>{children}</div>;
}

export function CardTitle({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <h3 className={`font-display font-bold text-xl text-ink ${className}`}>{children}</h3>;
}

export function CardDescription({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <p className={`mt-2 text-base text-muted font-body ${className}`}>{children}</p>;
}
