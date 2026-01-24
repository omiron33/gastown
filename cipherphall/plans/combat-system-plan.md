---
title: Combat System — Tactical Tech Combat
formula: combat-system
type: plan
version: 1
convoy:
  name: "Tactical Combat"
  threat_level: standard
gates:
  - after: phase-5
    type: build
    command: "pnpm build"
  - after: phase-10
    type: build
    command: "pnpm build"
phases:
  - id: phase-1
  - id: phase-2
    needs: [phase-1]
  - id: phase-3
    needs: [phase-1]
  - id: phase-4
    needs: [phase-1]
  - id: phase-5
    needs: [phase-1]
  - id: phase-6
  - id: phase-7
    needs: [phase-2, phase-6]
  - id: phase-8
    needs: [phase-7]
  - id: phase-9
    needs: [phase-3, phase-4, phase-5, phase-8]
  - id: phase-10
    needs: [phase-9]
---

# Combat System — Tactical Tech Combat

> Status: Planned

## Overview

A turn-based tactical combat system with hex grid positioning, tech gadget focus, and seamless in-world integration. Combat occurs in the same 3D space as exploration, with a hex grid overlay appearing during encounters. Players control a solo runner by default but can hire allies or deploy drones for missions.

## Outcomes
- Combat encounters are playable end-to-end with critical combat assets integrated (hex tiles, cover props, unit standees, gadget props, targeting markers).

## Core Design

### Gameplay Summary
- **Style**: Turn-based tactical (XCOM / Shadowrun Returns)
- **Arena**: In-world seamless (same 3D scene as exploration)
- **Grid**: Hex overlay appears during combat
- **Focus**: Tech gadgets (grenades, traps, deployables, consumables)
- **Party**: Solo by default, can hire allies for missions
- **Triggers**: Enemy detection, player initiation, zone-based

### Turn Structure

```
1. PLAYER PHASE
   ├─ Each unit gets 2 Action Points (AP)
   ├─ Move (1 AP per hex, or sprint 2x distance for 2 AP)
   ├─ Attack (1-2 AP based on weapon)
   ├─ Use Gadget (1 AP)
   ├─ Take Cover (0 AP, automatic at cover hexes)
   ├─ Overwatch (2 AP, shoot first enemy that moves)
   └─ End Turn

2. ENEMY PHASE
   ├─ AI units act in initiative order
   ├─ Move toward objectives/player
   ├─ Attack if in range
   └─ Use abilities

3. ENVIRONMENT PHASE
   ├─ Hazard effects tick (fire, gas, EMP)
   ├─ Deployed gadgets trigger
   └─ Cover destruction resolves
```

### Cover System

| Cover Type | Defense Bonus | Destructible |
|------------|---------------|--------------|
| No Cover | 0% | - |
| Half Cover | +25% dodge | Some |
| Full Cover | +50% dodge | Some |
| Hardened | +50% dodge, damage reduction | No |

---

## Hex Grid System

### Grid Overlay
- **Activation**: Grid appears when combat starts
- **Visibility**: Semi-transparent hexes, highlighted on hover
- **Movement**: Click hex to move, path preview shown
- **Range**: Attack/gadget ranges shown as colored hex rings
- **Deactivation**: Grid fades when combat ends

### Hex Types

| Hex Type | Effect | Visual |
|----------|--------|--------|
| Clear | Normal movement | Transparent |
| Difficult | 2 AP to enter | Yellow tint |
| Blocked | Impassable | Red X |
| Cover | Grants cover bonus | Shield icon |
| Hazard | Damage on enter/stay | Orange glow |
| Objective | Mission target | Pulsing marker |
| Interactable | Hackable/usable | Cyan highlight |

### Movement Rules
- **Walk**: 1 AP = 3 hexes
- **Sprint**: 2 AP = 6 hexes (no attack after)
- **Difficult terrain**: Costs 2 hexes per hex
- **Diagonal**: Hex grid handles naturally
- **Elevation**: Higher ground = +10% hit chance

---

## Tech Gadgets (Primary Combat Tools)

### Offensive Gadgets

| Gadget | Type | AP | Effect | Stat Scaling |
|--------|------|-----|--------|--------------|
| Frag Grenade | Thrown | 1 | 25 damage in 2-hex radius | +Control |
| EMP Grenade | Thrown | 1 | Disables electronics 2 turns | +Perception |
| Incendiary | Thrown | 1 | Fire hazard, 10 damage/turn | +Control |
| Shock Mine | Deployable | 1 | Triggered, stuns 1 turn | +Control |
| Smart Turret | Deployable | 2 | Auto-attacks nearby enemies | +Control |
| Seeker Drone | Deployable | 1 | Chases target, explodes on contact | +Flow |

### Defensive Gadgets

| Gadget | Type | AP | Effect | Stat Scaling |
|--------|------|-----|--------|--------------|
| Smoke Grenade | Thrown | 1 | Blocks line of sight, 3 hexes | - |
| Shield Projector | Deployable | 1 | Creates cover for 3 turns | +Nerve |
| Decoy Hologram | Deployable | 1 | Draws enemy fire | +Perception |
| Med Injector | Consumable | 1 | Heal 30 HP | +Nerve |
| Stim Pack | Consumable | 0 | +1 AP this turn (once/combat) | +Flow |

### Utility Gadgets

| Gadget | Type | AP | Effect | Stat Scaling |
|--------|------|-----|--------|--------------|
| Scanner Pulse | Device | 1 | Reveals enemies through walls | +Perception |
| Jammer | Deployable | 1 | Blocks enemy abilities in radius | +Control |
| Grapple Hook | Device | 1 | Move to any hex in 4 range | +Flow |
| Breach Charge | Deployable | 1 | Destroys cover/walls | - |

### Gadget Acquisition
- **Purchase**: Buy from vendors with credits
- **Craft**: Combine components (future system)
- **Loot**: Find in the world, quest rewards
- **Restock**: Limited charges, refill between missions

---

## Combat Stats (from Gear System)

| Stat | Combat Effect |
|------|---------------|
| **Perception** | Hit chance, detection range, reveals hidden enemies |
| **Control** | Gadget damage, turret accuracy, hack success |
| **Flow** | Initiative, movement range, action economy |
| **Nerve** | HP, damage resistance, cover effectiveness |

### Derived Combat Stats

```typescript
type CombatStats = {
  maxHP: number;           // 50 + (Nerve * 5)
  initiative: number;      // 10 + (Flow * 2)
  hitChance: number;       // 60% + (Perception * 1.5)%
  dodgeChance: number;     // 5% + (Flow * 1)%
  gadgetDamage: number;    // Base + (Control * 0.5)
  moveRange: number;       // 3 + floor(Flow / 10)
  sightRange: number;      // 8 + floor(Perception / 5)
};
```

---

## Enemy Types

### Grunt Tier (Common)

| Enemy | HP | Damage | Behavior |
|-------|-----|--------|----------|
| Street Thug | 30 | 10 | Rushes melee range |
| Corp Guard | 40 | 12 | Takes cover, shoots |
| Drone (Light) | 20 | 8 | Flanks, fast movement |

### Specialist Tier (Uncommon)

| Enemy | HP | Damage | Behavior |
|-------|-----|--------|----------|
| Netrunner | 25 | 8 | Hacks player gadgets, disables |
| Heavy Guard | 60 | 15 | Slow, suppressing fire |
| Sniper | 30 | 25 | Long range, overwatch |
| Tech Specialist | 35 | 10 | Deploys turrets, drones |

### Elite Tier (Rare)

| Enemy | HP | Damage | Behavior |
|-------|-----|--------|----------|
| Cyborg Enforcer | 80 | 20 | Resistant, charges |
| Combat Drone (Heavy) | 50 | 18 | Armored, AoE attacks |
| Black Ops Agent | 45 | 22 | Cloaks, flanks, executes |

### Boss Tier

| Enemy | HP | Damage | Behavior |
|-------|-----|--------|----------|
| Corp Commander | 150 | 25 | Summons reinforcements, phases |
| Rogue AI Core | 200 | 30 | Controls environment, hacks |
| Cyber-Yakuza Boss | 180 | 28 | Melee combo chains, enrages |

---

## Encounter Triggers

### Detection-Based
- Enemies have **sight cones** (visible on hover)
- Player enters sight = combat initiates
- **Stealth approach**: Stay out of cones, use cover
- **Ambush bonus**: Surprise attack = free turn

### Player-Initiated
- Right-click enemy = "Engage" option
- Opens with player advantage (full AP)
- Can choose to avoid entirely

### Zone-Based
- Certain areas trigger combat on entry
- Quest-scripted encounters
- Ambush zones (enemies get first turn)

### Environmental
- Alarms trigger reinforcements
- Hack failures alert enemies
- Noise from explosions/gunfire

---

## Allies & Summons

### Hireable Allies (from NPCs)

| Ally Type | Cost | Stats | Abilities |
|-----------|------|-------|-----------|
| Street Samurai | 500¢ | High HP, melee | Charge, Cleave |
| Tech Support | 400¢ | Low HP, utility | Deploy turret, Repair |
| Medic | 450¢ | Medium HP, heal | Heal, Revive, Buff |
| Hacker | 500¢ | Low HP, debuff | Disable, Jam, Scan |

### Summoned Units

| Summon | Source | Duration | Abilities |
|--------|--------|----------|-----------|
| Combat Drone | Gadget | 5 turns | Auto-attack, Scout |
| Turret | Gadget | Until destroyed | Overwatch, Suppress |
| Hologram | Gadget | 3 turns | Taunt, Distract |

### Party Rules
- **Max party size**: 1 player + 3 allies/summons
- **Ally HP persists**: Injured allies stay injured until healed
- **Ally permadeath**: Optional hardcore mode
- **Ally commands**: Direct control or AI-assisted

---

## Combat Flow

### Pre-Combat
1. Combat trigger activates
2. Hex grid overlay appears
3. Camera shifts to tactical view
4. Initiative order calculated
5. "Combat Start" transition effect

### During Combat
1. Current unit highlighted
2. Valid move hexes shown
3. Action bar displays options
4. Attack shows hit % preview
5. Damage numbers float up
6. Turn passes to next unit

### Post-Combat
1. All enemies defeated (or fled)
2. XP/credit rewards display
3. Loot drops highlighted
4. Hex grid fades out
5. Camera returns to exploration
6. World state updates (bodies, destruction)

---

## Asset Pipeline Requirements

### 3D Assets

| Asset | Category | Description |
|-------|----------|-------------|
| `hex_tile_clear` | prop | Transparent hex indicator |
| `hex_tile_cover` | prop | Cover indicator |
| `hex_tile_hazard` | prop | Hazard indicator |
| `gadget_frag_grenade` | prop | Grenade model |
| `gadget_emp_grenade` | prop | EMP grenade model |
| `gadget_turret` | prop | Deployable turret |
| `gadget_drone` | prop | Combat drone |
| `gadget_mine` | prop | Shock mine |
| `gadget_shield` | prop | Shield projector |
| `enemy_thug` | npc | Street thug model |
| `enemy_guard` | npc | Corp guard model |
| `enemy_drone` | npc | Enemy drone model |
| `enemy_heavy` | npc | Heavy guard model |
| `enemy_cyborg` | npc | Cyborg enforcer model |
| `ally_samurai` | npc | Street samurai model |
| `ally_medic` | npc | Medic model |

### 2D Icons

| Icon | Usage |
|------|-------|
| `icon_action_move` | Action bar |
| `icon_action_attack` | Action bar |
| `icon_action_gadget` | Action bar |
| `icon_action_overwatch` | Action bar |
| `icon_cover_half` | Hex indicator |
| `icon_cover_full` | Hex indicator |
| `icon_enemy_marker` | Enemy indicator |
| `icon_ally_marker` | Ally indicator |

### Audio Assets

| Sound | Trigger |
|-------|---------|
| `sfx_combat_start` | Combat begins |
| `sfx_turn_start` | Unit's turn begins |
| `sfx_move` | Unit moves |
| `sfx_attack_hit` | Attack lands |
| `sfx_attack_miss` | Attack misses |
| `sfx_grenade_throw` | Grenade thrown |
| `sfx_explosion` | Explosion |
| `sfx_turret_deploy` | Turret placed |
| `sfx_combat_victory` | Combat won |

---

## Execution Phases

### Phase 1 – Manual Critical Combat Assets + Core Types & State 🟥 {#phase-1}
Manual asset phase. If a required combat asset is missing, default to `ast_placeholder_token_a` (standee token placeholder).
- [ ] Define critical combat asset list (hex tiles, cover props, unit standees, gadget props, targeting markers).
- [ ] Manually create/kitbash MVP combat assets and export to GLB/PNG standees.
- [ ] Register critical combat assets in the manifest and validate in a combat test scene.
- [ ] Create `src/app/combat/types.ts` with all interfaces
- [ ] Create `src/app/combat/state.ts` (combat state store)
- [ ] Create `src/app/combat/turnMachine.ts` (turn phases)
- [ ] Define unit, gadget, enemy, and encounter types
- [ ] Export barrel file `src/app/combat/index.ts`

### Phase 2 – Hex Grid System 🟥 {#phase-2}
- [ ] Create `src/app/combat/grid/hexGrid.ts` (hex math)
- [ ] Create `src/app/combat/grid/hexTypes.ts` (tile types)
- [ ] Implement hex coordinate system (axial)
- [ ] Create pathfinding on hex grid (A*)
- [ ] Implement line-of-sight calculation
- [ ] Add cover detection per hex

### Phase 3 – Unit System 🟥 {#phase-3}
- [ ] Create `src/app/combat/units/unitTypes.ts`
- [ ] Implement player combat unit
- [ ] Implement enemy unit base class
- [ ] Create enemy AI behaviors
- [ ] Implement ally unit controls
- [ ] Add initiative and turn order

### Phase 4 – Gadget System 🟥 {#phase-4}
- [ ] Create `src/app/combat/gadgets/gadgetCatalog.ts`
- [ ] Implement throwable gadgets (grenades)
- [ ] Implement deployable gadgets (turrets, drones)
- [ ] Implement consumables (heals, stims)
- [ ] Add gadget targeting and effects
- [ ] Integrate with inventory system

### Phase 5 – Combat Actions 🟥 {#phase-5}
- [ ] Implement move action
- [ ] Implement attack action with hit calculation
- [ ] Implement gadget use action
- [ ] Implement overwatch action
- [ ] Implement take cover action
- [ ] Add action point tracking

### Phase 6 – Asset Pipeline Integration 🟥 {#phase-6}
- [ ] Add combat assets to asset catalog
- [ ] Create prompts for hex tiles (3 types)
- [ ] Create prompts for gadget models (8 types)
- [ ] Create prompts for enemy models (6 types)
- [ ] Create prompts for ally models (4 types)
- [ ] Add to manifest with combat category

### Phase 7 – 3D Grid Rendering 🟥 {#phase-7}
- [ ] Create `CombatOverlay.tsx` (hex grid layer)
- [ ] Create `HexTile.tsx` component
- [ ] Create `CoverIndicator.tsx`
- [ ] Create `MovementPreview.tsx` (path line)
- [ ] Create `RangeIndicator.tsx` (attack range)
- [ ] Add grid show/hide transitions

### Phase 8 – Combat UI 🟥 {#phase-8}
- [ ] Create `CombatHUD.tsx` wrapper
- [ ] Create `TurnOrderBar.tsx` (initiative display)
- [ ] Create `ActionBar.tsx` (move, attack, gadget, etc.)
- [ ] Create `UnitInfoPanel.tsx` (HP, status)
- [ ] Create `TargetingReticle.tsx` (hit % display)
- [ ] Create `DamageNumbers.tsx` (floating text)

### Phase 9 – Encounter Integration 🟥 {#phase-9}
- [ ] Create encounter trigger system
- [ ] Implement detection-based triggers
- [ ] Add player-initiated combat
- [ ] Create zone-based encounters
- [ ] Implement combat start/end transitions
- [ ] Connect to quest system

### Phase 10 – Polish & Balance 🟥 {#phase-10}
- [ ] Add sound effect triggers
- [ ] Implement camera transitions
- [ ] Add victory/defeat screens
- [ ] Create combat tutorial
- [ ] Balance enemy stats and AI
- [ ] Performance optimization

---

## File Structure

```
src/app/combat/
├── index.ts
├── types.ts
├── state.ts
├── turnMachine.ts
│
├── grid/
│   ├── hexGrid.ts
│   ├── hexTypes.ts
│   ├── pathfinding.ts
│   └── lineOfSight.ts
│
├── units/
│   ├── unitTypes.ts
│   ├── playerUnit.ts
│   ├── enemyAI.ts
│   └── allyUnit.ts
│
├── gadgets/
│   ├── gadgetCatalog.ts
│   ├── gadgetExecutor.ts
│   └── gadgetEffects.ts
│
├── actions/
│   ├── moveAction.ts
│   ├── attackAction.ts
│   ├── gadgetAction.ts
│   └── overwatchAction.ts
│
├── components/
│   ├── CombatOverlay.tsx
│   ├── HexTile.tsx
│   ├── CoverIndicator.tsx
│   ├── MovementPreview.tsx
│   └── RangeIndicator.tsx
│
├── hud/
│   ├── CombatHUD.tsx
│   ├── TurnOrderBar.tsx
│   ├── ActionBar.tsx
│   ├── UnitInfoPanel.tsx
│   └── DamageNumbers.tsx
│
└── encounters/
    ├── encounterTrigger.ts
    ├── encounterTypes.ts
    └── encounterRewards.ts
```

---

## Critical Files to Reference

| File | Purpose |
|------|---------|
| `src/app/world/WorldScene.tsx` | 3D scene integration |
| `src/app/gear/types.ts` | Stat types |
| `src/app/cyberspace/turnMachine.ts` | Turn system pattern |
| `src/app/cyberspace/state.ts` | State pattern |
| `src/app/assetPipeline/` | Asset generation |

---

## Verification

1. **Unit Tests**
   - Hex coordinate math
   - Pathfinding correctness
   - Line-of-sight calculations
   - Damage formulas
   - Turn order logic

2. **Integration Tests**
   - Combat triggers from world
   - Gadget effects apply correctly
   - Enemy AI behaves properly
   - Rewards granted on victory

3. **Manual Testing**
   - Full combat: trigger → fight → victory
   - All gadget types work
   - Cover system functions
   - UI is responsive
   - Performance acceptable

4. **Asset Verification**
   - Hex tiles render correctly
   - Gadget models display
   - Enemy models animate
   - Icons show in action bar

---

## Task Backlog
- Low priority: non-critical combat cosmetics (variant skins, alt tile themes, extra gadget models) routed through `plans/standee-asset-pipeline-rebuild-plan.md`.

## Parallel / Unblock Options

- **Phase 1-5** (logic) can run parallel with **Phase 6** (assets)
- **Phase 7** (3D) can use placeholder cubes initially
- **Phase 8** (HUD) independent of 3D rendering
- **Phase 2** (hex grid) can prototype in isolation

---

## Notes & Blockers

- 2026-01-14: Plan created
- Shares turn-based concepts with Ether Run
- Gadgets may overlap with Ether Run programs (shared catalog?)
- Consider how combat affects world state (bodies, destruction)
- Stealth system may need separate plan (pre-combat infiltration)
