# Phase 4: Combat System Migration

> Status: Complete ✓
> Priority: P0 - Critical Path for Vertical Slice
> Dependencies: Phase 3 (Card & Deck System) ✓ Complete
> Started: 2026-01-17
> Core Systems: 2026-01-17 (types, turn manager, resolver, targeting, AI)
> UI/Integration: 2026-01-17 (HUD, TargetSelector, store)

---

## Overview

Migrate the existing AP-based tactical combat system to Card Hunter-style card-based combat with alternating turns. Players and enemies draw cards from their decks and play them to move, attack, block, and use abilities.

**Key Changes from Current System:**
- Replace Action Points with card plays
- Alternating turns instead of initiative order
- Cards determine movement, attacks, and defenses
- Reactive cards (blocks) can interrupt attacks
- Enemies have their own card decks

---

## Card Hunter Combat Rules

| Mechanic | Implementation |
|----------|----------------|
| Turn Structure | Player plays card → Enemy plays card → repeat until both pass |
| Round Start | Draw to 4 cards (draw 2 if round 2+) |
| Round End | Discard to 2 cards, reset pass states |
| Passing | Either side can pass instead of playing |
| Round Over | When both sides pass consecutively |
| Victory | All enemies defeated |
| Defeat | Player HP reaches 0 |

---

## Task Breakdown

### 4.1 Combat State Types ✓

**Goal**: Define new card-based combat state types

**Tasks**:
- [x] Add `CardCombatState` type extending combat state
- [x] Add `CardTurn` type (player | enemy)
- [x] Add `CombatRoundState` (drawing, playing, ended) → `RoundPhase`
- [x] Add `PassState` tracking (player passed, enemy passed)
- [x] Card play tracking (cards played this round)

**Files created:**
- `src/app/combat/cardCombat/types.ts` ✓

---

### 4.2 Turn Manager ✓

**Goal**: Implement alternating turn system

**Tasks**:
- [x] Create `CardTurnManager` with turn state machine
- [x] Implement player turn handling
- [x] Implement enemy turn handling
- [x] Implement pass action (skip turn)
- [x] Implement round end detection (both passed)
- [x] Implement round transition (draw cards, discard to 2)

**Files created:**
- `src/app/combat/cardCombat/turnManager.ts` ✓

---

### 4.3 Card Resolver ✓

**Goal**: Resolve card effects in combat context

**Tasks**:
- [x] Create `CardResolver` for executing card effects
- [x] TRAVERSE cards: move along hex path up to card value
- [x] STRIKE cards: deal damage to target in range
- [x] DEFLECT cards: reactive block with roll check
- [x] PLATING cards: passive armor reduction
- [x] HACK cards: apply debuffs to target
- [x] TECH cards: deploy gadgets/summons
- [x] NEURAL cards: apply buffs to self/allies
- [x] Handle multi-effect cards

**Files created:**
- `src/app/combat/cardCombat/cardResolver.ts` ✓

---

### 4.4 Target Selection System (Partial) ✓

**Goal**: Visual target selection for cards

**Tasks**:
- [ ] Create `TargetSelector` component (UI - pending)
- [x] Hex highlighting for movement range (TRAVERSE) - logic done
- [x] Hex highlighting for attack range (STRIKE, HACK) - logic done
- [x] Unit highlighting for valid targets - logic done
- [x] Line-of-sight visualization - logic done
- [ ] Confirm/cancel target selection (UI - pending)
- [x] Auto-target for self-only cards

**Files created:**
- `src/app/combat/cardCombat/targeting.ts` ✓ (logic complete)

**Files pending:**
- `src/app/combat/cardCombat/TargetSelector.tsx` (UI component)

---

### 4.5 Block/Reactive System ✓

**Goal**: Implement reactive card interrupts

**Tasks**:
- [x] Detect when attack is incoming (`createPendingAttack`)
- [x] Check for DEFLECT cards in hand
- [ ] Prompt for block reaction (UI - pending)
- [x] Resolve block roll (card value vs damage)
- [x] Apply block result (full block, partial, fail)
- [x] Handle armor stacking (PLATING)

**Implementation notes:**
- Block logic in `cardResolver.ts` (`resolveBlock` function)
- Pending attack state tracked in `CardCombatState`
- UI prompt pending for 4.7

**Files updated:**
- `src/app/combat/cardCombat/cardResolver.ts` ✓ (contains block logic)

---

### 4.6 Enemy Card AI ✓

**Goal**: Enemy AI that plays cards strategically

**Tasks**:
- [x] Create `EnemyCardAI` decision system
- [x] Enemy deck generation from enemy type (by tier/behavior)
- [x] Card selection priority:
  - Attack if target in range
  - Move closer if no attack cards
  - Use buffs/debuffs situationally
  - Pass when hand is bad
- [x] Enemy block decisions (`shouldBlock` function)
- [x] Difficulty scaling via deck quality (grunt → specialist → elite → boss)

**Files created:**
- `src/app/combat/cardCombat/enemyCardAI.ts` ✓
- `src/app/combat/cardCombat/enemyDecks.ts` ✓

---

### 4.7 Combat HUD Adaptation ✓

**Goal**: Update combat UI for card-based system

**Tasks**:
- [x] Hand display integration in combat
- [x] Turn indicator (PLAYER TURN / ENEMY TURN)
- [x] Pass button
- [x] Card play log (recent cards played)
- [x] Round counter
- [x] Enemy deck/hand size indicator
- [x] Block prompt UI

**Files created:**
- `src/app/combat/cardCombat/CardCombatHUD.tsx` ✓

---

### 4.8 Combat Store Integration ✓

**Goal**: Wire up card combat to Zustand store

**Tasks**:
- [x] Create `useCardCombatStore`
- [x] Integrate with existing `useCardStore` (hand/deck)
- [x] Combat state transitions
- [x] Action history for replay
- [x] Combat result handling

**Files created:**
- `src/app/state/cardCombatStore.ts` ✓

---

## Phase 4 Checklist

**Core Systems (Complete):**
- [x] Card combat state types defined
- [x] Turn manager handles alternating turns
- [x] Cards resolve effects correctly
- [x] Target selection logic works for all card types
- [x] Block/reactive system interrupts attacks
- [x] Enemy AI plays cards intelligently

**UI/Integration (Complete):**
- [x] Combat HUD shows card state
- [x] Target selection UI component
- [x] Block prompt UI
- [x] Combat store integration
- [x] Full combat loop playable

---

## Files Summary

**Created (All Complete):**
```
src/app/combat/cardCombat/
├── types.ts           ✓ Card combat state types
├── turnManager.ts     ✓ Alternating turn system
├── cardResolver.ts    ✓ Card effect resolution + block logic
├── targeting.ts       ✓ Targeting logic
├── enemyCardAI.ts     ✓ Enemy card decisions
├── enemyDecks.ts      ✓ Enemy deck definitions
├── CardCombatHUD.tsx  ✓ Combat HUD overlay
├── TargetSelector.tsx ✓ Visual target selection (3D)
└── index.ts           ✓ Barrel exports

src/app/state/
└── cardCombatStore.ts ✓ Combat Zustand store
```

---

## Integration Notes

**Existing Systems to Preserve:**
- Hex grid system (`hexGrid.ts`, `pathfinding.ts`)
- Line of sight (`lineOfSight.ts`)
- Unit types (`unitTypes.ts`)
- Cover system (bonuses apply to blocks)

**Existing Systems to Replace:**
- Action Points → Card plays
- Initiative order → Alternating turns
- Basic enemy AI → Card-based AI

**Existing Systems to Extend:**
- Enemy behaviors → Card selection preferences
- Combat events → Card play events
- Action results → Card resolution results
