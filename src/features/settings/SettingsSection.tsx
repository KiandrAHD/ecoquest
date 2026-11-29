import type { ReactNode } from "react";

interface SettingsSectionProps {
  title: string;
  description: string;
  children: ReactNode;
  /** Controls rendered to the right of the intro on wide screens. */
  aside?: ReactNode;
}

/** Consistent section frame for every settings tab. */
export function SettingsSection({ title, description, children, aside }: SettingsSectionProps) {
  return (
    <section className="space-y-3">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="max-w-prose">
          <h3 className="font-display text-lg font-bold text-ink">{title}</h3>
          <p className="mt-1 font-body text-sm leading-relaxed text-muted">{description}</p>
        </div>
        {aside}
      </div>
      <div className="rounded-panel border border-border bg-cream/40 px-4 py-1">{children}</div>
    </section>
  );
}

/** Thin divider used between controls inside a section frame. */
export function SettingsDivider() {
  return <hr className="border-border" />;
}