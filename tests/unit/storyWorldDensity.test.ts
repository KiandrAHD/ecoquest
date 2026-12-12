import { describe, expect, it } from "vitest";
import { getStoryRegionMap, STORY_REGION_MAPS } from "@/data/story-mode/regionMaps";
import { expandStoryRegionMap } from "@/data/story-mode/storyWorldScatter";

/**
 * Density + composition contract for the world redesign.
 *
 * The redesign must make every region read as a built environment, not a bare
 * grass field. These assertions lock in the rendered-prop budget per region so
 * a later edit cannot silently strip a biome back to an empty field.
 */
const DENSITY: Record<string, { min: number; max: number }> = {
  "greenhaven-village": { min: 95, max: 125 },
  "whispering-woods": { min: 145, max: 190 },
  "silverstream-river": { min: 90, max: 125 },
  "emberfield-town": { min: 110, max: 145 },
  "sunpeak-highlands": { min: 95, max: 125 },
  "forgotten-sanctuary": { min: 100, max: 135 },
};

describe("story region prop density", () => {
  for (const [regionId, range] of Object.entries(DENSITY)) {
    it(`${regionId} renders ${range.min}-${range.max} props`, () => {
      const map = getStoryRegionMap(regionId);
      expect(map, `missing map ${regionId}`).toBeTruthy();
      const count = map!.props.length;
      expect(count, `${regionId} has ${count} props`).toBeGreaterThanOrEqual(range.min);
      expect(count, `${regionId} has ${count} props`).toBeLessThanOrEqual(range.max);
    });
  }
});

describe("deterministic scatter", () => {
  it("produces the exact same layout on repeated expansion", () => {
    const base = STORY_REGION_MAPS[0];
    const authored = { ...base, props: base.props.filter((p) => !p.scattered) };
    const a = expandStoryRegionMap(authored, { seed: 4242, ground: { target: 12, entries: [{ kind: "flowers", weight: 1, ground: true }] } });
    const b = expandStoryRegionMap(authored, { seed: 4242, ground: { target: 12, entries: [{ kind: "flowers", weight: 1, ground: true }] } });
    expect(b.props).toEqual(a.props);
  });

  it("never scatters a prop onto an authored path tile", () => {
    for (const map of STORY_REGION_MAPS) {
      const pathTiles = new Set<string>();
      for (const block of map.paths) {
        for (let y = block.y; y < block.y + block.h; y += 1) {
          for (let x = block.x; x < block.x + block.w; x += 1) pathTiles.add(`${x},${y}`);
        }
      }
      for (const prop of map.props) {
        if (!prop.scattered) continue;
        expect(pathTiles.has(`${prop.x},${prop.y}`), `${map.regionId} scatter on path at ${prop.x},${prop.y}`).toBe(false);
      }
    }
  });
});
