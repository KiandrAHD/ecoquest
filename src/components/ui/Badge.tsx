import type { MissionStatus } from "@/types";

interface BadgeProps {
  status: MissionStatus | "info";
  label?: string;
  className?: string;
}

const STATUS_STYLES: Record<BadgeProps["status"], { bg: string; text: string; label: string }> = {
  available: { bg: "bg-mint border-forest/40 text-forest", text: "Tersedia", label: "Tersedia" },
  active: { bg: "bg-forest text-paper", text: "Aktif", label: "Aktif" },
  locked: { bg: "bg-cream border border-border text-muted", text: "Terkunci", label: "Terkunci" },
  completed: { bg: "bg-leaf text-paper", text: "Selesai", label: "Selesai" },
  supporting: { bg: "bg-mint border border-forest/40 text-forest", text: "Pusat Pendukung", label: "Pusat Pendukung" },
  info: { bg: "bg-yellow-soft border border-yellow/40 text-ink", text: "Info", label: "Info" },
};

export function Badge({ status, label, className = "" }: BadgeProps) {
  const style = STATUS_STYLES[status];
  return (
    <span
      className={`inline-flex items-center gap-1 px-3 py-1 rounded-badge text-sm font-body font-semibold border ${style.bg} ${className}`}
    >
      {label ?? style.label}
    </span>
  );
}
