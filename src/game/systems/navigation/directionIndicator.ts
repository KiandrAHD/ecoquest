/**
 * Indikator arah objective (panah tepi layar).
 *
 * Fungsi murni: hanya menghitung dari rectangle viewport dan posisi target,
 * tanpa menyentuh Phaser. Kamera tidak pernah dibaca di sini, sehingga logika
 * arah mudah diuji dan tidak rusak oleh zoom/scroll.
 *
 * Catatan koordinat: kamera ECOQUEST tanpa rotasi dan ber-zoom seragam, jadi
 * sudut di ruang dunia identik dengan sudut di layar. Karena itu panah dapat
 * dihitung di ruang dunia dan digambar apa adanya.
 */

export interface RectLike {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface DirectionIndicator {
  /** Titik tepi (ruang dunia) tempat panah digambar. */
  x: number;
  y: number;
  /** Sudut radian menuju target, dari titik tepi. */
  angle: number;
  /** Jarak dunia dari pusat viewport ke target. */
  distance: number;
}

/** True bila target berada di dalam viewport (dengan margin toleransi). */
export function isWithinView(target: { x: number; y: number }, view: RectLike, margin = 0): boolean {
  return (
    target.x >= view.x + margin &&
    target.x <= view.x + view.width - margin &&
    target.y >= view.y + margin &&
    target.y <= view.y + view.height - margin
  );
}

/**
 * Menghitung panah tepi layar untuk target yang berada di luar viewport.
 *
 * Mengembalikan `null` bila target sudah terlihat, sehingga beacon dunia saja
 * yang ditampilkan (tidak ada panah ganda).
 */
export function computeDirectionIndicator(
  target: { x: number; y: number },
  view: RectLike,
  margin = 56,
): DirectionIndicator | null {
  const halfW = view.width / 2;
  const halfH = view.height / 2;
  const cx = view.x + halfW;
  const cy = view.y + halfH;

  const left = view.x + margin;
  const right = view.x + view.width - margin;
  const top = view.y + margin;
  const bottom = view.y + view.height - margin;

  if (isWithinView(target, view, margin)) return null;

  const dx = target.x - cx;
  const dy = target.y - cy;
  const distance = Math.hypot(dx, dy);
  if (distance === 0) return null;

  // Cari t terbesar pada segmen pusat->target yang masih di dalam rect inset.
  let t = 1;
  if (dx > 0) t = Math.min(t, (right - cx) / dx);
  else if (dx < 0) t = Math.min(t, (left - cx) / dx);
  if (dy > 0) t = Math.min(t, (bottom - cy) / dy);
  else if (dy < 0) t = Math.min(t, (top - cy) / dy);

  t = Math.max(0, Math.min(1, t));
  const x = cx + dx * t;
  const y = cy + dy * t;
  const angle = Math.atan2(target.y - y, target.x - x);
  return { x, y, angle, distance };
}
