import type { MissionStatus } from "@/types";

interface BadgeProps {
  status: MissionStatus | "info";
  label?: string;
  className?: string;
}

/**
 * Status badge. Every state pairs color with a text label or icon so status
 * never relies on color alone (design spec section 14.2).
 */
const STATUS_STYLES: Record<BadgeProps["status"], { bg: string; label: string; icon: string }> = {
  available: { bg: "bg-mint border-forest/40 text-forest", label: "Tersedia", icon: "▶" },
  active: { bg: "bg-forest text-paper", label: "Aktif", icon: "●" },
  locked: { bg: "bg-cream border border-border text-muted", label: "Terkunci", icon: "🔒" },
  completed: { bg: "bg-leaf text-paper", label: "Selesai", icon: "✓" },
  supporting: { bg: "bg-mint border border-forest/40 text-forest", label: "Pusat Pendukung", icon: "◇" },
  info: { bg: "bg-yellow-soft border border-yellow/40 text-ink", label: "Info", icon: "ℹ" },
};

export function Badge({ status, label, className = "" }: BadgeProps) {
  const style = STATUS_STYLES[status];
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-badge border px-3 py-1 font-body text-sm font-semibold ${style.bg} ${className}`}
    >
      <span aria-hidden="true">{style.icon}</span>
      {label ?? style.label}
    </span>
  );
}
