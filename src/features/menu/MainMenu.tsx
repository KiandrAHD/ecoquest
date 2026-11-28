import { EcoMascot } from "@/components/ui/EcoMascot";
import { PrimaryButton } from "@/components/ui/PrimaryButton";
import { SecondaryButton } from "@/components/ui/SecondaryButton";
import { useAppStore } from "@/stores/appStore";

export function MainMenu() {
  const navigate = useAppStore((s) => s.navigate);
  return <main className="min-h-[calc(100vh-65px)] bg-gradient-to-b from-mint to-cream px-4 py-12 sm:px-6"><div className="mx-auto max-w-xl rounded-card border border-border bg-paper p-8 text-center shadow-xl shadow-forest/10"><EcoMascot size={112} mood="talk" className="mx-auto"/><p className="mt-4 font-body text-sm font-bold text-leaf">SELAMAT DATANG, YOUNG FUTURE ARCHITECT</p><h1 className="mt-2 font-display text-4xl font-bold text-ink">Siap membantu Nusantara Valley?</h1><p className="mx-auto mt-4 max-w-md font-body text-muted">Mulai dari peta dunia, temukan masalah, lalu pelajari cara membuat pilihan yang lebih baik.</p><div className="mt-8 grid gap-3"><PrimaryButton onClick={() => navigate("world-map")}>Mulai Petualangan <span aria-hidden="true">→</span></PrimaryButton><SecondaryButton variant="outline" onClick={() => navigate("how-to-play")}>Cara Bermain</SecondaryButton><SecondaryButton variant="ghost" disabled title="Penyimpanan progres akan hadir pada Phase 2">Lanjutkan Petualangan — belum ada save</SecondaryButton></div><p className="mt-6 rounded-badge bg-mint p-3 font-body text-sm text-muted">Prototipe Phase 1. Simpan progres, pengaturan, dan gameplay lengkap belum tersedia.</p></div></main>;
}
