# Phase 3: Card & Deck System Core

> Status: Complete ✓
> Priority: P0 - Critical Path for Vertical Slice
> Dependencies: Phase 2 (Movement System) ✓ Complete
> Started: 2026-01-17
> Completed: 2026-01-17

---

## Overview

Implement the full deckbuilder foundation for Card Hunter-style combat. Equipment items contribute cards to the player's deck, and combat uses card draws, plays, and discards.

**Key Mechanics:**
- Cards have 7 types: TRAVERSE, STRIKE, DEFLECT, PLATING, HACK, TECH, NEURAL
- Equipment items add cards to deck
- Draw 4 cards at round start, discard to 2 at round end
- Card UI shows hand at bottom of screen

---

## Card Type Taxonomy

| Type | Color | Cyberpunk Name | Function |
|------|-------|----------------|----------|
| Movement | Blue | TRAVERSE | Move N hexes (Walk, Dash, Blink) |
| Attack | Red | STRIKE | Deal damage at range (Melee, Ranged, AOE) |
| Block | Green | DEFLECT | Reactive, roll to negate incoming |
| Armor | Gray | PLATING | Passive damage reduction |
| Debuff | Purple | HACK | Disable, slow, weaken enemies |
| Summon | Orange | TECH | Deploy gadgets, drones, turrets |
| Buff | Yellow | NEURAL | Boost stats, grant abilities |

---

## Task Breakdown

### 3.1 Card Data Model

**Goal**: Define card types and effect system

**Tasks**:
- [x] Define `Card` type with all properties
- [x] Define `CardType` enum (TRAVERSE, STRIKE, DEFLECT, PLATING, HACK, TECH, NEURAL)
- [x] Define `Rarity` enum (common, uncommon, rare, epic, legendary)
- [x] Create `CardEffect` union type for all effect variants
- [x] Card effect system (damage, move, status, summon, etc.)
- [x] Card database/registry with initial cards (25+ starter cards)

**Files to create:**
- `src/app/cards/types.ts`
- `src/app/cards/effects.ts`
- `src/app/cards/cardRegistry.ts`

---

### 3.2 Equipment-to-Deck Mapping

**Goal**: Equipment items contribute cards to player deck

**Tasks**:
- [x] Define equipment slot types with card contributions
- [x] Create mapping from equipment → cards
- [x] Implement deck composition from equipped items
- [x] Deck size limits and validation
- [x] Default starting deck (starter equipment with cards)

**Files to create:**
- `src/app/cards/deckBuilder.ts`

**Files to modify:**
- `src/app/gear/types.ts` (extend with card references)

---

### 3.3 Hand Management

**Goal**: Draw, hold, play, and discard cards

**Tasks**:
- [x] Create hand management system
- [x] Draw mechanics (draw N cards from deck)
- [x] Hand state (current cards, max hand size)
- [x] Discard mechanics (discard to hand, discard pile)
- [x] Shuffle and reshuffle when deck empty
- [x] Card state store with Zustand

**Files to create:**
- `src/app/cards/handManager.ts`
- `src/app/state/cardStore.ts`

---

### 3.4 Card UI Components

**Goal**: Visual card representation and hand display

**Tasks**:
- [x] `CardComponent.tsx` - single card display
- [x] `HandDisplay.tsx` - fan of cards at bottom of screen
- [x] `DeckBrowser.tsx` - view full deck outside combat
- [x] Card hover preview (larger view with details)
- [x] Card type colors and styling
- [x] Card rarity effects (glow, border)

**Files to create:**
- `src/app/cards/ui/CardComponent.tsx`
- `src/app/cards/ui/HandDisplay.tsx`
- `src/app/cards/ui/DeckBrowser.tsx`
- `src/app/cards/ui/index.ts`
- `src/app/cards/index.ts`

---

## Phase 3 Checklist ✓

- [x] Card types defined (7 types with full taxonomy)
- [x] Card effects system works (10 effect types)
- [x] Card registry has starter cards (25+ cards)
- [x] Equipment contributes cards (6 slot types)
- [x] Deck builds from equipment
- [x] Hand draws and discards
- [x] Card UI renders (3 sizes)
- [x] Hand display shows cards (fan layout)

---

## Files Summary

```
src/app/cards/
├── types.ts           - Card, CardType, Rarity, CardEffect types
├── effects.ts         - Effect resolution logic
├── cardRegistry.ts    - Card database
├── deckBuilder.ts     - Build deck from equipment
├── handManager.ts     - Draw/discard logic
├── index.ts           - Barrel exports
└── ui/
    ├── CardComponent.tsx - Single card display
    ├── HandDisplay.tsx   - Hand fan UI
    ├── DeckBrowser.tsx   - Full deck view
    └── index.ts          - UI barrel exports

src/app/state/
└── cardStore.ts       - Card/hand state store
```
