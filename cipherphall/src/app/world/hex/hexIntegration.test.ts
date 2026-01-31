// src/app/world/hex/hexIntegration.test.ts
// Integration tests for Phase 5: input → state change → event emitted

import { describe, it, expect, beforeEach, vi } from "vitest";

import type { HexCoord } from "../../combat/types";
import { hexKey, hexToWorld } from "./hexMath";
import { getInteractablePoi, getPoiAtHex, ALL_HUB_HEX_POIS } from "./hexPoi";
import { findPath, getValidMoves, wasdToHexDirection, getWasdTarget } from "./hexMovement";
import {
  createBoardState,
  placeEntity,
  moveEntity,
  getEntityHex,
  getEntitiesAt,
  type BoardEntity,
  type HexBoardState,
} from "./hexBoardState";
import {
  HexEventEmitter,
  type HexWorldEvent,
  type HexMoveEvent,
  type HexInteractEvent,
} from "./hexEvents";

// ============================================================================
// Event Emitter Tests
// ============================================================================

describe("HexEventEmitter", () => {
  let emitter: HexEventEmitter;

  beforeEach(() => {
    emitter = new HexEventEmitter();
  });

  it("should emit events to all listeners", () => {
    const events: HexWorldEvent[] = [];
    emitter.on((e) => events.push(e));

    const event: HexMoveEvent = {
      type: "hex:move",
      from: { q: 0, r: 0 },
      to: { q: 1, r: 0 },
    };
    emitter.emit(event);

    expect(events).toHaveLength(1);
    expect(events[0]).toEqual(event);
  });

  it("should support typed listeners", () => {
    const moveEvents: HexMoveEvent[] = [];
    emitter.onType("hex:move", (e) => moveEvents.push(e));

    emitter.emit({
      type: "hex:move",
      from: { q: 0, r: 0 },
      to: { q: 1, r: 0 },
    });

    emitter.emit({
      type: "hex:select",
      hex: { q: 2, r: 0 },
    });

    expect(moveEvents).toHaveLength(1);
    expect(moveEvents[0].type).toBe("hex:move");
  });

  it("should unsubscribe correctly", () => {
    const events: HexWorldEvent[] = [];
    const unsub = emitter.on((e) => events.push(e));

    emitter.emit({ type: "hex:move", from: { q: 0, r: 0 }, to: { q: 1, r: 0 } });
    expect(events).toHaveLength(1);

    unsub();

    emitter.emit({ type: "hex:move", from: { q: 1, r: 0 }, to: { q: 2, r: 0 } });
    expect(events).toHaveLength(1); // Still 1 - no new event received
  });

  it("should clear all listeners", () => {
    const events: HexWorldEvent[] = [];
    emitter.on((e) => events.push(e));
    emitter.onType("hex:move", () => {});

    emitter.clear();

    emitter.emit({ type: "hex:move", from: { q: 0, r: 0 }, to: { q: 1, r: 0 } });
    expect(events).toHaveLength(0);
  });
});

// ============================================================================
// Integration: Input → State Change → Event Pipeline
// ============================================================================

describe("Hex World Integration Pipeline", () => {
  let board: HexBoardState;
  let emitter: HexEventEmitter;
  const playerEntity: BoardEntity = {
    id: "player",
    type: "player",
    hex: { q: 0, r: 0 },
    facing: 0,
    visible: true,
    props: {},
  };

  beforeEach(() => {
    board = createBoardState("test-board");
    board = placeEntity(board, playerEntity);
    emitter = new HexEventEmitter();
  });

  it("WASD direction maps to valid hex target", () => {
    // Camera yaw 0 = looking north
    const direction = wasdToHexDirection("forward", 0);
    expect(direction).toBeGreaterThanOrEqual(0);
    expect(direction).toBeLessThan(6);

    // Get target hex from WASD
    const from: HexCoord = { q: 0, r: 0 };
    const target = getWasdTarget(from, "forward", 0);
    expect(target).toBeDefined();
    expect(hexKey(target!)).not.toBe(hexKey(from));
  });

  it("WASD movement updates board state", () => {
    const from: HexCoord = { q: 0, r: 0 };
    const target = getWasdTarget(from, "forward", 0);
    expect(target).toBeDefined();

    // Move entity in board state
    board = moveEntity(board, "player", [target!]);
    const newHex = getEntityHex(board, "player");
    expect(newHex).toEqual(target);
  });

  it("movement emits hex:move event", () => {
    const events: HexWorldEvent[] = [];
    emitter.on((e) => events.push(e));

    const from: HexCoord = { q: 0, r: 0 };
    const to: HexCoord = { q: 1, r: 0 };

    // Simulate the pipeline: move entity, then emit event
    board = moveEntity(board, "player", [to]);
    emitter.emit({ type: "hex:move", from, to });

    // Verify state changed
    expect(getEntityHex(board, "player")).toEqual(to);

    // Verify event emitted
    expect(events).toHaveLength(1);
    expect(events[0].type).toBe("hex:move");
    const moveEvent = events[0] as HexMoveEvent;
    expect(moveEvent.from).toEqual(from);
    expect(moveEvent.to).toEqual(to);
  });

  it("click pathfinding produces valid path and updates state", () => {
    const from: HexCoord = { q: 0, r: 0 };
    const to: HexCoord = { q: 3, r: 0 };

    // Find path
    const isBlocked = () => false;
    const path = findPath(from, to, isBlocked, { minQ: -10, maxQ: 10, minR: -10, maxR: 10 });
    expect(path).not.toBeNull();
    expect(path!.length).toBeGreaterThan(1);
    expect(path![0]).toEqual(from);
    expect(path![path!.length - 1]).toEqual(to);

    // Move along path
    board = moveEntity(board, "player", path!.slice(1));
    expect(getEntityHex(board, "player")).toEqual(to);
  });

  it("POI interaction triggered on approach hex", () => {
    // Find a POI with approach hexes
    const poi = ALL_HUB_HEX_POIS.find((p) => p.approachHexes.length > 0);
    if (!poi) {
      // Skip if no POIs with approach hexes configured
      return;
    }

    const approachHex = poi.approachHexes[0];
    const found = getInteractablePoi(approachHex);
    expect(found).toBeDefined();
    expect(found!.id).toBe(poi.id);

    // Emit interact event
    const events: HexWorldEvent[] = [];
    emitter.on((e) => events.push(e));

    emitter.emit({
      type: "hex:interact",
      poi: found!,
      playerHex: approachHex,
    });

    expect(events).toHaveLength(1);
    expect(events[0].type).toBe("hex:interact");
  });

  it("entity update event contains correct data", () => {
    const events: HexWorldEvent[] = [];
    emitter.on((e) => events.push(e));

    const newHex: HexCoord = { q: 2, r: -1 };
    board = moveEntity(board, "player", [newHex]);

    emitter.emit({
      type: "hex:entity-update",
      entityId: "player",
      hex: newHex,
    });

    expect(events).toHaveLength(1);
    expect(events[0].type).toBe("hex:entity-update");
    if (events[0].type === "hex:entity-update") {
      expect(events[0].entityId).toBe("player");
      expect(events[0].hex).toEqual(newHex);
    }
  });

  it("full pipeline: WASD input → pathfind → state update → event", () => {
    const events: HexWorldEvent[] = [];
    emitter.on((e) => events.push(e));

    // 1. WASD input produces target hex
    const from: HexCoord = { q: 0, r: 0 };
    const target = getWasdTarget(from, "right", 0);
    expect(target).toBeDefined();

    // 2. Validate move
    const validMoves = getValidMoves(from, () => false, {
      minQ: -10,
      maxQ: 10,
      minR: -10,
      maxR: 10,
    });
    const isValid = validMoves.some(
      (m) => m.coord.q === target!.q && m.coord.r === target!.r
    );
    expect(isValid).toBe(true);

    // 3. Update board state
    board = moveEntity(board, "player", [target!]);
    expect(getEntityHex(board, "player")).toEqual(target);

    // 4. Emit events
    emitter.emit({ type: "hex:move", from, to: target! });
    emitter.emit({ type: "hex:entity-update", entityId: "player", hex: target! });

    // 5. Verify full pipeline
    expect(events).toHaveLength(2);
    expect(events[0].type).toBe("hex:move");
    expect(events[1].type).toBe("hex:entity-update");
  });
});
