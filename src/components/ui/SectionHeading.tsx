import type { ReactNode } from "react";

interface SectionHeadingProps {
  eyebrow?: string;
  title: ReactNode;
  description?: ReactNode;
  align?: "left" | "center";
  className?: string;
}

/** Reusable section hierarchy for landing and game screens. */
export function SectionHeading({ eyebrow, title, description, align = "left", className = "" }: SectionHeadingProps) {
  const alignClass = align === "center" ? "mx-auto text-center" : "";
  return (
    <div className={`max-w-2xl ${alignClass} ${className}`}>
      {eyebrow ? <p className="font-body text-sm font-extrabold tracking-[0.12em] text-leaf">{eyebrow}</p> : null}
      <h2 className="mt-2 font-display text-3xl font-bold leading-tight text-ink sm:text-4xl">{title}</h2>
      {description ? <p className="mt-4 font-body text-base leading-relaxed text-muted sm:text-lg">{description}</p> : null}
    </div>
  );
}
