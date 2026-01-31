// src/app/world/hex/hexMath.test.ts
// Unit tests for hex math functions

import { describe, it, expect } from "vitest";
import {
  axialToCube,
  cubeToAxial,
  hexToWorld,
  worldToHex,
  hexRound,
  hexDistance,
  hexNeighbors,
  hexInDirection,
  hexesInRange,
  hexRing,
  hexSpiral,
  hexLine,
  hexKey,
  parseHexKey,
  hexEquals,
  HEX_DIRECTIONS,
  HEX_SIZE,
} from "./hexMath";

describe("hexMath", () => {
  describe("coordinate conversions", () => {
    it("converts axial to cube and back", () => {
      const axial = { q: 3, r: -2 };
      const cube = axialToCube(axial);
      const backToAxial = cubeToAxial(cube);

      expect(cube.x).toBe(3);
      expect(cube.z).toBe(-2);
      expect(cube.y).toBe(-1); // y = -q - r
      expect(backToAxial.q).toBe(axial.q);
      expect(backToAxial.r).toBe(axial.r);
    });

    it("handles origin", () => {
      const origin = { q: 0, r: 0 };
      const cube = axialToCube(origin);

      expect(cube.x).toBe(0);
      expect(cube.y + 0).toBe(0); // Add 0 to convert -0 to +0
      expect(cube.z).toBe(0);
    });

    it("handles negative coordinates", () => {
      const axial = { q: -5, r: -3 };
      const cube = axialToCube(axial);

      expect(cube.x).toBe(-5);
      expect(cube.z).toBe(-3);
      expect(cube.y).toBe(8); // y = -(-5) - (-3) = 5 + 3 = 8
    });
  });

  describe("hexToWorld / worldToHex", () => {
    it("converts origin hex to world origin", () => {
      const world = hexToWorld({ q: 0, r: 0 });
      expect(world.x).toBeCloseTo(0);
      expect(world.z).toBeCloseTo(0);
      expect(world.y).toBe(0);
    });

    it("applies elevation", () => {
      const world = hexToWorld({ q: 0, r: 0 }, 5);
      expect(world.y).toBe(5);
    });

    it("round-trips hex through world coordinates", () => {
      const original = { q: 4, r: -2 };
      const world = hexToWorld(original);
      const recovered = worldToHex(world);

      expect(recovered.q).toBe(original.q);
      expect(recovered.r).toBe(original.r);
    });

    it("handles large coordinates", () => {
      const original = { q: 100, r: -50 };
      const world = hexToWorld(original);
      const recovered = worldToHex(world);

      expect(recovered.q).toBe(original.q);
      expect(recovered.r).toBe(original.r);
    });
  });

  describe("hexRound", () => {
    it("rounds fractional coordinates to nearest hex", () => {
      const rounded = hexRound({ q: 0.3, r: 0.2 });
      expect(rounded.q).toBe(0);
      expect(rounded.r).toBe(0);
    });

    it("handles edge cases near hex boundaries", () => {
      const rounded = hexRound({ q: 0.49, r: 0.49 });
      expect(hexEquals(rounded, { q: 0, r: 1 }) || hexEquals(rounded, { q: 1, r: 0 }) || hexEquals(rounded, { q: 0, r: 0 })).toBe(true);
    });

    it("rounds negative fractional coordinates", () => {
      const rounded = hexRound({ q: -0.3, r: -0.2 });
      expect(rounded.q + 0).toBe(0); // Add 0 to convert -0 to +0
      expect(rounded.r + 0).toBe(0);
    });
  });

  describe("hexDistance", () => {
    it("returns 0 for same hex", () => {
      expect(hexDistance({ q: 5, r: 3 }, { q: 5, r: 3 })).toBe(0);
    });

    it("returns 1 for adjacent hexes", () => {
      const center = { q: 0, r: 0 };
      for (const dir of HEX_DIRECTIONS) {
        const neighbor = { q: dir.q, r: dir.r };
        expect(hexDistance(center, neighbor)).toBe(1);
      }
    });

    it("calculates distance correctly for distant hexes", () => {
      expect(hexDistance({ q: 0, r: 0 }, { q: 3, r: 0 })).toBe(3);
      expect(hexDistance({ q: 0, r: 0 }, { q: 0, r: 4 })).toBe(4);
      expect(hexDistance({ q: 0, r: 0 }, { q: 2, r: 2 })).toBe(4);
    });

    it("handles negative coordinates", () => {
      expect(hexDistance({ q: -3, r: -2 }, { q: 3, r: 2 })).toBe(10);
    });

    it("is symmetric", () => {
      const a = { q: 5, r: -3 };
      const b = { q: -2, r: 7 };
      expect(hexDistance(a, b)).toBe(hexDistance(b, a));
    });
  });

  describe("hexNeighbors", () => {
    it("returns 6 neighbors", () => {
      const neighbors = hexNeighbors({ q: 0, r: 0 });
      expect(neighbors).toHaveLength(6);
    });

    it("all neighbors are distance 1 from center", () => {
      const center = { q: 3, r: -2 };
      const neighbors = hexNeighbors(center);
      for (const neighbor of neighbors) {
        expect(hexDistance(center, neighbor)).toBe(1);
      }
    });

    it("returns correct neighbor coordinates", () => {
      const neighbors = hexNeighbors({ q: 0, r: 0 });
      const expected = [
        { q: 1, r: 0 },
        { q: 1, r: -1 },
        { q: 0, r: -1 },
        { q: -1, r: 0 },
        { q: -1, r: 1 },
        { q: 0, r: 1 },
      ];
      expect(neighbors).toEqual(expected);
    });
  });

  describe("hexInDirection", () => {
    it("returns correct neighbor for each direction", () => {
      const center = { q: 0, r: 0 };
      for (let i = 0; i < 6; i++) {
        const neighbor = hexInDirection(center, i);
        expect(neighbor).toEqual(HEX_DIRECTIONS[i]);
      }
    });

    it("wraps direction index", () => {
      const center = { q: 0, r: 0 };
      expect(hexInDirection(center, 6)).toEqual(hexInDirection(center, 0));
      expect(hexInDirection(center, 7)).toEqual(hexInDirection(center, 1));
    });
  });

  describe("hexesInRange", () => {
    it("returns only center for range 0", () => {
      const hexes = hexesInRange({ q: 5, r: 3 }, 0);
      expect(hexes).toHaveLength(1);
      expect(hexes[0]).toEqual({ q: 5, r: 3 });
    });

    it("returns 7 hexes for range 1 (center + 6 neighbors)", () => {
      const hexes = hexesInRange({ q: 0, r: 0 }, 1);
      expect(hexes).toHaveLength(7);
    });

    it("returns correct count for larger ranges", () => {
      // Count formula: 3*r*(r+1) + 1
      expect(hexesInRange({ q: 0, r: 0 }, 2)).toHaveLength(19);
      expect(hexesInRange({ q: 0, r: 0 }, 3)).toHaveLength(37);
    });

    it("all returned hexes are within range", () => {
      const center = { q: 2, r: -1 };
      const range = 3;
      const hexes = hexesInRange(center, range);
      for (const hex of hexes) {
        expect(hexDistance(center, hex)).toBeLessThanOrEqual(range);
      }
    });
  });

  describe("hexRing", () => {
    it("returns only center for radius 0", () => {
      const ring = hexRing({ q: 3, r: 2 }, 0);
      expect(ring).toHaveLength(1);
      expect(ring[0]).toEqual({ q: 3, r: 2 });
    });

    it("returns 6 hexes for radius 1", () => {
      const ring = hexRing({ q: 0, r: 0 }, 1);
      expect(ring).toHaveLength(6);
    });

    it("returns correct count for larger radii", () => {
      // Ring count formula: 6 * radius (for radius > 0)
      expect(hexRing({ q: 0, r: 0 }, 2)).toHaveLength(12);
      expect(hexRing({ q: 0, r: 0 }, 5)).toHaveLength(30);
    });

    it("all hexes in ring are exactly at the given distance", () => {
      const center = { q: 1, r: -2 };
      const radius = 4;
      const ring = hexRing(center, radius);
      for (const hex of ring) {
        expect(hexDistance(center, hex)).toBe(radius);
      }
    });
  });

  describe("hexSpiral", () => {
    it("returns only center for radius 0", () => {
      const spiral = hexSpiral({ q: 0, r: 0 }, 0);
      expect(spiral).toHaveLength(1);
      expect(spiral[0]).toEqual({ q: 0, r: 0 });
    });

    it("returns hexes from center outward", () => {
      const center = { q: 0, r: 0 };
      const spiral = hexSpiral(center, 2);

      // First hex should be center
      expect(spiral[0]).toEqual(center);

      // Should contain all hexes in range
      expect(spiral).toHaveLength(19); // 1 + 6 + 12
    });

    it("contains same hexes as hexesInRange", () => {
      const center = { q: 2, r: -1 };
      const radius = 3;
      const spiral = hexSpiral(center, radius);
      const range = hexesInRange(center, radius);

      expect(spiral).toHaveLength(range.length);

      // All spiral hexes should be in range
      for (const hex of spiral) {
        const found = range.some((h) => hexEquals(h, hex));
        expect(found).toBe(true);
      }
    });

    it("center is always first", () => {
      const center = { q: -3, r: 5 };
      const spiral = hexSpiral(center, 5);
      expect(spiral[0]).toEqual(center);
    });
  });

  describe("hexLine", () => {
    it("returns single hex for same start and end", () => {
      const line = hexLine({ q: 3, r: 2 }, { q: 3, r: 2 });
      expect(line).toHaveLength(1);
      expect(line[0]).toEqual({ q: 3, r: 2 });
    });

    it("returns correct number of hexes", () => {
      const a = { q: 0, r: 0 };
      const b = { q: 5, r: 0 };
      const line = hexLine(a, b);
      expect(line).toHaveLength(6); // distance + 1
    });

    it("starts and ends at correct hexes", () => {
      const a = { q: -2, r: 3 };
      const b = { q: 4, r: -1 };
      const line = hexLine(a, b);

      expect(line[0]).toEqual(a);
      expect(line[line.length - 1]).toEqual(b);
    });

    it("consecutive hexes are adjacent", () => {
      const line = hexLine({ q: 0, r: 0 }, { q: 3, r: 3 });
      for (let i = 0; i < line.length - 1; i++) {
        expect(hexDistance(line[i], line[i + 1])).toBeLessThanOrEqual(1);
      }
    });
  });

  describe("hexKey / parseHexKey", () => {
    it("creates consistent string keys", () => {
      expect(hexKey({ q: 5, r: -3 })).toBe("5,-3");
      expect(hexKey({ q: 0, r: 0 })).toBe("0,0");
      expect(hexKey({ q: -10, r: 20 })).toBe("-10,20");
    });

    it("parses keys back to coordinates", () => {
      const original = { q: 7, r: -4 };
      const key = hexKey(original);
      const parsed = parseHexKey(key);

      expect(parsed.q).toBe(original.q);
      expect(parsed.r).toBe(original.r);
    });

    it("round-trips correctly", () => {
      const hexes = [
        { q: 0, r: 0 },
        { q: 100, r: -50 },
        { q: -999, r: 999 },
      ];
      for (const hex of hexes) {
        expect(parseHexKey(hexKey(hex))).toEqual(hex);
      }
    });
  });

  describe("hexEquals", () => {
    it("returns true for equal coordinates", () => {
      expect(hexEquals({ q: 3, r: -2 }, { q: 3, r: -2 })).toBe(true);
    });

    it("returns false for different coordinates", () => {
      expect(hexEquals({ q: 3, r: -2 }, { q: 3, r: -1 })).toBe(false);
      expect(hexEquals({ q: 3, r: -2 }, { q: 2, r: -2 })).toBe(false);
    });

    it("handles zeros", () => {
      expect(hexEquals({ q: 0, r: 0 }, { q: 0, r: 0 })).toBe(true);
      expect(hexEquals({ q: 0, r: 0 }, { q: 0, r: 1 })).toBe(false);
    });
  });

  describe("edge cases", () => {
    it("handles very large coordinates", () => {
      const large = { q: 10000, r: -5000 };
      const neighbors = hexNeighbors(large);
      expect(neighbors).toHaveLength(6);
      expect(hexDistance(large, neighbors[0])).toBe(1);
    });

    it("hexes at boundary of range are included", () => {
      const center = { q: 0, r: 0 };
      const range = 5;
      const hexes = hexesInRange(center, range);
      const boundary = { q: 5, r: 0 };

      const found = hexes.some((h) => hexEquals(h, boundary));
      expect(found).toBe(true);
    });

    it("spiral order is deterministic", () => {
      const spiral1 = hexSpiral({ q: 0, r: 0 }, 3);
      const spiral2 = hexSpiral({ q: 0, r: 0 }, 3);

      expect(spiral1).toEqual(spiral2);
    });
  });
});
