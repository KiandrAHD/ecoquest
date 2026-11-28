import { EcoMascot } from "@/components/ui/EcoMascot";
import { PrimaryButton } from "@/components/ui/PrimaryButton";
import { SecondaryButton } from "@/components/ui/SecondaryButton";
import { Card, CardContent, CardDescription, CardTitle } from "@/components/ui/Card";
import { MISSIONS } from "@/data/missions";
import { useAppStore } from "@/stores/appStore";

export function LandingPage() {
  const navigate = useAppStore((state) => state.navigate);
  const selectMission = useAppStore((state) => state.selectMission);
  const start = (): void => navigate("menu");

  return <main>
    <section className="relative overflow-hidden bg-gradient-to-b from-mint via-cream to-cream px-4 py-16 sm:px-6 lg:py-24">
      <div className="mx-auto grid max-w-6xl items-center gap-12 lg:grid-cols-[1fr_0.9fr]">
        <div>
          <p className="mb-4 inline-flex rounded-badge bg-yellow-soft px-3 py-1 font-body text-sm font-bold text-ink">Game edukasi untuk masa depan berkelanjutan</p>
          <h1 className="font-display text-5xl font-extrabold leading-[1.03] text-ink sm:text-6xl lg:text-7xl">Masa depan ada di <span className="text-forest">tanganmu.</span></h1>
          <p className="mt-6 max-w-xl font-body text-lg leading-relaxed text-muted">Jelajahi Nusantara Valley. Temukan masalah air, sampah, dan energi. Pilih tindakan, lihat dampaknya, lalu refleksikan pembelajaranmu.</p>
          <div className="mt-8 flex flex-wrap gap-3"><PrimaryButton onClick={start}>Mulai Petualangan <span aria-hidden="true">→</span></PrimaryButton><SecondaryButton variant="outline" onClick={() => navigate("how-to-play")}>Cara Bermain</SecondaryButton></div>
          <p className="mt-5 font-body text-sm text-muted">Single-player · Browser-based · Nilai dalam game adalah simulasi, bukan data lingkungan nyata.</p>
        </div>
        <div className="relative mx-auto w-full max-w-lg rounded-card border border-border bg-paper p-6 shadow-xl shadow-forest/10">
          <div className="absolute -right-4 -top-9 rounded-full bg-yellow-soft p-2"><EcoMascot size={100} mood="hint" /></div>
          <div className="h-56 rounded-[20px] bg-[linear-gradient(180deg,#bfe3f2_0%,#bfe3f2_36%,#a7d08a_36%,#a7d08a_100%)] p-6">
            <p className="font-display text-xl font-bold text-ink">Nusantara Valley</p><p className="mt-1 max-w-[230px] font-body text-sm text-ink/75">Satu kota fiktif, lima distrik, tiga misi untuk dijelajahi.</p>
            <div className="mt-8 flex items-end justify-between"><span className="h-14 w-24 rounded-t-[30px] bg-water/70 border-2 border-paper"/><span className="h-20 w-20 rounded-t-[16px] bg-market/70 border-2 border-paper"/><span className="h-16 w-24 rounded-t-[16px] bg-forest/80 border-2 border-paper"/></div>
          </div>
          <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">{[["1", "Dunia"],["3", "Misi"],["6", "SDGs"],["∞", "Pilihan"]].map(([value,label]) => <div key={label} className="rounded-badge bg-mint px-3 py-2 text-center"><b className="font-display text-xl text-forest">{value}</b><p className="font-body text-xs text-muted">{label}</p></div>)}</div>
        </div>
      </div>
    </section>
    <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6"><div className="flex flex-wrap items-end justify-between gap-4"><div><p className="font-body font-bold text-leaf">TIGA MISI UTAMA</p><h2 className="font-display text-3xl font-bold text-ink">Belajar lewat pilihan nyata di dunia game.</h2></div><SecondaryButton variant="outline" onClick={() => navigate("world-map")}>Jelajahi peta</SecondaryButton></div><div className="mt-8 grid gap-5 md:grid-cols-3">{MISSIONS.map((mission) => <Card key={mission.id} interactive className="overflow-hidden" onClick={() => { selectMission(mission.id); navigate("mission-select"); }}><div className="h-2" style={{backgroundColor:mission.accent}}/><CardContent><p className="font-body text-sm font-bold text-muted">MISI 0{mission.number}</p><CardTitle>{mission.titleIndonesia}</CardTitle><CardDescription>{mission.summary}</CardDescription><p className="mt-4 font-body text-sm font-bold" style={{color:mission.accent}}>{mission.sdgTargets.join(" · ")}</p></CardContent></Card>)}</div></section>
    <section className="bg-forest px-4 py-12 text-paper sm:px-6"><div className="mx-auto max-w-6xl"><p className="font-body text-sm font-bold text-yellow-soft">CARA ECOQUEST BEKERJA</p><h2 className="font-display text-3xl font-bold">Temukan. Pelajari. Putuskan. Alami. Refleksikan. Terapkan.</h2><p className="mt-3 max-w-2xl font-body text-paper/80">Setiap langkah menghubungkan pengetahuan dengan konsekuensi dalam simulasi permainan.</p></div></section>
  </main>;
}
