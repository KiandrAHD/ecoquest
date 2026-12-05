import type { DistrictPageConfig } from "@/features/districts/districtPageConfig";

export function DistrictStoryPanel({ config }: { config: DistrictPageConfig }) {
  return (
    <section className="grid gap-4 md:grid-cols-[1.2fr_.8fr]" aria-label="Cerita dan karakter distrik">
      <article className="rounded-card border border-border bg-paper p-5 shadow-sm sm:p-6">
        <p className="font-body text-xs font-extrabold tracking-[0.12em] text-leaf">PENGANTAR CERITA</p>
        <p className="mt-3 font-body text-base leading-relaxed text-ink">{config.story}</p>
        <div className="mt-5 rounded-control border border-border bg-cream p-4">
          <h3 className="font-display text-lg font-bold text-ink">Tantangan utama</h3>
          <p className="mt-1 font-body text-sm leading-relaxed text-muted">{config.challenge}</p>
        </div>
      </article>
      <article className="rounded-card border border-border bg-paper p-5 shadow-sm sm:p-6">
        <p className="font-body text-xs font-extrabold tracking-[0.12em] text-leaf">TOKOH UTAMA</p>
        <div className="mt-3 grid h-14 w-14 place-items-center rounded-2xl text-2xl font-bold text-paper" style={{ backgroundColor: "var(--district-accent)" }} aria-hidden="true">
          {config.npc.name.slice(0, 1)}
        </div>
        <h3 className="mt-3 font-display text-xl font-bold text-ink">{config.npc.name}</h3>
        <p className="font-body text-sm font-semibold text-muted">{config.npc.role}</p>
        <p className="mt-3 font-body text-sm leading-relaxed text-ink">{config.npc.introduction}</p>
      </article>
    </section>
  );
}
