// src/app/cyberspace/turnMachine.ts
// Turn-based state machine for Ether Run cyberspace gameplay

import type { TurnPhase, CyberEvent, CyberRunState } from "./types";

// ============================================================================
// Turn Machine Types
// ============================================================================

/** State machine state */
export type TurnMachineState = {
  phase: TurnPhase;
  turn: number;
  isProcessing: boolean;
  pendingEvents: CyberEvent[];
};

/** State machine context (passed to handlers) */
export type TurnMachineContext = {
  state: TurnMachineState;
  runState: CyberRunState;
};

/** State machine transition result */
export type TransitionResult = {
  newPhase: TurnPhase;
  newTurn: number;
  sideEffects: CyberEvent[];
  isComplete: boolean;
};

/** Phase handler function */
export type PhaseHandler = (
  event: CyberEvent,
  context: TurnMachineContext
) => TransitionResult | null;

// ============================================================================
// Phase Transition Table
// ============================================================================

/**
 * Valid phase transitions and their triggers.
 *
 * Turn flow:
 * PLAYER (actions) → END_TURN → ICE (AI moves) → ICE_PHASE_COMPLETE →
 * SYSTEM (trace/effects) → SYSTEM_PHASE_COMPLETE → PLAYER (next turn)
 */
export const PHASE_TRANSITIONS: Record<TurnPhase, Partial<Record<CyberEvent["type"], TurnPhase>>> = {
  player: {
    END_TURN: "ice",
    JACK_OUT: "player", // Terminal state (run ends)
    PLAYER_DEFEATED: "player", // Terminal state
    OBJECTIVE_COMPLETE: "player", // Terminal state
  },
  ice: {
    ICE_PHASE_COMPLETE: "system",
  },
  system: {
    SYSTEM_PHASE_COMPLETE: "player",
    FORCED_JACKOUT: "system", // Terminal state
  },
};

/** Events that can be processed in each phase */
export const VALID_PHASE_EVENTS: Record<TurnPhase, CyberEvent["type"][]> = {
  player: [
    "MOVE_TO",
    "USE_PROGRAM",
    "INTERACT_NODE",
    "ATTACK_ICE",
    "END_TURN",
    "JACK_OUT",
  ],
  ice: [
    "ICE_PHASE_COMPLETE",
  ],
  system: [
    "SYSTEM_PHASE_COMPLETE",
    "FORCED_JACKOUT",
    "OBJECTIVE_COMPLETE",
    "PLAYER_DEFEATED",
  ],
};

// ============================================================================
// Turn Machine Class
// ============================================================================

export class TurnMachine {
  private state: TurnMachineState;
  private handlers: Map<CyberEvent["type"], PhaseHandler[]>;
  private onTransition: ((from: TurnPhase, to: TurnPhase, event: CyberEvent) => void) | null;
  private onTurnStart: ((turn: number) => void) | null;
  private onTurnEnd: ((turn: number) => void) | null;
  private onRunEnd: ((victory: boolean) => void) | null;

  constructor() {
    this.state = {
      phase: "player",
      turn: 1,
      isProcessing: false,
      pendingEvents: [],
    };
    this.handlers = new Map();
    this.onTransition = null;
    this.onTurnStart = null;
    this.onTurnEnd = null;
    this.onRunEnd = null;
  }

  // ========================================================================
  // State Access
  // ========================================================================

  getState(): TurnMachineState {
    return { ...this.state };
  }

  getCurrentPhase(): TurnPhase {
    return this.state.phase;
  }

  getCurrentTurn(): number {
    return this.state.turn;
  }

  isProcessing(): boolean {
    return this.state.isProcessing;
  }

  // ========================================================================
  // Event Registration
  // ========================================================================

  /**
   * Register a handler for an event type.
   * Handlers are called in order of registration.
   */
  on(eventType: CyberEvent["type"], handler: PhaseHandler): void {
    if (!this.handlers.has(eventType)) {
      this.handlers.set(eventType, []);
    }
    this.handlers.get(eventType)!.push(handler);
  }

  /**
   * Register callback for phase transitions.
   */
  onPhaseTransition(callback: (from: TurnPhase, to: TurnPhase, event: CyberEvent) => void): void {
    this.onTransition = callback;
  }

  /**
   * Register callback for turn start.
   */
  onTurnStartCallback(callback: (turn: number) => void): void {
    this.onTurnStart = callback;
  }

  /**
   * Register callback for turn end.
   */
  onTurnEndCallback(callback: (turn: number) => void): void {
    this.onTurnEnd = callback;
  }

  /**
   * Register callback for run end.
   */
  onRunEndCallback(callback: (victory: boolean) => void): void {
    this.onRunEnd = callback;
  }

  // ========================================================================
  // Event Processing
  // ========================================================================

  /**
   * Check if an event can be processed in the current phase.
   */
  canProcess(event: CyberEvent): boolean {
    const validEvents = VALID_PHASE_EVENTS[this.state.phase];
    return validEvents.includes(event.type);
  }

  /**
   * Queue an event for processing.
   */
  queue(event: CyberEvent): void {
    this.state.pendingEvents.push(event);
  }

  /**
   * Process an event and potentially transition phases.
   * Returns true if the event was processed.
   */
  process(event: CyberEvent, runState: CyberRunState): boolean {
    if (!this.canProcess(event)) {
      console.warn(`Cannot process ${event.type} in phase ${this.state.phase}`);
      return false;
    }

    this.state.isProcessing = true;

    try {
      const context: TurnMachineContext = {
        state: this.getState(),
        runState,
      };

      // Call registered handlers
      const handlers = this.handlers.get(event.type) ?? [];
      let transitionResult: TransitionResult | null = null;

      for (const handler of handlers) {
        const result = handler(event, context);
        if (result) {
          transitionResult = result;
          break; // First handler that returns a result wins
        }
      }

      // Check for phase transition
      const transitions = PHASE_TRANSITIONS[this.state.phase];
      const nextPhase = transitions[event.type];

      if (nextPhase) {
        this.transition(nextPhase, event, runState);
      }

      // Process side effects
      if (transitionResult?.sideEffects) {
        for (const sideEffect of transitionResult.sideEffects) {
          this.queue(sideEffect);
        }
      }

      // Check for run completion
      if (transitionResult?.isComplete) {
        const victory = runState.isVictory;
        this.onRunEnd?.(victory);
      }

      return true;
    } finally {
      this.state.isProcessing = false;
    }
  }

  /**
   * Process all queued events.
   */
  processQueue(runState: CyberRunState): void {
    while (this.state.pendingEvents.length > 0) {
      const event = this.state.pendingEvents.shift()!;
      this.process(event, runState);
    }
  }

  // ========================================================================
  // Phase Transitions
  // ========================================================================

  /**
   * Transition to a new phase.
   */
  private transition(newPhase: TurnPhase, event: CyberEvent, runState: CyberRunState): void {
    const oldPhase = this.state.phase;

    // Notify transition
    this.onTransition?.(oldPhase, newPhase, event);

    // Update phase
    this.state.phase = newPhase;

    // Handle turn boundaries
    if (oldPhase === "system" && newPhase === "player") {
      // End of turn cycle
      this.onTurnEnd?.(this.state.turn);

      // Increment turn
      this.state.turn += 1;

      // Start of new turn
      this.onTurnStart?.(this.state.turn);
    }
  }

  /**
   * Force a phase (for testing/debugging).
   */
  forcePhase(phase: TurnPhase): void {
    this.state.phase = phase;
  }

  /**
   * Force a turn number (for testing/debugging).
   */
  forceTurn(turn: number): void {
    this.state.turn = turn;
  }

  // ========================================================================
  // Reset
  // ========================================================================

  /**
   * Reset the machine to initial state.
   */
  reset(): void {
    this.state = {
      phase: "player",
      turn: 1,
      isProcessing: false,
      pendingEvents: [],
    };
  }
}

// ============================================================================
// Helper Functions
// ============================================================================

/**
 * Create a new turn machine with default handlers.
 */
export function createTurnMachine(): TurnMachine {
  const machine = new TurnMachine();

  // Register default handlers
  machine.on("END_TURN", (event, context) => {
    return {
      newPhase: "ice",
      newTurn: context.state.turn,
      sideEffects: [],
      isComplete: false,
    };
  });

  machine.on("ICE_PHASE_COMPLETE", (event, context) => {
    return {
      newPhase: "system",
      newTurn: context.state.turn,
      sideEffects: [],
      isComplete: false,
    };
  });

  machine.on("SYSTEM_PHASE_COMPLETE", (event, context) => {
    return {
      newPhase: "player",
      newTurn: context.state.turn + 1,
      sideEffects: [],
      isComplete: false,
    };
  });

  machine.on("JACK_OUT", (event, context) => {
    return {
      newPhase: "player",
      newTurn: context.state.turn,
      sideEffects: [],
      isComplete: true,
    };
  });

  machine.on("PLAYER_DEFEATED", (event, context) => {
    return {
      newPhase: "player",
      newTurn: context.state.turn,
      sideEffects: [],
      isComplete: true,
    };
  });

  machine.on("OBJECTIVE_COMPLETE", (event, context) => {
    return {
      newPhase: "player",
      newTurn: context.state.turn,
      sideEffects: [],
      isComplete: true,
    };
  });

  machine.on("FORCED_JACKOUT", (event, context) => {
    return {
      newPhase: "system",
      newTurn: context.state.turn,
      sideEffects: [],
      isComplete: true,
    };
  });

  return machine;
}

// ============================================================================
// Phase Duration Tracking
// ============================================================================

/** Track time spent in each phase for analytics */
export type PhaseTiming = {
  phase: TurnPhase;
  startTime: number;
  endTime: number | null;
  duration: number | null;
};

/** Create a phase timer */
export function createPhaseTimer(): {
  start: (phase: TurnPhase) => void;
  end: () => PhaseTiming | null;
  getTiming: () => PhaseTiming | null;
  getHistory: () => PhaseTiming[];
} {
  let current: PhaseTiming | null = null;
  const history: PhaseTiming[] = [];

  return {
    start(phase: TurnPhase) {
      if (current) {
        current.endTime = Date.now();
        current.duration = current.endTime - current.startTime;
        history.push(current);
      }
      current = {
        phase,
        startTime: Date.now(),
        endTime: null,
        duration: null,
      };
    },

    end() {
      if (current) {
        current.endTime = Date.now();
        current.duration = current.endTime - current.startTime;
        history.push(current);
        const result = current;
        current = null;
        return result;
      }
      return null;
    },

    getTiming() {
      return current;
    },

    getHistory() {
      return [...history];
    },
  };
}

// ============================================================================
// Turn Summary
// ============================================================================

/** Summary of a turn for replay/history */
export type TurnSummary = {
  turn: number;
  playerActions: number;
  damageDealt: number;
  damageTaken: number;
  traceGained: number;
  nodesVisited: string[];
  iceDefeated: string[];
  programsUsed: string[];
};

/** Create a turn summary tracker */
export function createTurnTracker(): {
  startTurn: (turn: number) => void;
  recordAction: (type: string) => void;
  recordDamageDealt: (amount: number) => void;
  recordDamageTaken: (amount: number) => void;
  recordTrace: (amount: number) => void;
  recordNodeVisit: (nodeId: string) => void;
  recordIceDefeat: (iceId: string) => void;
  recordProgramUse: (programId: string) => void;
  endTurn: () => TurnSummary | null;
  getTurn: () => TurnSummary | null;
  getHistory: () => TurnSummary[];
} {
  let current: TurnSummary | null = null;
  const history: TurnSummary[] = [];

  return {
    startTurn(turn: number) {
      if (current) {
        history.push(current);
      }
      current = {
        turn,
        playerActions: 0,
        damageDealt: 0,
        damageTaken: 0,
        traceGained: 0,
        nodesVisited: [],
        iceDefeated: [],
        programsUsed: [],
      };
    },

    recordAction(type: string) {
      if (current) {
        current.playerActions += 1;
      }
    },

    recordDamageDealt(amount: number) {
      if (current) {
        current.damageDealt += amount;
      }
    },

    recordDamageTaken(amount: number) {
      if (current) {
        current.damageTaken += amount;
      }
    },

    recordTrace(amount: number) {
      if (current) {
        current.traceGained += amount;
      }
    },

    recordNodeVisit(nodeId: string) {
      if (current && !current.nodesVisited.includes(nodeId)) {
        current.nodesVisited.push(nodeId);
      }
    },

    recordIceDefeat(iceId: string) {
      if (current) {
        current.iceDefeated.push(iceId);
      }
    },

    recordProgramUse(programId: string) {
      if (current) {
        current.programsUsed.push(programId);
      }
    },

    endTurn() {
      if (current) {
        history.push(current);
        const result = current;
        current = null;
        return result;
      }
      return null;
    },

    getTurn() {
      return current;
    },

    getHistory() {
      return [...history];
    },
  };
}
