import { describe, expect, it } from "vitest";
import { getStoryRegionMap } from "@/data/story-mode/regionMaps";
import { STORY_PLAYER_FOOTPRINT, makeTileWalkable, storyCollisionPixels, storyTileWalkable } from "@/data/story-mode/storyMapCollision";
import { canStandAt } from "@/game/scenes/story/storyGeometry";
import { planStoryRoute, toTile } from "@/features/story-mode/storyNavigation";
import { findGridPath } from "@/game/systems/navigation/gridAStar";

const map = getStoryRegionMap("silverstream-river")!;
const walkable = makeTileWalkable(map);
const player = { x: map.spawn.tileX * map.tileSize + map.tileSize / 2, y: map.spawn.tileY * map.tileSize + map.tileSize / 2 };

function routeTo(id: string, label: string, x: number, y: number) {
  return planStoryRoute({
    map,
    player,
    objective: { id, type: "interact", targetId: id, description: label },
    target: { id, label, x, y },
  });
}

describe("Silverstream collision and navigation", () => {
  it("keeps water blocked and both bridge decks traversable by player footprint", () => {
    expect(walkable(20, 14)).toBe(false);
    for (const bridge of map.bridges) {
      const x = bridge.x + 1;
      const y = bridge.y + Math.floor(bridge.h / 2);
      expect(storyTileWalkable(map, x, y)).toBe(true);
      expect(canStandAt(x * 32 + 16, y * 32 + 16, STORY_PLAYER_FOOTPRINT, map.cols * 32, map.rows * 32, storyCollisionPixels(map))).toBe(true);
    }
  });

  it("connects both bridge approaches to north and south shores", () => {
    for (const bridge of map.bridges) {
      const x = bridge.x + 1;
      expect(walkable(x, bridge.y - 1)).toBe(true);
      const southApproach = bridge.y + bridge.h - 1;
      expect(walkable(x, southApproach)).toBe(true);
      expect(
        findGridPath(
          { x, y: bridge.y - 1 },
          { x, y: southApproach },
          { width: map.cols, height: map.rows, isWalkable: (tile) => walkable(tile.x, tile.y) },
        ),
      ).not.toBeNull();
    }
  });

  it("routes from spawn to upstream and downstream samples without crossing water", () => {
    const upstream = routeTo("river-sample-upstream", "Titik Hulu", 10 * 32, 20 * 32);
    const downstream = routeTo("river-sample-downstream", "Titik Hilir", 36 * 32, 19 * 32);
    expect(upstream.state).toBe("path");
    expect(downstream.state).toBe("path");
    const fullPath = findGridPath(toTile(map, player.x, player.y), { x: 36, y: 19 }, {
      width: map.cols,
      height: map.rows,
      isWalkable: (tile) => walkable(tile.x, tile.y),
    });
    expect(fullPath?.some((tile) => tile.x >= 30 && tile.x < 33 && tile.y >= 12 && tile.y < 18)).toBe(true);
    for (const tile of [...(fullPath ?? []), ...upstream.waypoints]) expect(walkable(tile.x, tile.y)).toBe(true);
  });

  it("keeps downstream interaction area open", () => {
    expect(walkable(36, 19)).toBe(true);
    expect(walkable(35, 19)).toBe(true);
    expect(walkable(37, 19)).toBe(true);
  });
});
