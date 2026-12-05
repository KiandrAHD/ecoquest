import type { LevelHotspot } from "@/game/art/districtLayout";

/**
 * Interaksi hotspot: geometri jangkauan yang murni dan bisa diuji.
 *
 * Dipakai `WorldScene` untuk memutuskan hotspot terdekat yang bisa
 * diinteraksikan. Semua percabangan (deteksi, tombol E, feedback "belum dalam
 * radius") membaca aturan yang sama, sehingga hotspot tidak pernah "terlihat
 * dekat" tetapi gagal saat E ditekan.
 */

/** Jangkauan cadangan bila sebuah hotspot tidak mendeklarasikan radius. */
export const DEFAULT_INTERACT_RADIUS = 96;

/** Titik acuan pemain sedikit di atas kakinya, sama seperti collision. */
export const PLAYER_INTERACT_OFFSET = -10;

/** Radius efektif sebuah hotspot; radius tak valid jatuh ke default. */
export function hotspotRange(hotspot: Pick<LevelHotspot, "radius">): number {
  return hotspot.radius > 0 ? hotspot.radius : DEFAULT_INTERACT_RADIUS;
}

/** Jarak layar antara titik interaksi pemain dan hotspot. */
export function distanceToHotspot(playerX: number, playerY: number, hotspot: LevelHotspot): number {
  return Math.hypot(playerX - hotspot.x, playerY + PLAYER_INTERACT_OFFSET - hotspot.y);
}

/** True bila pemain berada di dalam radius interaksi hotspot ini. */
export function isWithinInteractRange(playerX: number, playerY: number, hotspot: LevelHotspot): boolean {
  return distanceToHotspot(playerX, playerY, hotspot) < hotspotRange(hotspot);
}

/** Hotspot terdekat yang berada dalam radiusnya, atau null bila tidak ada. */
export function findNearestHotspot(
  playerX: number,
  playerY: number,
  hotspots: readonly LevelHotspot[],
): LevelHotspot | null {
  let nearest: LevelHotspot | null = null;
  let nearestDistance = Number.POSITIVE_INFINITY;
  for (const hotspot of hotspots) {
    const distance = distanceToHotspot(playerX, playerY, hotspot);
    if (distance < hotspotRange(hotspot) && distance < nearestDistance) {
      nearest = hotspot;
      nearestDistance = distance;
    }
  }
  return nearest;
}
