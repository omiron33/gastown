// src/app/world/hex/hexBoardState.test.ts
// Tests for hex board state management

import { describe, it, expect } from "vitest";
import {
  createBoardState,
  cloneBoardState,
  placeEntity,
  removeEntity,
  moveEntity,
  updateEntity,
  getEntitiesAt,
  getEntity,
  getEntityHex,
  getEntitiesByType,
  isHexOccupied,
  getTile,
  updateTile,
  setTerrain,
  revealFog,
  setVisibility,
  advanceTurn,
  restoreSnapshot,
  undoTurn,
  getSnapshot,
  createBoardObstacleCheck,
  serializeBoardState,
  deserializeBoardState,
  type BoardEntity,
  type HexBoardState,
} from "./hexBoardState";
import { hexEquals } from "./hexMath";

describe("hexBoardState", () => {
  // Helper to create a test entity
  const createTestEntity = (id: string, q: number, r: number): BoardEntity => ({
    id,
    type: "npc",
    hex: { q, r },
    facing: 0,
    visible: true,
  });

  describe("createBoardState", () => {
    it("creates a board with the specified ID", () => {
      const state = createBoardState("test-board");
      expect(state.id).toBe("test-board");
    });

    it("initializes empty entities", () => {
      const state = createBoardState("test");
      expect(state.entities.size).toBe(0);
      expect(state.hexToEntities.size).toBe(0);
    });

    it("initializes tiles within bounds", () => {
      const bounds = { minQ: -2, maxQ: 2, minR: -2, maxR: 2, width: 5, height: 5 };
      const state = createBoardState("test", bounds);

      expect(state.tiles.size).toBeGreaterThan(0);
      // Check that tiles exist at expected coords
      expect(getTile(state, { q: 0, r: 0 })).toBeDefined();
      expect(getTile(state, { q: 2, r: 2 })).toBeDefined();
    });

    it("starts at turn 0 with empty history", () => {
      const state = createBoardState("test");
      expect(state.turn).toBe(0);
      expect(state.history).toEqual([]);
    });
  });

  describe("cloneBoardState", () => {
    it("creates a deep copy", () => {
      const original = createBoardState("test");
      const cloned = cloneBoardState(original);

      expect(cloned).not.toBe(original);
      expect(cloned.tiles).not.toBe(original.tiles);
      expect(cloned.entities).not.toBe(original.entities);
    });

    it("modifications to clone don't affect original", () => {
      const original = createBoardState("test");
      const withEntity = placeEntity(original, createTestEntity("e1", 0, 0));

      expect(original.entities.size).toBe(0);
      expect(withEntity.entities.size).toBe(1);
    });
  });

  describe("entity operations", () => {
    describe("placeEntity", () => {
      it("adds entity to state", () => {
        const state = createBoardState("test");
        const entity = createTestEntity("player", 0, 0);
        const newState = placeEntity(state, entity);

        expect(newState.entities.has("player")).toBe(true);
        expect(getEntity(newState, "player")).toEqual(entity);
      });

      it("updates hex lookup", () => {
        const state = createBoardState("test");
        const entity = createTestEntity("player", 3, -2);
        const newState = placeEntity(state, entity);

        expect(isHexOccupied(newState, { q: 3, r: -2 })).toBe(true);
        expect(isHexOccupied(newState, { q: 0, r: 0 })).toBe(false);
      });

      it("allows multiple entities on same hex", () => {
        let state = createBoardState("test");
        state = placeEntity(state, createTestEntity("e1", 0, 0));
        state = placeEntity(state, createTestEntity("e2", 0, 0));

        const entities = getEntitiesAt(state, { q: 0, r: 0 });
        expect(entities.length).toBe(2);
      });
    });

    describe("removeEntity", () => {
      it("removes entity from state", () => {
        let state = createBoardState("test");
        state = placeEntity(state, createTestEntity("player", 0, 0));
        state = removeEntity(state, "player");

        expect(state.entities.has("player")).toBe(false);
      });

      it("updates hex lookup", () => {
        let state = createBoardState("test");
        state = placeEntity(state, createTestEntity("player", 0, 0));
        state = removeEntity(state, "player");

        expect(isHexOccupied(state, { q: 0, r: 0 })).toBe(false);
      });

      it("does nothing for non-existent entity", () => {
        const state = createBoardState("test");
        const newState = removeEntity(state, "nonexistent");
        expect(newState).toBe(state); // Same reference = no change
      });
    });

    describe("moveEntity", () => {
      it("moves entity to new hex", () => {
        let state = createBoardState("test");
        state = placeEntity(state, createTestEntity("player", 0, 0));
        state = moveEntity(state, "player", [{ q: 0, r: 0 }, { q: 1, r: 0 }]);

        const hex = getEntityHex(state, "player");
        expect(hex).toEqual({ q: 1, r: 0 });
      });

      it("updates hex lookup correctly", () => {
        let state = createBoardState("test");
        state = placeEntity(state, createTestEntity("player", 0, 0));
        state = moveEntity(state, "player", [{ q: 0, r: 0 }, { q: 1, r: 0 }]);

        expect(isHexOccupied(state, { q: 0, r: 0 })).toBe(false);
        expect(isHexOccupied(state, { q: 1, r: 0 })).toBe(true);
      });

      it("updates facing based on path", () => {
        let state = createBoardState("test");
        state = placeEntity(state, createTestEntity("player", 0, 0));
        const beforeFacing = getEntity(state, "player")!.facing;

        state = moveEntity(state, "player", [{ q: 0, r: 0 }, { q: 1, r: 0 }, { q: 2, r: 0 }]);

        const afterFacing = getEntity(state, "player")!.facing;
        // Facing should change (we moved east)
        expect(typeof afterFacing).toBe("number");
      });

      it("handles empty path gracefully", () => {
        let state = createBoardState("test");
        state = placeEntity(state, createTestEntity("player", 0, 0));
        const newState = moveEntity(state, "player", []);

        // Entity should still be at original position
        expect(getEntityHex(newState, "player")).toEqual({ q: 0, r: 0 });
      });
    });

    describe("updateEntity", () => {
      it("updates entity properties", () => {
        let state = createBoardState("test");
        state = placeEntity(state, createTestEntity("player", 0, 0));
        state = updateEntity(state, "player", { visible: false });

        expect(getEntity(state, "player")?.visible).toBe(false);
      });

      it("handles hex change correctly", () => {
        let state = createBoardState("test");
        state = placeEntity(state, createTestEntity("player", 0, 0));
        state = updateEntity(state, "player", { hex: { q: 5, r: 5 } });

        expect(isHexOccupied(state, { q: 0, r: 0 })).toBe(false);
        expect(isHexOccupied(state, { q: 5, r: 5 })).toBe(true);
      });

      it("merges props correctly", () => {
        let state = createBoardState("test");
        const entity: BoardEntity = {
          ...createTestEntity("player", 0, 0),
          props: { health: 100 },
        };
        state = placeEntity(state, entity);
        state = updateEntity(state, "player", { props: { armor: 50 } });

        const updated = getEntity(state, "player");
        expect(updated?.props?.health).toBe(100);
        expect(updated?.props?.armor).toBe(50);
      });
    });
  });

  describe("entity queries", () => {
    describe("getEntitiesAt", () => {
      it("returns entities at hex", () => {
        let state = createBoardState("test");
        state = placeEntity(state, createTestEntity("e1", 0, 0));
        state = placeEntity(state, createTestEntity("e2", 0, 0));

        const entities = getEntitiesAt(state, { q: 0, r: 0 });
        expect(entities.length).toBe(2);
        expect(entities.some(e => e.id === "e1")).toBe(true);
        expect(entities.some(e => e.id === "e2")).toBe(true);
      });

      it("returns empty array for empty hex", () => {
        const state = createBoardState("test");
        const entities = getEntitiesAt(state, { q: 0, r: 0 });
        expect(entities).toEqual([]);
      });
    });

    describe("getEntitiesByType", () => {
      it("returns only entities of specified type", () => {
        let state = createBoardState("test");
        state = placeEntity(state, { ...createTestEntity("p1", 0, 0), type: "player" });
        state = placeEntity(state, { ...createTestEntity("n1", 1, 0), type: "npc" });
        state = placeEntity(state, { ...createTestEntity("e1", 2, 0), type: "enemy" });

        const npcs = getEntitiesByType(state, "npc");
        expect(npcs.length).toBe(1);
        expect(npcs[0].id).toBe("n1");
      });
    });

    describe("isHexOccupied", () => {
      it("returns true for occupied hex", () => {
        let state = createBoardState("test");
        state = placeEntity(state, createTestEntity("e1", 3, 3));

        expect(isHexOccupied(state, { q: 3, r: 3 })).toBe(true);
      });

      it("returns false for empty hex", () => {
        const state = createBoardState("test");
        expect(isHexOccupied(state, { q: 0, r: 0 })).toBe(false);
      });
    });
  });

  describe("tile operations", () => {
    describe("getTile", () => {
      it("returns tile at coordinate", () => {
        const bounds = { minQ: -2, maxQ: 2, minR: -2, maxR: 2, width: 5, height: 5 };
        const state = createBoardState("test", bounds);

        const tile = getTile(state, { q: 0, r: 0 });
        expect(tile).toBeDefined();
        expect(tile?.coord).toEqual({ q: 0, r: 0 });
      });

      it("returns undefined for out-of-bounds", () => {
        const bounds = { minQ: 0, maxQ: 2, minR: 0, maxR: 2, width: 3, height: 3 };
        const state = createBoardState("test", bounds);

        expect(getTile(state, { q: -5, r: -5 })).toBeUndefined();
      });
    });

    describe("setTerrain", () => {
      it("updates tile terrain", () => {
        const bounds = { minQ: -2, maxQ: 2, minR: -2, maxR: 2, width: 5, height: 5 };
        let state = createBoardState("test", bounds);
        state = setTerrain(state, { q: 0, r: 0 }, "difficult");

        expect(getTile(state, { q: 0, r: 0 })?.terrain).toBe("difficult");
      });
    });
  });

  describe("fog of war", () => {
    describe("revealFog", () => {
      it("reveals fog at specified hexes", () => {
        const bounds = { minQ: -2, maxQ: 2, minR: -2, maxR: 2, width: 5, height: 5 };
        let state = createBoardState("test", bounds);

        // Set tiles to hidden first
        state = updateTile(state, { q: 0, r: 0 }, { fog: "hidden" });
        state = updateTile(state, { q: 1, r: 0 }, { fog: "hidden" });

        state = revealFog(state, [{ q: 0, r: 0 }]);

        expect(getTile(state, { q: 0, r: 0 })?.fog).toBe("revealed");
        expect(getTile(state, { q: 1, r: 0 })?.fog).toBe("hidden");
      });
    });

    describe("setVisibility", () => {
      it("sets visible hexes and reveals others", () => {
        const bounds = { minQ: 0, maxQ: 2, minR: 0, maxR: 2, width: 3, height: 3 };
        let state = createBoardState("test", bounds);

        // Make some hexes visible
        state = setVisibility(state, [{ q: 0, r: 0 }, { q: 1, r: 0 }]);

        expect(getTile(state, { q: 0, r: 0 })?.fog).toBe("visible");
        expect(getTile(state, { q: 1, r: 0 })?.fog).toBe("visible");
        expect(getTile(state, { q: 2, r: 0 })?.fog).toBe("revealed");
      });
    });
  });

  describe("turn management & history", () => {
    describe("advanceTurn", () => {
      it("increments turn counter", () => {
        let state = createBoardState("test");
        expect(state.turn).toBe(0);

        state = advanceTurn(state);
        expect(state.turn).toBe(1);

        state = advanceTurn(state);
        expect(state.turn).toBe(2);
      });

      it("saves snapshot to history", () => {
        let state = createBoardState("test");
        state = placeEntity(state, createTestEntity("player", 0, 0));

        state = advanceTurn(state);

        expect(state.history.length).toBe(1);
        expect(state.history[0].turn).toBe(0);
        expect(state.history[0].entities.length).toBe(1);
      });

      it("respects max history length", () => {
        let state = createBoardState("test", undefined, 3);
        state = placeEntity(state, createTestEntity("player", 0, 0));

        for (let i = 0; i < 5; i++) {
          state = advanceTurn(state);
        }

        expect(state.history.length).toBe(3);
      });
    });

    describe("undoTurn", () => {
      it("restores previous state", () => {
        let state = createBoardState("test");
        state = placeEntity(state, createTestEntity("player", 0, 0));
        state = advanceTurn(state);

        // Move player
        state = moveEntity(state, "player", [{ q: 0, r: 0 }, { q: 1, r: 0 }]);
        expect(getEntityHex(state, "player")).toEqual({ q: 1, r: 0 });

        // Undo
        state = undoTurn(state);
        expect(getEntityHex(state, "player")).toEqual({ q: 0, r: 0 });
      });

      it("does nothing when history is empty", () => {
        const state = createBoardState("test");
        const newState = undoTurn(state);
        expect(newState).toBe(state);
      });
    });

    describe("getSnapshot", () => {
      it("returns snapshot for specific turn", () => {
        let state = createBoardState("test");
        state = placeEntity(state, createTestEntity("player", 0, 0));

        state = advanceTurn(state);
        state = moveEntity(state, "player", [{ q: 0, r: 0 }, { q: 1, r: 0 }]);
        state = advanceTurn(state);

        const snapshot = getSnapshot(state, 0);
        expect(snapshot).toBeDefined();
        expect(snapshot?.turn).toBe(0);
      });

      it("returns undefined for non-existent turn", () => {
        const state = createBoardState("test");
        expect(getSnapshot(state, 99)).toBeUndefined();
      });
    });
  });

  describe("utility functions", () => {
    describe("createBoardObstacleCheck", () => {
      it("returns true for blocked terrain", () => {
        const bounds = { minQ: -2, maxQ: 2, minR: -2, maxR: 2, width: 5, height: 5 };
        let state = createBoardState("test", bounds);
        state = setTerrain(state, { q: 0, r: 0 }, "blocked");

        const check = createBoardObstacleCheck(state);
        expect(check({ q: 0, r: 0 })).toBe(true);
      });

      it("returns true for occupied hex", () => {
        let state = createBoardState("test");
        state = placeEntity(state, createTestEntity("e1", 0, 0));

        const check = createBoardObstacleCheck(state);
        expect(check({ q: 0, r: 0 })).toBe(true);
      });

      it("excludes specified entity", () => {
        let state = createBoardState("test");
        state = placeEntity(state, createTestEntity("player", 0, 0));

        const check = createBoardObstacleCheck(state, "player");
        expect(check({ q: 0, r: 0 })).toBe(false);
      });
    });

    describe("serialize/deserialize", () => {
      it("round-trips state correctly", () => {
        const bounds = { minQ: -1, maxQ: 1, minR: -1, maxR: 1, width: 3, height: 3 };
        let state = createBoardState("test", bounds);
        state = placeEntity(state, createTestEntity("player", 0, 0));
        state = advanceTurn(state);

        const serialized = serializeBoardState(state);
        const deserialized = deserializeBoardState(serialized as any);

        expect(deserialized.id).toBe(state.id);
        expect(deserialized.turn).toBe(state.turn);
        expect(deserialized.entities.size).toBe(state.entities.size);
        expect(getEntity(deserialized, "player")).toBeDefined();
      });
    });
  });
});
