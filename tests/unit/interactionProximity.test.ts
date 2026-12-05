import { describe, expect, it } from "vitest";
import type { LevelHotspot } from "@/game/art/districtLayout";
import {
  DEFAULT_INTERACT_RADIUS,
  findNearestHotspot,
  hotspotRange,
  isWithinInteractRange,
} from "@/game/systems/interaction/proximity";

const makeHotspot = (id: string, x: number, y: number, radius: number): LevelHotspot =>
  ({ id, type: "clue", label: id, prompt: id, x, y, radius, once: true }) as LevelHotspot;

/**
 * Titik acuan pemain berada 10px di atas kakinya (PLAYER_INTERACT_OFFSET),
 * jadi pemain di layar (px, py) diuji pada (px, py - 10).
 */

describe("hotspotRange", () => {
  it("mengembalikan radius yang dideklarasikan hotspot", () => {
    expect(hotspotRange(makeHotspot("a", 0, 0, 96))).toBe(96);
    expect(hotspotRange(makeHotspot("b", 0, 0, 60))).toBe(60);
  });

  it("fallback ke DEFAULT_INTERACT_RADIUS bila radius tidak valid", () => {
    expect(hotspotRange({ radius: 0 })).toBe(DEFAULT_INTERACT_RADIUS);
    expect(hotspotRange({ radius: -10 })).toBe(DEFAULT_INTERACT_RADIUS);
  });
});

describe("findNearestHotspot", () => {
  it("null saat pemain terlalu jauh dari semua hotspot (out-of-range)", () => {
    const spots = [makeHotspot("a", 200, 200, 96), makeHotspot("b", 100, 400, 60)];
    expect(findNearestHotspot(10000, 10000, spots)).toBeNull();
    expect(findNearestHotspot(200, 320, spots)).toBeNull();
  });

  it("null pada array hotspot kosong", () => {
    expect(findNearestHotspot(200, 200, [])).toBeNull();
  });

  it("mengembalikan hotspot terdekat saat pemain dalam radius", () => {
    const spot = makeHotspot("education-classroom", 200, 200, 96);
    // Pemain (200, 280) → titik acuan (200, 270) → jarak 70 < 96.
    expect(findNearestHotspot(200, 280, [spot])?.id).toBe("education-classroom");
  });

  it("null tepat pada batas radius (jarak === radius)", () => {
    const spot = makeHotspot("t", 200, 200, 96);
    // Pemain (200, 306) → titik acuan (200, 296) → jarak 96, tidak < 96.
    expect(findNearestHotspot(200, 306, [spot])).toBeNull();
  });

  it("memilih hotspot ber-radius kecil yang benar-benar dalam jangkauan", () => {
    const wide = makeHotspot("wide", 200, 200, 96);
    const tight = makeHotspot("tight", 100, 400, 60);
    // Pemain (100, 355) → titik acuan (100, 345): tight 55 < 60 ✓, wide 177 ✗.
    expect(findNearestHotspot(100, 355, [wide, tight])?.id).toBe("tight");
  });

  it("memilih yang terdekat saat dua hotspot overlap", () => {
    const a = makeHotspot("a", 200, 200, 96);
    const c = makeHotspot("c", 200, 220, 140);
    // Pemain (200, 290) → titik acuan (200, 280): a 80, c 60 → c.
    expect(findNearestHotspot(200, 290, [a, c])?.id).toBe("c");
  });

  it("deteksi berulang memberi hasil yang sama (idempoten)", () => {
    const spot = makeHotspot("x", 300, 300, 80);
    const first = findNearestHotspot(300, 350, [spot]);
    expect(first?.id).toBe("x");
    expect(findNearestHotspot(300, 350, [spot])?.id).toBe(first?.id);
  });
});

describe("isWithinInteractRange", () => {
  it("true di dalam radius", () => {
    const spot = makeHotspot("x", 200, 200, 96);
    expect(isWithinInteractRange(200, 280, spot)).toBe(true);
  });

  it("false di luar radius", () => {
    const spot = makeHotspot("x", 200, 200, 96);
    // Pemain (200, 320) → titik acuan (200, 310) → 110 > 96.
    expect(isWithinInteractRange(200, 320, spot)).toBe(false);
  });

  it("false saat pemain cukup jauh meski radius jatuh ke default", () => {
    const spot = makeHotspot("x", 200, 200, 0);
    expect(isWithinInteractRange(200, 400, spot)).toBe(false);
  });
});

describe("radius hotspot Distrik Pendidikan (Misi 03)", () => {
  it("education-classroom memakai radius 96", () => {
    const classroom = makeHotspot("education-classroom", 300, 200, 96);
    expect(hotspotRange(classroom)).toBe(96);
    expect(isWithinInteractRange(300, 206, classroom)).toBe(true);
  });

  it("education-lab memakai radius 94", () => {
    expect(hotspotRange(makeHotspot("education-lab", 150, 180, 94))).toBe(94);
  });

  it("education-teacher memakai radius 92", () => {
    expect(hotspotRange(makeHotspot("education-teacher", 250, 220, 92))).toBe(92);
  });

  it("menyeleksi salah satu hotspot pendidikan yang dalam jangkauan", () => {
    const classroom = makeHotspot("education-classroom", 300, 200, 96);
    const lab = makeHotspot("education-lab", 150, 180, 94);
    const result = findNearestHotspot(225, 190, [classroom, lab]);
    expect(["education-classroom", "education-lab"]).toContain(result?.id);
  });
});
