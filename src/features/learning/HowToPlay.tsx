import { lazy, Suspense } from "react";
import { Card, CardContent, CardTitle } from "@/components/ui/Card";
import { PrimaryButton } from "@/components/ui/PrimaryButton";
import { SecondaryButton } from "@/components/ui/SecondaryButton";
import { useAppStore } from "@/stores/appStore";
import { useOnboardingStore } from "@/stores/onboardingStore";
import { SectionHeading } from "@/components/ui/SectionHeading";

const TutorialVideo = lazy(() =>
  import("@/features/learning/TutorialVideo").then((module) => ({ default: module.TutorialVideo })),
);

const ITEMS = [
  { number: "01", title: "Jelajahi", description: "Pilih distrik dan temukan bukti masalah. Dekati NPC, objek, atau papan pengetahuan.", icon: "⌕" },
  { number: "02", title: "Pelajari & putuskan", description: "Baca materi ringkas. Bandingkan biaya, manfaat, dan trade-off sebelum memilih solusi.", icon: "◈" },
  { number: "03", title: "Lihat & refleksikan", description: "Amati perubahan simulasi. Jelaskan alasan pilihan dan tentukan satu aksi yang bisa kamu terapkan.", icon: "↗" },
] as const;

/** Help screen. Video player is lazy: it cannot enter initial landing/menu bundle. */
export function HowToPlay() {
  const navigate = useAppStore((state) => state.navigate);
  const startReplay = useOnboardingStore((state) => state.startReplay);

  const launchPractice = (): void => {
    startReplay();
    navigate("world-map");
  };

  return (
    <main className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:py-16">
      <SectionHeading eyebrow="PANDUAN SINGKAT" title="Cara Bermain ECOQUEST" description="Pelajari kontrol, lalu praktik langsung. Kamu tidak perlu menebak tombol atau tujuan berikutnya." />

      <section className="mt-9 rounded-card border border-border bg-cream/60 p-5 sm:p-7" aria-labelledby="tutorial-video-title">
        <div className="max-w-3xl">
          <p className="font-body text-xs font-extrabold tracking-[0.14em] text-leaf">MULAI DARI SINI</p>
          <h2 id="tutorial-video-title" className="mt-1 font-display text-3xl font-bold text-ink">Lihat, lalu coba sendiri</h2>
          <p className="mt-2 font-body leading-relaxed text-muted">Panduan ini memperkenalkan gerak, interaksi, penunjuk tujuan, mini-game, dan keputusan kota. Setelahnya kamu dapat mempraktikkan kontrol di Mission 01.</p>
        </div>
        <div className="mt-5">
          <Suspense fallback={<div role="status" className="grid aspect-video place-items-center rounded-panel bg-mint font-body text-sm font-semibold text-forest">Memuat tutorial…</div>}>
            <TutorialVideo onStartTutorial={launchPractice} />
          </Suspense>
        </div>
      </section>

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
            <p><kbd>WASD</kbd> / <kbd>↑ ↓ ← →</kbd> bergerak</p><p><kbd>E</kbd> berinteraksi</p><p>Klik tanah untuk berjalan ke lokasi</p><p><kbd>Esc</kbd> jeda permainan</p>
          </div>
        </section>
        <section className="rounded-card border border-border bg-paper p-6 sm:p-7">
          <h2 className="font-display text-2xl font-bold text-ink">Kontrol sentuh</h2>
          <p className="mt-3 font-body leading-relaxed text-muted">Gunakan joystick analog di kiri bawah, atau ketuk lokasi aman untuk berjalan otomatis. Saat dekat objek, tekan tombol Interaksi kontekstual di kanan bawah.</p>
          <p className="mt-3 font-body text-sm text-muted">Joystick, Interaksi, dan Jeda dirancang untuk target sentuh minimal 44 px serta area aman layar.</p>
        </section>
      </div>

      <aside className="mt-6 rounded-panel border border-yellow/50 bg-yellow-soft p-5 sm:p-6"><h2 className="font-display text-xl font-bold text-ink">Tentang nilai simulasi</h2><p className="mt-2 font-body leading-relaxed text-ink">Angka indikator, Koin Eco, dan perubahan kota adalah <strong>nilai simulasi game</strong>. Angka tersebut bukan hasil pengukuran lingkungan nyata atau skor resmi SDGs. Progres permainan disimpan lokal di browser dan tidak tersinkron ke cloud.</p></aside>
      <div className="mt-8 flex flex-wrap gap-3"><PrimaryButton size="lg" onClick={() => navigate("world-map")}>Buka Peta Dunia <span aria-hidden="true">→</span></PrimaryButton><SecondaryButton variant="outline" size="lg" onClick={launchPractice}>Ulangi tutorial interaktif</SecondaryButton></div>
    </main>
  );
}
