---
title: Hacking Minigame — "Ether Run" System
formula: hacking-minigame
type: plan
version: 1
convoy:
  name: "Ether Run"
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
  - id: phase-6
    needs: [phase-1]
  - id: phase-7
    needs: [phase-5, phase-6]
  - id: phase-8
    needs: [phase-7]
  - id: phase-9
    needs: [phase-4, phase-8]
  - id: phase-10
    needs: [phase-9]
---

# Hacking Minigame — "Ether Run" System

> Status: Active

## Overview

A strategic turn-based hacking minigame in a separate 3D Cyberspace scene. Players navigate node networks, deploy programs, and battle ICE (Intrusion Countermeasures Electronics) in a Tron-inspired neon wireframe environment.

## Outcomes
- Ether Run is playable end-to-end with critical cyberspace assets integrated (node meshes, ICE standees, player avatar, program icons, trace meter, arena grid).

## Core Design

### Gameplay Summary
- **Setting**: 3D Cyberspace (separate R3F scene)
- **Aesthetic**: Tron/Neon Grid — black void, glowing wireframes, neon trails
- **Mechanics**: Turn-based, node network traversal
- **Programs**: Active deployment (spend AP), stat-gated unlocks
- **ICE Types**: Static defenses, patrol hunters, hidden traps
- **Objectives**: Varied by mission (data heist, sabotage, extraction, survival)
- **Stakes**: Program loss + Damage/Trace on failure

### Turn Structure

```
1. PLAYER PHASE (2 Action Points)
   ├─ Move to adjacent node (1 AP)
   ├─ Deploy program (1-2 AP)
   ├─ Interact with node (1 AP)
   ├─ Attack ICE (1 AP)
   └─ Jack-out / End turn

2. ICE PHASE
   ├─ Active ICE moves/attacks
   ├─ Passive ICE triggers
   └─ Trace accumulation

3. SYSTEM PHASE
   ├─ Trace meter update
   └─ Buff/debuff ticks
```

### Trace Meter (Tension Mechanic)
- **0-30%**: Green — Normal
- **31-60%**: Yellow — Patrol ICE activates
- **61-90%**: Red — Hunter ICE spawns
- **91-100%**: Critical — Forced jack-out in 2 turns

---

## Node Types

| Node | Function | AP Cost |
|------|----------|---------|
| Entry | Starting point | - |
| Data | Contains extractable loot | 1 |
| Security | Controls ICE spawning | 1 |
| Firewall | Blocks path | 1 |
| Trap | Hidden, triggers on entry | Auto |
| Relay | Connects distant clusters | 1 |
| Core | Primary objective | 2 |
| Backdoor | Hidden exit | 1 |
| Cache | Bonus programs/credits | 1 |
| Purge | Reduces Trace | 1 |

---

## Program Catalog (15 Programs)

### Attack
| Program | Rarity | AP | Effect |
|---------|--------|-----|--------|
| Spike | Common | 1 | 15 damage (+Control) |
| Shatter | Uncommon | 2 | 25 damage, ignores armor |
| Cascade | Rare | 2 | AoE 20 damage |
| Black Hammer | Legendary | 2 | Execute ICE <40% HP |

### Defense
| Program | Rarity | AP | Effect |
|---------|--------|-----|--------|
| Shield | Common | 1 | Block 20 damage |
| Mirage | Uncommon | 1 | 50% miss chance |
| Fortress | Rare | 2 | Immune 1 turn |

### Utility
| Program | Rarity | AP | Effect |
|---------|--------|-----|--------|
| Ping | Common | 1 | Reveal nodes in range |
| Cloak | Uncommon | 1 | -50% Trace for 3 turns |
| Decrypt | Common | 1 | Unlock node/path |
| Purge | Rare | 1 | Remove debuff, -10 Trace |
| Overclock | Legendary | 2 | +2 AP this turn |

### Movement
| Program | Rarity | AP | Effect |
|---------|--------|-----|--------|
| Warp | Uncommon | 1 | Teleport 3 range |
| Ghost Step | Rare | 1 | Ignore traps this turn |
| Phase | Legendary | 2 | Pass through Firewall |

---

## ICE Catalog (8 Types)

| ICE | Tier | HP | Behavior |
|-----|------|-----|----------|
| Scanner | Sentry | 20 | Static, adds Trace when player nearby |
| Probe | Patrol | 30 | Fixed path patrol |
| Tracker | Hunter | 40 | Pursues player (spawns at 60% Trace) |
| Sentinel | Guardian | 60 | Guards Core, shields allies |
| Firewall | Guardian | 80 | Blocks paths, reflects damage |
| Trace Daemon | Patrol | 25 | No damage, +10 Trace/turn |
| Black ICE | Apex | 100 | Lethal, forces jack-out on kill |
| Warden | Apex | 120 | Boss, multi-phase |

---

## Stat Integration

| Stat | Cyberspace Effect |
|------|-------------------|
| Perception | Trap detection, -Trace per action, reveal range |
| Control | Attack damage, hack success rate |
| Flow | Bonus AP (Surge), program cooldowns |
| Nerve | Integrity (HP), resist forced jack-out |

### Derived Stats
```typescript
integrity = 50 + (Nerve * 5)
traceResistance = Perception / 5
hackPower = Control * 1.5
surgeRate = Flow / 20  // bonus AP every N turns
programSlots = 3 + deck_bonus
```

---

## Asset Pipeline Requirements

### 3D Assets (via Image-to-3D pipeline)

| Asset | Category | Description |
|-------|----------|-------------|
| `cyber_node_data` | prop | Glowing cube, cyan |
| `cyber_node_security` | prop | Shield shape, magenta |
| `cyber_node_firewall` | prop | Wall/barrier, red |
| `cyber_node_core` | prop | Diamond, gold |
| `cyber_node_cache` | prop | Chest/container, yellow |
| `cyber_node_trap` | prop | Spike/mine, hidden red |
| `cyber_player_avatar` | npc | Wireframe humanoid, cyan |
| `cyber_ice_scanner` | npc | Eye/sensor orb |
| `cyber_ice_probe` | npc | Spider/drone |
| `cyber_ice_tracker` | npc | Hound/hunter shape |
| `cyber_ice_sentinel` | npc | Knight/guardian |
| `cyber_ice_black` | npc | Reaper/death shape |
| `cyber_ice_warden` | npc | Large boss form |

### 2D Icons (for HUD/UI)

| Icon | Usage |
|------|-------|
| `icon_program_spike` | Hotbar |
| `icon_program_shield` | Hotbar |
| `icon_program_cloak` | Hotbar |
| `icon_program_warp` | Hotbar |
| `icon_trace_meter` | HUD |
| `icon_integrity` | HUD |
| `icon_action_point` | HUD |

### Audio Assets (placeholders initially)

| Sound | Trigger |
|-------|---------|
| `sfx_move_node` | Player moves |
| `sfx_program_deploy` | Program used |
| `sfx_ice_attack` | ICE attacks |
| `sfx_trace_warning` | Trace threshold |
| `sfx_jack_out` | Exit cyberspace |

---

## Execution Phases

### Phase 1 – Manual Critical Ether Assets + Core Types & State 🟡 {#phase-1}
Manual asset phase. If a required cyberspace asset is missing, default to `ast_placeholder_token_a` (standee token placeholder).
- [ ] Define critical Ether Run asset list (node meshes, ICE standees, player avatar, program icons, trace meter, arena grid).
- [ ] Manually create/kitbash MVP cyberspace assets and export to GLB/PNG standees.
- [ ] Register critical cyberspace assets in the manifest and validate in a test scene.
- [x] Create `src/app/cyberspace/types.ts` with all interfaces
- [x] Create `src/app/cyberspace/state.ts` (Zustand store)
- [x] Create `src/app/cyberspace/turnMachine.ts` (turn phases)
- [x] Define node, ICE, program, and mission types
- [x] Export barrel file `src/app/cyberspace/index.ts`

### Phase 2 – Node & Pathway System ✅ {#phase-2}
- [x] Create node type definitions and generators
- [x] Implement network generation algorithm (seed-based)
- [x] Create pathfinding for node connections
- [x] Implement node interaction handlers
- [x] Add node state machine (active, locked, corrupted, etc.)

### Phase 3 – ICE System ✅ {#phase-3}
- [x] Create ICE type definitions
- [x] Implement behavior handlers per ICE type
- [x] Add ICE pathfinding (A* for hunters)
- [x] Create combat resolution logic
- [x] Implement ICE spawn triggers (Trace thresholds)

### Phase 4 – Program System 🟥 {#phase-4}
- [ ] Create program catalog (15 programs)
- [ ] Implement program execution logic
- [ ] Add program effects (damage, buffs, utility)
- [ ] Integrate with player stats (scaling)
- [ ] Add program loss mechanics on failure

### Phase 5 – Asset Pipeline Integration 🟥 {#phase-5}
- [ ] Add cyberspace assets to asset catalog
- [ ] Create prompts for node meshes (6 types)
- [ ] Create prompts for ICE meshes (6 types)
- [ ] Create prompts for player avatar
- [ ] Generate placeholder icons for programs
- [ ] Add to manifest with cyberspace category

### Phase 6 – 3D Scene Foundation 🟥 {#phase-6}
- [ ] Create `CyberspaceScene.tsx` (separate from WorldScene)
- [ ] Add grid floor with Tron aesthetic
- [ ] Set up black void skybox
- [ ] Add post-processing (bloom, scanlines)
- [ ] Create cyberspace camera rig (overhead + focus modes)

### Phase 7 – 3D Rendering (Nodes, Paths, Entities) 🟥 {#phase-7}
- [ ] Create `CyberspaceNode.tsx` component
- [ ] Create `DataPathway.tsx` (neon tubes)
- [ ] Create `PlayerAvatar.tsx` (wireframe humanoid)
- [ ] Create `ICEMesh.tsx` (per ICE type)
- [ ] Add glow materials and animations
- [ ] Implement movement animations (lerp, trails)

### Phase 8 – HUD & UI 🟥 {#phase-8}
- [ ] Create `CyberspaceHUD.tsx` wrapper
- [ ] Create `TraceMeter.tsx` (color-coded bar)
- [ ] Create `ProgramHotbar.tsx` (slots 1-5)
- [ ] Create `ActionPanel.tsx` (end turn, jack out)
- [ ] Create `CyberspaceMinimap.tsx` (node network)
- [ ] Create `IntegrityBar.tsx` (health display)
- [ ] Style with Tron aesthetic (neon borders, dark bg)

### Phase 9 – Quest & Game Integration 🟥 {#phase-9}
- [ ] Create quest trigger for Ether Run entry
- [ ] Add route `/cyberspace` or modal transition
- [ ] Implement run completion hooks
- [ ] Add reward distribution (credits, XP, programs)
- [ ] Connect program loss to inventory system
- [ ] Add Trace damage to player health/reputation

### Phase 10 – Polish & Audio 🟥 {#phase-10}
- [ ] Add sound effect triggers
- [ ] Implement screen shake on damage
- [ ] Add victory/defeat animations
- [ ] Create first-run tutorial hints
- [ ] Balance pass (HP, damage, Trace rates)
- [ ] Performance optimization

---

## File Structure

```
src/app/cyberspace/
├── index.ts
├── types.ts
├── state.ts
├── turnMachine.ts
├── CyberspaceScene.tsx
│
├── nodes/
│   ├── nodeTypes.ts
│   ├── nodeGenerator.ts
│   └── nodeInteractions.ts
│
├── ice/
│   ├── iceTypes.ts
│   ├── iceBehaviors.ts
│   └── iceAI.ts
│
├── programs/
│   ├── programCatalog.ts
│   ├── programExecutor.ts
│   └── programEffects.ts
│
├── components/
│   ├── CyberspaceCanvas.tsx
│   ├── GridFloor.tsx
│   ├── CyberspaceNode.tsx
│   ├── DataPathway.tsx
│   ├── PlayerAvatar.tsx
│   └── ICEMesh.tsx
│
├── hud/
│   ├── CyberspaceHUD.tsx
│   ├── TraceMeter.tsx
│   ├── ProgramHotbar.tsx
│   ├── ActionPanel.tsx
│   └── CyberspaceMinimap.tsx
│
├── effects/
│   ├── postProcessing.ts
│   └── glowMaterial.ts
│
└── integration/
    ├── questTrigger.ts
    └── runCompletion.ts
```

---

## Critical Files to Reference

| File | Purpose |
|------|---------|
| `src/app/world/WorldScene.tsx` | R3F scene patterns, camera systems |
| `src/app/gear/types.ts` | Stat types for integration |
| `src/app/gear/GearContext.tsx` | Context pattern reference |
| `src/app/gameplay/ice.ts` | Existing ICE foundation |
| `docs/ether-run-loop.md` | Design doc for run stages |
| `src/app/assetPipeline/` | Asset generation integration |

---

## Verification

1. **Unit Tests**
   - Turn state machine transitions
   - Node interaction logic
   - ICE behavior per type
   - Program effect calculations
   - Stat scaling formulas

2. **Integration Tests**
   - Quest triggers Ether Run
   - Completion updates quest state
   - Program loss affects inventory
   - Rewards granted correctly

3. **Manual Testing**
   - Full run: entry → objective → jack-out
   - All ICE types behave correctly
   - All programs function
   - Trace escalation works
   - UI responsive and readable
   - Performance acceptable (60fps)

4. **Asset Verification**
   - All meshes load correctly
   - Glow effects render
   - Icons display in hotbar
   - Audio plays on triggers

---

## Task Backlog
- Low priority: non-critical program/ICE variants and cosmetic node skins routed through `plans/standee-asset-pipeline-rebuild-plan.md`.

## Parallel / Unblock Options

- **Phase 1-4** (logic) can run in parallel with **Phase 5** (assets)
- **Phase 6-7** (3D rendering) can start with placeholder cubes
- **Phase 8** (HUD) independent of 3D work
- **Phase 9** (integration) needs core logic complete

---

## Notes & Blockers

- 2026-01-14: Plan created and approved
- Programs may need to integrate with existing gear/inventory system
- Consider whether cyberspace uses same stat system or derived "cyber stats"
- Audio system not yet built - use placeholder hooks
