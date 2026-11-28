import { Card, CardContent, CardTitle } from "@/components/ui/Card";
import { PrimaryButton } from "@/components/ui/PrimaryButton";
import { useAppStore } from "@/stores/appStore";
import { SectionHeading } from "@/components/ui/SectionHeading";

const ITEMS = [
  { number: "01", title: "Jelajahi", description: "Pilih distrik dan temukan bukti masalah. Dekati NPC, objek, atau papan pengetahuan.", icon: "⌕" },
  { number: "02", title: "Pelajari & putuskan", description: "Baca materi ringkas. Bandingkan biaya, manfaat, dan trade-off sebelum memilih solusi.", icon: "◈" },
  { number: "03", title: "Lihat & refleksikan", description: "Amati perubahan simulasi. Jelaskan alasan pilihan dan tentukan satu aksi yang bisa kamu terapkan.", icon: "↗" },
] as const;

export function HowToPlay() {
  const navigate = useAppStore((state) => state.navigate);

  return (
    <main className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:py-16">
      <SectionHeading eyebrow="PANDUAN SINGKAT" title="Cara Bermain ECOQUEST" description="Petualanganmu berjalan lewat enam langkah: temukan masalah, pelajari, putuskan, alami konsekuensi, refleksikan, lalu terapkan." />

      <div className="mt-9 grid gap-5 md:grid-cols-3">
        {ITEMS.map((item) => (
          <Card key={item.number} className="overflow-hidden">
            <CardContent>
              <div className="flex items-center justify-between"><span className="font-display text-4xl font-bold text-forest/30">{item.number}</span><span aria-hidden="true" className="grid h-12 w-12 place-items-center rounded-full bg-mint font-display text-2xl text-forest">{item.icon}</span></div>
              <CardTitle className="mt-4">{item.title}</CardTitle>
              <p className="mt-2 font-body leading-relaxed text-muted">{item.description}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="mt-8 grid gap-5 lg:grid-cols-2">
        <section className="rounded-card border border-border bg-paper p-6 sm:p-7">
          <h2 className="font-display text-2xl font-bold text-ink">Kontrol desktop</h2>
          <div className="mt-4 grid gap-3 font-body text-ink sm:grid-cols-2">
            <p><kbd>WASD</kbd> / <kbd>↑ ↓ ← →</kbd> bergerak</p>
            <p><kbd>E</kbd> berinteraksi</p>
            <p>Klik hotspot untuk mendekati objek</p>
            <p><kbd>Esc</kbd> jeda permainan</p>
          </div>
        </section>
        <section className="rounded-card border border-border bg-paper p-6 sm:p-7">
          <h2 className="font-display text-2xl font-bold text-ink">Kontrol sentuh</h2>
          <p className="mt-3 font-body leading-relaxed text-muted">Gunakan D-pad di layar untuk bergerak dan tombol Interaksi saat ikon objek muncul di dekat karakter.</p>
          <p className="mt-3 font-body text-sm text-muted">Target sentuh berukuran besar dan dunia dapat dimainkan pada layar portrait maupun landscape.</p>
        </section>
      </div>

      <aside className="mt-6 rounded-panel border border-yellow/50 bg-yellow-soft p-5 sm:p-6">
        <h2 className="font-display text-xl font-bold text-ink">Tentang nilai simulasi</h2>
        <p className="mt-2 font-body leading-relaxed text-ink">Angka indikator, Koin Eco, dan perubahan kota adalah <strong>nilai simulasi game</strong>. Angka tersebut bukan hasil pengukuran lingkungan nyata atau skor resmi SDGs. Progres permainan disimpan lokal di browser dan tidak tersinkron ke cloud.</p>
      </aside>

      <PrimaryButton size="lg" className="mt-8" onClick={() => navigate("world-map")}>Buka Peta Dunia <span aria-hidden="true">→</span></PrimaryButton>
    </main>
  );
}
