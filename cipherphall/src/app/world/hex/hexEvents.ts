// src/app/world/hex/hexEvents.ts
// Typed event system for hex world integration layer

import type { HexCoord } from "../../combat/types";
import type { MovementEvent } from "../movement/types";
import type { InteractableDefinition, SceneId } from "../poi";

// ============================================================================
// Event Types
// ============================================================================

/** Player moved to a new hex */
export type HexMoveEvent = {
  type: "hex:move";
  from: HexCoord;
  to: HexCoord;
};

/** Player arrived at a hex adjacent to or on a POI */
export type HexInteractEvent = {
  type: "hex:interact";
  poi: InteractableDefinition;
  playerHex: HexCoord;
};

/** Hex was clicked (for pathfinding or selection) */
export type HexSelectEvent = {
  type: "hex:select";
  hex: HexCoord;
};

/** Scene transition triggered (portal, gate) */
export type HexSceneTransitionEvent = {
  type: "hex:scene-transition";
  from: SceneId;
  to: SceneId;
  portalId?: string;
  spawnHex?: HexCoord;
};

/** Board entity updated (position, state, etc.) */
export type HexEntityUpdateEvent = {
  type: "hex:entity-update";
  entityId: string;
  hex: HexCoord;
};

/** Movement event forwarded from HexMovementController */
export type HexMovementForwardEvent = {
  type: "hex:movement";
  inner: MovementEvent;
};

/** Union of all hex world events */
export type HexWorldEvent =
  | HexMoveEvent
  | HexInteractEvent
  | HexSelectEvent
  | HexSceneTransitionEvent
  | HexEntityUpdateEvent
  | HexMovementForwardEvent;

// ============================================================================
// Event Emitter
// ============================================================================

export type HexEventListener = (event: HexWorldEvent) => void;

/**
 * Simple typed event emitter for hex world events.
 * Lightweight - no external dependencies.
 */
export class HexEventEmitter {
  private listeners: Set<HexEventListener> = new Set();
  private typeListeners: Map<HexWorldEvent["type"], Set<HexEventListener>> = new Map();

  /** Subscribe to all events */
  on(listener: HexEventListener): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  /** Subscribe to a specific event type */
  onType<T extends HexWorldEvent["type"]>(
    type: T,
    listener: (event: Extract<HexWorldEvent, { type: T }>) => void
  ): () => void {
    const wrapped: HexEventListener = (event) => {
      if (event.type === type) {
        listener(event as Extract<HexWorldEvent, { type: T }>);
      }
    };
    if (!this.typeListeners.has(type)) {
      this.typeListeners.set(type, new Set());
    }
    this.typeListeners.get(type)!.add(wrapped);
    // Also add to general listeners for dispatch
    this.listeners.add(wrapped);
    return () => {
      this.typeListeners.get(type)?.delete(wrapped);
      this.listeners.delete(wrapped);
    };
  }

  /** Emit an event to all listeners */
  emit(event: HexWorldEvent): void {
    for (const listener of this.listeners) {
      listener(event);
    }
  }

  /** Remove all listeners */
  clear(): void {
    this.listeners.clear();
    this.typeListeners.clear();
  }
}

/** Singleton emitter for the hex world */
export const hexWorldEvents = new HexEventEmitter();
