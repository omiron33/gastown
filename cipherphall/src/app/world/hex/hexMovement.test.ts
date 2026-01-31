// src/app/world/hex/hexMovement.test.ts
// Tests for hex movement system

import { describe, it, expect } from "vitest";
import {
  findPath,
  isInBounds,
  getValidMoves,
  isValidMove,
  wasdToHexDirection,
  getWasdTarget,
  hexDirectionToFacing,
  createOccupiedCheck,
  createEntityOccupiedCheck,
  validatePath,
  processMovementQueue,
  HEX_DIRECTION_NAMES,
} from "./hexMovement";
import { hexDistance, hexEquals } from "./hexMath";
import { HUB_HEX_BOUNDS } from "./hexPoi";

describe("hexMovement", () => {
  describe("findPath (A*)", () => {
    it("finds direct path between adjacent hexes", () => {
      const from = { q: 0, r: 0 };
      const to = { q: 1, r: 0 };
      const path = findPath(from, to);

      expect(path).not.toBeNull();
      expect(path!.length).toBe(2);
      expect(hexEquals(path![0], from)).toBe(true);
      expect(hexEquals(path![1], to)).toBe(true);
    });

    it("finds path around obstacles", () => {
      const from = { q: 0, r: 0 };
      const to = { q: 2, r: 0 };
      const blocked = { q: 1, r: 0 };

      const path = findPath(from, to, (coord) => hexEquals(coord, blocked));

      expect(path).not.toBeNull();
      expect(path!.length).toBeGreaterThan(2); // Must go around
      expect(path!.some((h) => hexEquals(h, blocked))).toBe(false);
    });

    it("returns null when no path exists", () => {
      const from = { q: 0, r: 0 };
      const to = { q: 3, r: 0 };

      // Use small bounds and block all exits from start
      const smallBounds = { minQ: -1, maxQ: 4, minR: -1, maxR: 1, width: 6, height: 3 };

      // Block the column at q=1, creating a wall
      const isBlocked = (coord: { q: number; r: number }) => coord.q === 1;

      const path = findPath(from, to, isBlocked, smallBounds, 20, 100);
      expect(path).toBeNull();
    });

    it("returns path of length 1 when start equals goal", () => {
      const pos = { q: 3, r: -2 };
      const path = findPath(pos, pos);

      expect(path).not.toBeNull();
      expect(path!.length).toBe(1);
      expect(hexEquals(path![0], pos)).toBe(true);
    });

    it("respects max path length", () => {
      const from = { q: 0, r: 0 };
      const to = { q: 10, r: 0 };

      const path = findPath(from, to, () => false, HUB_HEX_BOUNDS, 5);

      // Should either be null or respect limit
      if (path) {
        expect(path.length).toBeLessThanOrEqual(6); // 5 hops + start
      }
    });

    it("path has consecutive adjacent hexes", () => {
      const from = { q: 0, r: 0 };
      const to = { q: 5, r: 3 };
      const path = findPath(from, to);

      expect(path).not.toBeNull();
      for (let i = 0; i < path!.length - 1; i++) {
        expect(hexDistance(path![i], path![i + 1])).toBe(1);
      }
    });
  });

  describe("isInBounds", () => {
    it("returns true for hexes within bounds", () => {
      expect(isInBounds({ q: 0, r: 0 })).toBe(true);
      expect(isInBounds({ q: 5, r: 5 })).toBe(true);
      expect(isInBounds({ q: -5, r: -5 })).toBe(true);
    });

    it("returns false for hexes outside bounds", () => {
      expect(isInBounds({ q: 100, r: 0 })).toBe(false);
      expect(isInBounds({ q: 0, r: 100 })).toBe(false);
      expect(isInBounds({ q: -100, r: 0 })).toBe(false);
    });

    it("respects custom bounds", () => {
      const smallBounds = { minQ: -2, maxQ: 2, minR: -2, maxR: 2, width: 5, height: 5 };
      expect(isInBounds({ q: 1, r: 1 }, smallBounds)).toBe(true);
      expect(isInBounds({ q: 3, r: 0 }, smallBounds)).toBe(false);
    });
  });

  describe("getValidMoves", () => {
    it("returns valid adjacent moves", () => {
      const moves = getValidMoves({ q: 0, r: 0 });

      expect(moves.length).toBeGreaterThan(0);
      expect(moves.length).toBeLessThanOrEqual(6);

      moves.forEach((move) => {
        expect(move.cost).toBe(1);
        expect(move.direction).toBeGreaterThanOrEqual(0);
        expect(move.direction).toBeLessThan(6);
      });
    });

    it("excludes occupied hexes", () => {
      const occupied = new Set(["1,0"]);
      const isOccupied = createOccupiedCheck(occupied);

      const moves = getValidMoves({ q: 0, r: 0 }, isOccupied);

      expect(moves.some((m) => m.coord.q === 1 && m.coord.r === 0)).toBe(false);
    });

    it("excludes out-of-bounds hexes", () => {
      const smallBounds = { minQ: 0, maxQ: 1, minR: 0, maxR: 1, width: 2, height: 2 };
      const moves = getValidMoves({ q: 0, r: 0 }, () => false, smallBounds);

      moves.forEach((move) => {
        expect(isInBounds(move.coord, smallBounds)).toBe(true);
      });
    });
  });

  describe("isValidMove", () => {
    it("returns true for valid adjacent move", () => {
      expect(isValidMove({ q: 0, r: 0 }, { q: 1, r: 0 })).toBe(true);
    });

    it("returns false for non-adjacent move", () => {
      expect(isValidMove({ q: 0, r: 0 }, { q: 2, r: 0 })).toBe(false);
    });

    it("returns false for out-of-bounds move", () => {
      const smallBounds = { minQ: 0, maxQ: 0, minR: 0, maxR: 0, width: 1, height: 1 };
      expect(isValidMove({ q: 0, r: 0 }, { q: 1, r: 0 }, () => false, smallBounds)).toBe(false);
    });

    it("returns false for occupied move", () => {
      expect(isValidMove({ q: 0, r: 0 }, { q: 1, r: 0 }, () => true)).toBe(false);
    });
  });

  describe("wasdToHexDirection", () => {
    it("maps forward to correct direction at yaw 0", () => {
      const dir = wasdToHexDirection("forward", 0);
      expect(dir).toBe(2); // Northwest
    });

    it("maps back to opposite of forward", () => {
      const forward = wasdToHexDirection("forward", 0);
      const back = wasdToHexDirection("back", 0);
      expect((back - forward + 6) % 6).toBe(3); // 180 degrees apart
    });

    it("maps left/right orthogonally", () => {
      const left = wasdToHexDirection("left", 0);
      const right = wasdToHexDirection("right", 0);
      expect((right - left + 6) % 6).toBe(3); // 180 degrees apart
    });

    it("rotates with camera yaw", () => {
      const dir0 = wasdToHexDirection("forward", 0);
      const dirPi = wasdToHexDirection("forward", Math.PI);

      // Should be 180 degrees rotated
      expect((dirPi - dir0 + 6) % 6).toBe(3);
    });

    it("handles full 360 rotation", () => {
      const dir0 = wasdToHexDirection("right", 0);
      const dir2Pi = wasdToHexDirection("right", Math.PI * 2);
      expect(dir0).toBe(dir2Pi);
    });
  });

  describe("getWasdTarget", () => {
    it("returns adjacent hex in WASD direction", () => {
      const from = { q: 0, r: 0 };
      const target = getWasdTarget(from, "forward", 0);

      expect(hexDistance(from, target)).toBe(1);
    });

    it("different directions give different targets", () => {
      const from = { q: 0, r: 0 };
      const forward = getWasdTarget(from, "forward", 0);
      const back = getWasdTarget(from, "back", 0);
      const left = getWasdTarget(from, "left", 0);
      const right = getWasdTarget(from, "right", 0);

      // All should be different
      expect(hexEquals(forward, back)).toBe(false);
      expect(hexEquals(left, right)).toBe(false);
      expect(hexEquals(forward, left)).toBe(false);
    });
  });

  describe("hexDirectionToFacing", () => {
    it("returns angle in radians", () => {
      for (let dir = 0; dir < 6; dir++) {
        const facing = hexDirectionToFacing(dir);
        expect(typeof facing).toBe("number");
        expect(Number.isFinite(facing)).toBe(true);
      }
    });

    it("directions are evenly spaced", () => {
      const facings = Array.from({ length: 6 }, (_, i) => hexDirectionToFacing(i));

      for (let i = 0; i < 5; i++) {
        const diff = facings[i + 1] - facings[i];
        expect(diff).toBeCloseTo(Math.PI / 3, 5);
      }
    });
  });

  describe("createOccupiedCheck", () => {
    it("returns true for occupied hexes", () => {
      const occupied = new Set(["0,0", "1,2", "-3,5"]);
      const check = createOccupiedCheck(occupied);

      expect(check({ q: 0, r: 0 })).toBe(true);
      expect(check({ q: 1, r: 2 })).toBe(true);
      expect(check({ q: -3, r: 5 })).toBe(true);
    });

    it("returns false for unoccupied hexes", () => {
      const occupied = new Set(["0,0"]);
      const check = createOccupiedCheck(occupied);

      expect(check({ q: 1, r: 0 })).toBe(false);
      expect(check({ q: 5, r: 5 })).toBe(false);
    });
  });

  describe("createEntityOccupiedCheck", () => {
    it("marks entity positions as occupied", () => {
      const entities = [
        { hex: { q: 0, r: 0 } },
        { hex: { q: 3, r: -2 } },
      ];
      const check = createEntityOccupiedCheck(entities);

      expect(check({ q: 0, r: 0 })).toBe(true);
      expect(check({ q: 3, r: -2 })).toBe(true);
      expect(check({ q: 1, r: 1 })).toBe(false);
    });
  });

  describe("validatePath", () => {
    it("validates a valid path", () => {
      const path = [
        { q: 0, r: 0 },
        { q: 1, r: 0 },
        { q: 2, r: 0 },
      ];
      const result = validatePath(path);

      expect(result.valid).toBe(true);
      expect(result.path).toEqual(path);
    });

    it("rejects empty path", () => {
      const result = validatePath([]);
      expect(result.valid).toBe(false);
      expect(result.reason).toBe("no-path");
    });

    it("rejects non-adjacent steps", () => {
      const path = [
        { q: 0, r: 0 },
        { q: 3, r: 0 }, // Not adjacent!
      ];
      const result = validatePath(path);

      expect(result.valid).toBe(false);
      expect(result.reason).toBe("no-path");
    });

    it("rejects path through occupied hex", () => {
      const path = [
        { q: 0, r: 0 },
        { q: 1, r: 0 },
        { q: 2, r: 0 },
      ];
      const isOccupied = (coord: { q: number; r: number }) =>
        coord.q === 1 && coord.r === 0;

      const result = validatePath(path, isOccupied);

      expect(result.valid).toBe(false);
      expect(result.reason).toBe("occupied");
      expect(result.blockedAt).toEqual({ q: 1, r: 0 });
    });
  });

  describe("processMovementQueue", () => {
    it("returns null for empty queue", () => {
      const result = processMovementQueue({ q: 0, r: 0 }, []);
      expect(result.nextHex).toBeNull();
      expect(result.remainingQueue).toEqual([]);
    });

    it("processes WASD move", () => {
      const result = processMovementQueue(
        { q: 0, r: 0 },
        [{ type: "wasd", direction: "forward", cameraYaw: 0 }]
      );

      expect(result.nextHex).not.toBeNull();
      expect(result.remainingQueue).toEqual([]);
    });

    it("processes path move", () => {
      const result = processMovementQueue(
        { q: 0, r: 0 },
        [{ type: "path", target: { q: 3, r: 0 } }]
      );

      expect(result.nextHex).not.toBeNull();
      expect(hexDistance({ q: 0, r: 0 }, result.nextHex!)).toBe(1);
    });

    it("skips invalid moves", () => {
      // All neighbors blocked
      const result = processMovementQueue(
        { q: 0, r: 0 },
        [{ type: "wasd", direction: "forward", cameraYaw: 0 }],
        () => true // All blocked
      );

      expect(result.nextHex).toBeNull();
    });
  });

  describe("edge cases", () => {
    it("handles pathfinding at grid boundary", () => {
      const bounds = { minQ: 0, maxQ: 5, minR: 0, maxR: 5, width: 6, height: 6 };
      const path = findPath(
        { q: 0, r: 0 },
        { q: 5, r: 0 },
        () => false,
        bounds
      );

      expect(path).not.toBeNull();
      path!.forEach((hex) => {
        expect(isInBounds(hex, bounds)).toBe(true);
      });
    });

    it("handles diagonal movement correctly", () => {
      const path = findPath(
        { q: 0, r: 0 },
        { q: 3, r: 3 }
      );

      expect(path).not.toBeNull();
      // All steps should be adjacent
      for (let i = 0; i < path!.length - 1; i++) {
        expect(hexDistance(path![i], path![i + 1])).toBe(1);
      }
    });

    it("finds path with many obstacles", () => {
      // Create a maze-like obstacle pattern
      const obstacles = new Set([
        "1,0", "1,1", "1,2",
        "-1,0", "-1,1", "-1,2",
      ]);
      const isBlocked = createOccupiedCheck(obstacles);

      const path = findPath(
        { q: 0, r: 0 },
        { q: 0, r: 3 },
        isBlocked
      );

      expect(path).not.toBeNull();
      // Should go around obstacles
      path!.forEach((hex) => {
        expect(obstacles.has(`${hex.q},${hex.r}`)).toBe(false);
      });
    });
  });
});
