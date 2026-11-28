import { PrimaryButton } from "@/components/ui/PrimaryButton";
import { SecondaryButton } from "@/components/ui/SecondaryButton";
import { Card, CardContent, CardDescription, CardTitle } from "@/components/ui/Card";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { MISSIONS } from "@/data/missions";
import { useAppStore } from "@/stores/appStore";
import { DISTRICT_SPECS, ISLAND_SHAPE, RIVER_PATH, ROADS } from "@/game/art/valleyGeography";

const LOOP_STEPS = [
  ["01", "Temukan", "Jelajahi distrik dan perhatikan masalah di sekitarmu."],
  ["02", "Pelajari", "Pahami konsep lewat kartu singkat dan contoh dekat."],
  ["03", "Putuskan", "Bandingkan biaya, manfaat, dan keterbatasan solusi."],
  ["04", "Alami", "Lihat dampak pilihan dalam nilai simulasi game."],
  ["05", "Refleksikan", "Hubungkan hasil pilihan dengan alasanmu."],
  ["06", "Terapkan", "Bawa satu aksi kecil ke rumah atau sekolah."],
] as const;

const SDGS = [
  ["4", "Pendidikan Berkualitas", "bg-[#c5192d]"],
  ["6", "Air Bersih & Sanitasi", "bg-water"],
  ["7", "Energi Bersih", "bg-energy"],
  ["11", "Kota Berkelanjutan", "bg-[#f99d26]"],
  ["12", "Konsumsi Bertanggung Jawab", "bg-market"],
  ["13", "Aksi Iklim", "bg-leaf"],
] as const;

function HeroValley(): React.JSX.Element {
  return (
    <div className="relative isolate min-h-[420px] overflow-hidden rounded-[32px] border border-paper/70 bg-[linear-gradient(160deg,#87cdeb_0%,#dff5f4_42%,#a8d77d_43%,#4f9655_100%)] shadow-[0_30px_70px_-30px_rgba(22,74,50,0.7)] sm:min-h-[510px]">
      <div className="pointer-events-none absolute inset-x-0 top-0 h-3/5 bg-[radial-gradient(ellipse_at_65%_12%,rgba(255,255,255,.92),transparent_36%),radial-gradient(ellipse_at_14%_24%,rgba(255,255,255,.66),transparent_22%)]" />
      <div className="pointer-events-none absolute left-0 top-12 flex w-[210%] gap-28 opacity-80 anim-drift [animation-duration:48s]">
        {[0, 1, 2, 3].map((cloud) => <span key={cloud} className="h-7 w-28 rounded-full bg-paper/80 blur-[1px] shadow-[32px_9px_0_3px_rgba(255,255,251,.8),-14px_12px_0_1px_rgba(255,255,251,.75)]" />)}
      </div>
      <span className="absolute right-[10%] top-[17%] h-14 w-14 rounded-full bg-yellow/90 shadow-[0_0_45px_12px_rgba(229,188,80,.45)]" />

      <div className="absolute -left-[12%] top-[37%] h-40 w-[66%] -rotate-6 rounded-[55%] bg-[#78b866] opacity-80" />
      <div className="absolute right-[-10%] top-[38%] h-44 w-[70%] rotate-6 rounded-[55%] bg-[#4b944f]" />
      <div className="absolute left-[22%] top-[44%] h-44 w-[90%] -rotate-6 rounded-[55%] bg-[#80bf68]" />

      <div className="absolute bottom-[-16%] left-[35%] h-[72%] w-[31%] rotate-[20deg] rounded-[45%] border-x-[13px] border-[#e7f4f1] bg-[linear-gradient(90deg,#3c9ec1,#74d2dd,#3893ba)] shadow-[inset_0_0_25px_rgba(255,255,255,.45)]" />
      <div className="absolute bottom-[23%] left-[35%] h-5 w-[31%] rotate-[20deg] bg-water/60 opacity-80 animate-pulse" />

      <div className="absolute bottom-[33%] left-[16%] h-20 w-28 rounded-t-[52%] border-[6px] border-[#f7f3df] bg-[#ecad68] shadow-[0_13px_0_-4px_rgba(38,103,71,.35)]">
        <div className="absolute -top-11 -left-4 h-13 w-[110%] rounded-t-[55%] border-[6px] border-[#f7f3df] bg-[#c96555]" />
        <span className="absolute bottom-0 left-8 h-9 w-6 rounded-t bg-[#246747]" />
      </div>
      <div className="absolute bottom-[46%] right-[12%] h-17 w-28 rounded-t-lg border-[6px] border-[#f7f3df] bg-[#f5d889] shadow-[0_13px_0_-4px_rgba(38,103,71,.35)]">
        <div className="absolute -top-7 left-0 h-8 w-full rounded-t-lg border-[6px] border-[#f7f3df] bg-market" />
        <span className="absolute left-3 top-4 h-6 w-5 bg-[#fff8d9]" /><span className="absolute right-3 top-4 h-6 w-5 bg-[#fff8d9]" />
      </div>
      <div className="absolute bottom-[31%] right-[27%] grid h-18 w-28 grid-cols-3 gap-1 rounded-md border-[5px] border-[#f7f3df] bg-forest p-1 shadow-[0_12px_0_-4px_rgba(38,103,71,.35)]">
        {[0, 1, 2, 3, 4, 5].map((cell) => <span key={cell} className="bg-[#5db9d8]" />)}
      </div>

      {["left-[7%] bottom-[20%]", "left-[31%] bottom-[20%]", "right-[4%] bottom-[18%]", "right-[31%] bottom-[45%]", "left-[48%] bottom-[14%]"].map((position, index) => (
        <div key={position} className={`absolute ${position} anim-sway`} style={{ animationDelay: `${index * -0.7}s` }}>
          <span className="mx-auto block h-11 w-3 rounded-full bg-[#805630]" />
          <span className="absolute -left-6 -top-10 h-13 w-14 rounded-[55%] bg-forest shadow-[12px_12px_0_#4d8b53,-10px_15px_0_#4d8b53]" />
        </div>
      ))}

      <div className="absolute bottom-6 left-1/2 z-10 w-[39%] min-w-40 -translate-x-1/2 anim-bob">
        <img src="/assets/branding/eco-mascot.png" alt="Maskot ECO menyambut di Nusantara Valley" className="w-full drop-shadow-[0_18px_15px_rgba(22,74,50,.26)]" />
      </div>
      <div className="absolute inset-x-0 bottom-0 h-16 bg-[linear-gradient(0deg,rgba(22,74,50,.28),transparent)]" />
      <p className="absolute bottom-5 left-6 rounded-badge bg-paper/90 px-3 py-1.5 font-body text-xs font-bold text-forest shadow-sm">Nusantara Valley · dunia fiktif untuk belajar</p>
    </div>
  );
}

export function LandingPage() {
  const navigate = useAppStore((state) => state.navigate);
  const selectMission = useAppStore((state) => state.selectMission);
  const openMission = (missionId: (typeof MISSIONS)[number]["id"]): void => {
    selectMission(missionId);
    navigate("mission-select");
  };

  return (
    <main className="overflow-hidden">
      <section className="relative overflow-hidden bg-[radial-gradient(ellipse_at_82%_6%,#fff5c7_0%,transparent_31%),linear-gradient(180deg,#e7f1df_0%,#fafbf3_92%)] px-4 pb-16 pt-10 sm:px-6 sm:pt-16 lg:pb-24">
        <div className="pointer-events-none absolute left-[7%] top-32 h-3 w-3 rounded-full bg-yellow/70 anim-fall [animation-duration:11s]" />
        <div className="pointer-events-none absolute right-[23%] top-20 h-4 w-2 rotate-45 rounded-full bg-leaf/70 anim-fall [--drift:-60px] [animation-delay:-4s] [animation-duration:13s]" />
        <div className="pointer-events-none absolute right-[6%] top-72 h-3 w-5 -rotate-12 rounded-full bg-water/60 anim-fall [--drift:-44px] [animation-delay:-7s] [animation-duration:14s]" />
        <div className="mx-auto grid max-w-7xl items-center gap-10 lg:grid-cols-[.91fr_1.09fr] lg:gap-14">
          <div className="relative z-10 anim-reveal">
            <img src="/assets/branding/ecoquest-logo.png" alt="ECOQUEST" className="h-auto w-56 max-w-full object-contain sm:w-64" />
            <p className="mt-5 inline-flex rounded-badge border border-yellow/50 bg-yellow-soft px-3 py-1.5 font-body text-sm font-extrabold text-ink">PETUALANGAN EDUKASI · NUSANTARA VALLEY</p>
            <h1 className="mt-5 max-w-2xl font-display text-5xl font-extrabold leading-[0.98] tracking-tight text-ink sm:text-6xl lg:text-7xl">Masa depan ada di <span className="text-forest">tanganmu.</span></h1>
            <p className="mt-6 max-w-xl font-body text-lg leading-relaxed text-muted">Jelajahi kota penuh warna. Temukan masalah air, sampah, dan energi. Ambil keputusan, lihat konsekuensinya, lalu bawa pelajaran ke dunia nyata.</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <PrimaryButton size="lg" onClick={() => navigate("menu")}>Mulai Petualangan <span aria-hidden="true">→</span></PrimaryButton>
              <SecondaryButton variant="outline" size="lg" onClick={() => navigate("how-to-play")}>Cara Bermain</SecondaryButton>
            </div>
            <p className="mt-5 max-w-xl font-body text-sm leading-relaxed text-muted">Single-player di browser. Angka, indikator, dan dampak dalam game adalah <strong>nilai simulasi game</strong>, bukan data lingkungan nyata.</p>
          </div>
          <div className="relative anim-pop [animation-delay:160ms]">
            <HeroValley />
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:py-24">
        <div className="grid gap-8 lg:grid-cols-[.72fr_1.28fr] lg:items-end">
          <SectionHeading eyebrow="SATU KOTA, TIGA PERUBAHAN" title="Bermain bukan sekadar menekan tombol." description="Setiap misi menghubungkan masalah, pengetahuan, pilihan dengan Koin Eco terbatas, dan refleksi atas dampaknya." />
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {[["5", "Distrik"], ["3", "Misi inti"], ["6", "SDG terkait"], ["∞", "Pilihan belajar"]].map(([value, label]) => <div key={label} className="rounded-panel border border-border bg-mint p-4 text-center"><b className="font-display text-3xl text-forest">{value}</b><p className="font-body text-sm font-semibold text-muted">{label}</p></div>)}
          </div>
        </div>

        <div className="mt-10 grid gap-5 md:grid-cols-3">
          {MISSIONS.map((mission) => (
            <Card key={mission.id} interactive className="group overflow-hidden" onClick={() => openMission(mission.id)} onKeyDown={(event) => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); openMission(mission.id); } }}>
              <div className="h-3" style={{ backgroundColor: mission.accent }} />
              <CardContent>
                <div className="flex items-center justify-between gap-3"><p className="font-body text-sm font-extrabold tracking-wider text-muted">MISI 0{mission.number}</p><span className="text-2xl" aria-hidden="true">{mission.number === 1 ? "🌊" : mission.number === 2 ? "♻" : "☀"}</span></div>
                <CardTitle className="mt-3">{mission.titleIndonesia}</CardTitle>
                <p className="mt-1 font-body text-sm font-bold" style={{ color: mission.accent }}>{mission.title}</p>
                <CardDescription>{mission.summary}</CardDescription>
                <p className="mt-5 font-body text-sm font-extrabold" style={{ color: mission.accent }}>{mission.sdgTargets.join(" · ")} <span className="ml-1 transition-transform group-hover:translate-x-1">→</span></p>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>

      <section className="border-y border-forest/15 bg-forest px-4 py-16 text-paper sm:px-6 lg:py-24">
        <div className="mx-auto max-w-7xl">
          <SectionHeading eyebrow="CARA ECOQUEST BEKERJA" title="Temukan. Pelajari. Putuskan. Alami. Refleksikan. Terapkan." description="Pengetahuan tidak dipisahkan dari permainan. Setiap langkah memberi alasan untuk langkah berikutnya." className="[&_h2]:text-paper [&_p]:text-paper/78 [&_p:first-child]:text-yellow-soft" />
          <ol className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {LOOP_STEPS.map(([number, title, description]) => <li key={number} className="rounded-panel border border-paper/20 bg-paper/10 p-5 transition-colors hover:bg-paper/15"><p className="font-display text-3xl text-yellow-soft">{number}</p><h3 className="mt-2 font-display text-2xl font-bold">{title}</h3><p className="mt-2 font-body leading-relaxed text-paper/78">{description}</p></li>)}
          </ol>
        </div>
      </section>

      <section className="mx-auto grid max-w-7xl gap-10 px-4 py-16 sm:px-6 lg:grid-cols-[1.08fr_.92fr] lg:items-center lg:py-24">
        <div className="relative overflow-hidden rounded-[32px] border border-border bg-[#d9eff5] p-3 shadow-[0_20px_50px_-30px_rgba(22,74,50,.55)]">
          <div className="relative aspect-[4/3] overflow-hidden rounded-[24px] bg-[linear-gradient(145deg,#ccebf0,#e7f1df_58%,#b9d982)]">
            <svg viewBox="0 0 40 40" className="h-full w-full" role="img" aria-labelledby="valley-preview-title valley-preview-desc">
              <title id="valley-preview-title">Peta Nusantara Valley</title>
              <desc id="valley-preview-desc">Pratinjau lima distrik, jaringan jalan, dan sungai Nusantara Valley.</desc>
              <ellipse cx={ISLAND_SHAPE.centerX} cy={ISLAND_SHAPE.centerY} rx={ISLAND_SHAPE.radiusX} ry={ISLAND_SHAPE.radiusY} fill="#8fc56e" stroke="#4d9657" strokeWidth="1" />
              <path d={`M ${RIVER_PATH.map(([x, y]) => `${x},${y}`).join(" L ")}`} fill="none" stroke="#e8f4ee" strokeWidth="3.2" strokeLinecap="round" />
              <path d={`M ${RIVER_PATH.map(([x, y]) => `${x},${y}`).join(" L ")}`} fill="none" stroke="#3eafd0" strokeWidth="2.1" strokeLinecap="round" />
              {ROADS.map((road, index) => <path key={index} d={`M ${road.map(([x, y]) => `${x},${y}`).join(" L ")}`} fill="none" stroke="#f4dfad" strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round" />)}
              {DISTRICT_SPECS.map((district) => <g key={district.id}>
                <circle cx={district.gx} cy={district.gy} r="2.2" fill={`#${district.accent.toString(16).padStart(6, "0")}`} stroke="#fff8e6" strokeWidth=".55" />
                <text x={district.gx} y={district.gy + 4} textAnchor="middle" fontSize="1.45" fontWeight="700" fill="#164a32">{district.name.replace("Distrik ", "")}</text>
              </g>)}
            </svg>
            <p className="absolute bottom-3 left-3 rounded-badge bg-paper/90 px-3 py-1.5 font-body text-sm font-bold text-forest">Peta Nusantara Valley</p>
          </div>
        </div>
        <div>
          <SectionHeading eyebrow="DUNIA UNTUK DIJELAJAHI" title="Lima distrik. Tiga misi inti. Dua pusat pendukung." description="Distrik Sungai, Pasar, dan Energi menyimpan tantangan utama. Distrik Pendidikan dan Hijau memberi ruang belajar serta refleksi — bukan misi tambahan." />
          <SecondaryButton variant="outline" className="mt-7" onClick={() => navigate("world-map")}>Buka Peta Dunia <span aria-hidden="true">→</span></SecondaryButton>
        </div>
      </section>

      <section className="bg-mint px-4 py-16 sm:px-6 lg:py-24">
        <div className="mx-auto max-w-7xl">
          <SectionHeading align="center" eyebrow="TERHUBUNG DENGAN TUJUAN GLOBAL" title="Belajar keberlanjutan dari masalah yang dekat." description="ECOQUEST menghubungkan materi dengan SDG terkait. Ini pemetaan pembelajaran, bukan pengukuran capaian SDG resmi." />
          <div className="mt-10 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            {SDGS.map(([number, label, color]) => <div key={number} className="rounded-panel border border-paper bg-paper p-4 text-center shadow-sm"><span className={`mx-auto grid h-12 w-12 place-items-center rounded-full font-display text-xl font-bold text-paper ${color}`}>{number}</span><p className="mt-3 font-body text-sm font-bold leading-snug text-ink">{label}</p></div>)}
          </div>
        </div>
      </section>

      <section className="relative overflow-hidden bg-[linear-gradient(130deg,#164a32,#246747_60%,#4d8b53)] px-4 py-16 text-paper sm:px-6 lg:py-24">
        <div className="pointer-events-none absolute right-[-8%] top-[-35%] h-96 w-96 rounded-full border-[36px] border-leaf/35" />
        <div className="relative mx-auto flex max-w-5xl flex-col items-center text-center">
          <img src="/assets/branding/eco-mascot.png" alt="Maskot ECO" className="h-28 w-44 object-contain anim-bob" />
          <p className="mt-3 font-body text-sm font-extrabold tracking-[0.14em] text-yellow-soft">THE FUTURE IS IN YOUR HANDS</p>
          <h2 className="mt-3 font-display text-4xl font-bold sm:text-5xl">Siap menjadi Young Future Architect?</h2>
          <p className="mt-4 max-w-2xl font-body text-lg leading-relaxed text-paper/80">Masuk ke Nusantara Valley. Temukan masalah pertama. Pilih langkahmu dengan bijak.</p>
          <PrimaryButton size="lg" className="mt-8 bg-yellow text-forest shadow-[0_3px_0_0_#b78000] hover:bg-yellow-soft hover:shadow-[0_2px_0_0_#b78000]" onClick={() => navigate("menu")}>Masuk ke Dunia ECOQUEST <span aria-hidden="true">→</span></PrimaryButton>
        </div>
      </section>

      <footer className="bg-ink px-4 py-8 text-paper/75 sm:px-6"><div className="mx-auto flex max-w-7xl flex-col gap-3 text-sm sm:flex-row sm:items-center sm:justify-between"><p className="font-display text-lg text-paper">ECOQUEST <span className="font-body text-sm font-semibold text-yellow-soft">· Learn Today. Shape Tomorrow.</span></p><p className="font-body">Dunia fiktif · Nilai simulasi game · Tidak mengumpulkan data pribadi</p></div></footer>
    </main>
  );
}
