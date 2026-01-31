# Cipherphall

> Last Updated: 2026-01-24


Cipherphall is a teal‑soaked, **3D diegetic vibe‑coding RPG**. You explore a low‑poly repo‑city, run agent missions, and build a Streetdeck loadout that shapes how you code, collaborate, and ship under pressure. Every system is accessed through **in‑world terminals** and physical interactions—no web‑app HUDs or menus.

This README is the in‑game instruction guide. It includes:
- How to play the core loops (hub, world, terminal, agent run).
- How progression works (Streetdeck, class, quests, rewards).
- A full gear catalog (100 items, 100 skills, 6 decks) with lore + real‑world vibe implications.

## Playing the Game

**New to Cipherphall?** Start here:
- [Quick Start Guide](docs/QUICK_START.md) - Get up and running in 5 minutes
- [Controls Reference](docs/CONTROLS.md) - Complete keyboard and mouse controls
- [Terminal Commands](docs/TERMINAL_COMMANDS.md) - All available commands by terminal type

**Complete Documentation:**
- [Player Documentation Index](docs/PLAYER_DOCUMENTATION_INDEX.md) - Full documentation hub with all guides, walkthroughs, and references

**Game Design & Lore:**
- [PRD Overview](docs/Cipherphall_PRD.md) - High-level game design
- [Systems PRD](docs/Cipherphall_Systems_PRD.md) - Core systems and mechanics
- [Technical PRD](docs/Cipherphall_Technical_PRD.md) - Architecture and implementation

## Quick Start

1. Start the UI:
   ```bash
   pnpm install
   pnpm dev
   ```
2. Start the Tauri app (optional, for persistence + agent runs):
   ```bash
   # Make sure DATABASE_URL and Codex envs are set in .env
   pnpm dev
   ```

> If running in browser‑only mode, run `pnpm dev:web` and set `VITE_USE_MOCKS=true` to use mock data.

## Diegetic Core Loop (3D World)

Cipherphall is a **3D low‑poly game**. Every interaction happens inside the world:
you click to move, click POIs to auto‑walk into range, and use full‑screen terminals
to drive the game systems. There is no web‑app UI flow.

### Controls
- **Click ground**: move the runner.
- **Click POI**: select + auto‑walk to interact.
- **Terminal**: type commands; `help` lists commands; `exit` or `ESC` returns to the yard.
- **HUD**: press `H` to toggle Streetdeck AR (deck‑tier gated).

### 1) Latchpoint Yard (Hub)
- Hit the **Mission Board** terminal to accept the onboarding contract.
- Use the **Clinic** terminal to buy the Streetdeck and choose a class.
- Use the **Loadout Dock** to select a deck and equip starter gear.
- Use the **Vendor Stall** to buy modules (delivered as physical loot crates).

### 2) Repo City Districts
- Each repo becomes a district block in the teal grid.
- Activity tiers + world modifiers shift danger signals and quest pressure.
- Gates teleport you between the hub and repo districts.

### 3) Agent Ops + City Scan (Terminals)
- **Agent Ops** launches Codex missions and streams summarized progress.
- **City Scan** rescans the repo root and rebuilds the district layout.

### 4) Loot Crates (Physical‑Only Rewards)
- Quest rewards and vendor purchases drop as **in‑world crates**.
- Walk into range and click to pick up; inventory updates after pickup.

## Progression & Systems

### Streetdeck
- Must be owned to unlock agent runs and class specialization.
- Deck tiers increase module/program slot capacity.

### Classes
- **Decker**: precision hacking and terminal mastery.
- **Fixer**: social leverage, vendor control, quest routing.
- **Architect**: world layout influence, long‑term systems control.

### Rewards
- Rewards grant XP, creds, and gear drops.
- Drops are tiered by quest risk (low/medium/high).
- **Gear drops are physical**: rewards spawn loot crates in‑world.

### Loadouts
- **Inventory**: modules you own.
- **Skills**: abilities you can slot.
- **Loadout**: equipped items and skills for active runs.

### Streetdeck AR (HUD)
- HUD visibility is **deck‑tier gated** (tiers 0–5).
- Toggle with `H` or the `ar_settings` terminal at tier 5.
- Higher tiers unlock more telemetry (quest, agent, world, danger).

## Environment Variables (Agent Runs)

Agent runs use Codex CLI with these envs:
- `CODEX_CLI_CMD=codex`
- `CODEX_RUN_ARGS=--ask-for-approval never --sandbox workspace-write exec`
- `CODEX_RUN_PROMPT=...` (supports `{repo_path}` and `{run_id}` placeholders)
- `AGENT_MAX_SECONDS=900`

## Gameplay Loops

- **combat-loop**: tense live‑debugging, fast tactical fixes.
- **quest-loop**: milestone planning, objective pacing.
- **terminal-loop**: security hardening, careful audits.
- **ether-loop**: high‑risk runs, narration clarity.
- **world-loop**: scouting + mapping, context switching.
- **vendor-loop**: negotiation + scope control.

## Terminal Command Guide (MVP)

All commands are typed inside full‑screen terminals. Use `help` at any terminal for the live list.

### Mission Board
- `missions`
- `mission accept onboarding`
- `mission advance`
- `mission claim`
- `risk set low|medium|high`

### Clinic
- `streetdeck buy`
- `streetdeck status`
- `class set decker|fixer|architect`

### Loadout Dock
- `decks`
- `deck select <deck_id>`
- `inventory`
- `skills`
- `equip item <item_id>`
- `equip skill <skill_id>`
- `unequip item <item_id>`
- `unequip skill <skill_id>`

### Vendor Stall
- `shop`
- `buy <item_id>`
- `sell <item_id>`
- `balance`

### Agent Ops
- `runs`
- `run start`
- `run start --repo <path>`
- `run cancel <run_id>`
- `run tail`

### City Scan
- `root set <path>`
- `scan`
- `layout rebuild`
- `snapshot save`

### AR Settings (Tier 5+)
- `hud on|off`
- `hud status`
- `hud widgets`
- `hud widget enable <id>`
- `hud widget disable <id>`
- `hud preset list`
- `hud preset apply <id>`

## Decks (6)

Each deck includes starting gear, slot budgets, a teal placement, and a real‑world vibe implication.


### Deck Profiles

| Deck | Focus | Slots (Modules/Programs) | Teal POI | Vibe Implication | Starting Items | Starting Skills |
| --- | --- | --- | --- | --- | --- | --- |
| **Delta Drift** | scan | 3/4 | Latchpoint Yard | Built for scanning loops and steady vibe coding delivery; keeps live mapping calm while you map repo districts. | item-001, item-002, item-003 | skill-001, skill-002 |
| **Cascade Anchor** | combat | 4/3 | Circuit Docks | Keeps pressure steady during combat loops so you can narrate fixes, revert safely, and return to vibe coding cadence. | item-004, item-005, item-006, item-007 | skill-003, skill-004 |
| **Lagoon Whisper** | terminal | 3/5 | Signal Chapel | Optimized for terminal loops; keeps your vibe coding voice soft while you harden credentials and audit logs. | item-008, item-009, item-010 | skill-005, skill-006 |
| **Ward Signal** | quest | 2/4 | Teal Market | Quest-first deck that keeps stakeholder comms clear; aligns vibe coding check-ins with teal-world objectives. | item-011, item-012 | skill-007, skill-008 |
| **Spine Relay** | ether | 5/2 | Gridfall Atrium | Ether-ready kit for high-risk dives; keeps vibe coding story calm while you narrate the run in real time. | item-013, item-014, item-015, item-016, item-017 | skill-009, skill-010 |
| **Market Pulse** | vendor | 3/3 | Data Bazaar | Trade-forward deck that keeps the teal economy readable while you vibe code, ship patches, and negotiate scope. | item-018, item-019, item-020 | skill-011, skill-012 |

## Items (100)

Items are modules, programs, cyberware, rigs, implants, and consoles that change how you perform in each loop.

### Quiet Relay (item-001)
- **Category:** console
- **Rarity/Tier:** rare / 2
- **Effect:** control +6 (resilience)
- **Loops:** quest-loop, combat-loop
- **Teal Placement:** teal-ward · Latchpoint Yard (bias: hub)
- **Vibe Implication:** Module impact that nudges you toward smaller commits and cleaner diffs in vibe coding with fewer late-night regressions. (Loop: quest-loop)
- **Cost:** 215 creds

### Circuit Patch (item-002)
- **Category:** implant
- **Rarity/Tier:** common / 2
- **Effect:** module_slots +4 (speed)
- **Loops:** vendor-loop, world-loop
- **Teal Placement:** teal-lagoon · Trace Alley (bias: hub)
- **Vibe Implication:** Module impact that translates chaos into a readable backlog before you ship with fewer late-night regressions. (Loop: vendor-loop)
- **Cost:** 834 creds

### Cascade Crown (item-003)
- **Category:** cyberware
- **Rarity/Tier:** uncommon / 2
- **Effect:** program_slots +1 (focus)
- **Loops:** terminal-loop, combat-loop
- **Teal Placement:** teal-lagoon · Signal Chapel (bias: core)
- **Vibe Implication:** Module impact that nudges you toward smaller commits and cleaner diffs in vibe coding while keeping the room engaged. (Loop: terminal-loop)
- **Cost:** 164 creds

### Rift Array (item-004)
- **Category:** module
- **Rarity/Tier:** legendary / 1
- **Effect:** reputation +3 (resilience)
- **Loops:** terminal-loop, world-loop
- **Teal Placement:** teal-grid · Circuit Docks (bias: hub)
- **Vibe Implication:** Module impact that reinforces test-first loops while you vibe code in public and keeps the narrative calm for the stream. (Loop: terminal-loop)
- **Cost:** 911 creds

### Anchor Injector (item-005)
- **Category:** program
- **Rarity/Tier:** common / 4
- **Effect:** flow +2 (stability)
- **Loops:** ether-loop, terminal-loop
- **Teal Placement:** teal-market · Data Bazaar (bias: residential)
- **Vibe Implication:** Module impact that adds a soft landing after a failed build so you can reset without breaking the teal-grid rhythm. (Loop: ether-loop)
- **Cost:** 743 creds

### Neon Array (item-006)
- **Category:** console
- **Rarity/Tier:** uncommon / 2
- **Effect:** nerve +6 (resilience)
- **Loops:** ether-loop, terminal-loop
- **Teal Placement:** teal-lagoon · Circuit Docks (bias: hub)
- **Vibe Implication:** Module impact that reinforces test-first loops while you vibe code in public and keeps the narrative calm for the stream. (Loop: ether-loop)
- **Cost:** 152 creds

### Pulse Fuse (item-007)
- **Category:** cyberware
- **Rarity/Tier:** common / 2
- **Effect:** reputation +2 (focus)
- **Loops:** vendor-loop, terminal-loop
- **Teal Placement:** teal-ward · Signal Chapel (bias: market)
- **Vibe Implication:** Module impact that keeps the vibe meter high when you context-switch and keeps the narrative calm for the stream. (Loop: vendor-loop)
- **Cost:** 262 creds

### Lattice Array (item-008)
- **Category:** implant
- **Rarity/Tier:** rare / 4
- **Effect:** reputation +2 (speed)
- **Loops:** ether-loop, terminal-loop
- **Teal Placement:** teal-grid · Trace Alley (bias: hub)
- **Vibe Implication:** Module impact that translates chaos into a readable backlog before you ship so collaborators trust the pace you set. (Loop: ether-loop)
- **Cost:** 762 creds

### Neon Beacon (item-009)
- **Category:** implant
- **Rarity/Tier:** common / 4
- **Effect:** nerve +5 (stability)
- **Loops:** world-loop, ether-loop
- **Teal Placement:** teal-market · Quiet Mesh Plaza (bias: hub)
- **Vibe Implication:** Module impact that stabilizes flow state during long vibe-coding sessions and keeps the narrative calm for the stream. (Loop: world-loop)
- **Cost:** 888 creds

### Prism Crown (item-010)
- **Category:** module
- **Rarity/Tier:** rare / 4
- **Effect:** control +6 (stability)
- **Loops:** ether-loop, combat-loop
- **Teal Placement:** teal-grid · Quiet Mesh Plaza (bias: residential)
- **Vibe Implication:** Module impact that keeps pair-programming cadence calm when trace pressure spikes with fewer late-night regressions. (Loop: ether-loop)
- **Cost:** 743 creds

### Circuit Spool (item-011)
- **Category:** cyberware
- **Rarity/Tier:** uncommon / 1
- **Effect:** reputation +1 (stealth)
- **Loops:** terminal-loop, ether-loop
- **Teal Placement:** teal-cascade · Circuit Docks (bias: hub)
- **Vibe Implication:** Module impact that adds a soft landing after a failed build so you can reset while keeping the room engaged. (Loop: terminal-loop)
- **Cost:** 700 creds

### Flux Injector (item-012)
- **Category:** console
- **Rarity/Tier:** legendary / 1
- **Effect:** program_slots +2 (focus)
- **Loops:** world-loop, quest-loop
- **Teal Placement:** teal-spine · Teal Market (bias: core)
- **Vibe Implication:** Module impact that keeps pair-programming cadence calm when trace pressure spikes while keeping the room engaged. (Loop: world-loop)
- **Cost:** 336 creds

### Vector Lens (item-013)
- **Category:** console
- **Rarity/Tier:** rare / 4
- **Effect:** module_slots +4 (resilience)
- **Loops:** vendor-loop, terminal-loop
- **Teal Placement:** teal-cascade · Data Bazaar (bias: market)
- **Vibe Implication:** Module impact that translates chaos into a readable backlog before you ship so collaborators trust the pace you set. (Loop: vendor-loop)
- **Cost:** 466 creds

### Teal Gate (item-014)
- **Category:** implant
- **Rarity/Tier:** uncommon / 2
- **Effect:** perception +2 (stealth)
- **Loops:** combat-loop, vendor-loop
- **Teal Placement:** teal-grid · Circuit Docks (bias: core)
- **Vibe Implication:** Module impact that stabilizes flow state during long vibe-coding sessions while keeping the room engaged. (Loop: combat-loop)
- **Cost:** 405 creds

### Echo Lens (item-015)
- **Category:** implant
- **Rarity/Tier:** uncommon / 4
- **Effect:** control +2 (stealth)
- **Loops:** ether-loop, vendor-loop
- **Teal Placement:** teal-ward · Teal Market (bias: residential)
- **Vibe Implication:** Module impact that nudges you toward smaller commits and cleaner diffs in vibe coding and keeps the narrative calm for the stream. (Loop: ether-loop)
- **Cost:** 540 creds

### Rift Buffer (item-016)
- **Category:** console
- **Rarity/Tier:** common / 1
- **Effect:** nerve +1 (speed)
- **Loops:** vendor-loop, terminal-loop
- **Teal Placement:** teal-spine · Trace Alley (bias: decay)
- **Vibe Implication:** Module impact that reinforces test-first loops while you vibe code in public without breaking the teal-grid rhythm. (Loop: vendor-loop)
- **Cost:** 552 creds

### Neon Antenna (item-017)
- **Category:** rig
- **Rarity/Tier:** uncommon / 1
- **Effect:** nerve +1 (resilience)
- **Loops:** world-loop, combat-loop
- **Teal Placement:** teal-cascade · Teal Market (bias: market)
- **Vibe Implication:** Module impact that stabilizes flow state during long vibe-coding sessions so collaborators trust the pace you set. (Loop: world-loop)
- **Cost:** 617 creds

### Echo Lens (item-018)
- **Category:** rig
- **Rarity/Tier:** common / 2
- **Effect:** nerve +3 (focus)
- **Loops:** combat-loop, ether-loop
- **Teal Placement:** teal-market · Ferry Node 7 (bias: core)
- **Vibe Implication:** Module impact that tunes your attention for deliberate refactor passes and keeps the review queue respectful. (Loop: combat-loop)
- **Cost:** 278 creds

### Circuit Spine (item-019)
- **Category:** program
- **Rarity/Tier:** common / 1
- **Effect:** module_slots +1 (resilience)
- **Loops:** terminal-loop, combat-loop
- **Teal Placement:** teal-spine · Latchpoint Yard (bias: market)
- **Vibe Implication:** Module impact that translates chaos into a readable backlog before you ship with fewer late-night regressions. (Loop: terminal-loop)
- **Cost:** 640 creds

### Flux Coil (item-020)
- **Category:** module
- **Rarity/Tier:** common / 2
- **Effect:** nerve +2 (resilience)
- **Loops:** combat-loop, world-loop
- **Teal Placement:** teal-grid · Gridfall Atrium (bias: decay)
- **Vibe Implication:** Module impact that stabilizes flow state during long vibe-coding sessions with fewer late-night regressions. (Loop: combat-loop)
- **Cost:** 698 creds

### Shard Crown (item-021)
- **Category:** cyberware
- **Rarity/Tier:** uncommon / 3
- **Effect:** control +2 (stability)
- **Loops:** terminal-loop, ether-loop
- **Teal Placement:** teal-grid · Ferry Node 7 (bias: hub)
- **Vibe Implication:** Module impact that translates chaos into a readable backlog before you ship while keeping the room engaged. (Loop: terminal-loop)
- **Cost:** 756 creds

### Harbor Mirror (item-022)
- **Category:** module
- **Rarity/Tier:** uncommon / 3
- **Effect:** control +2 (stability)
- **Loops:** terminal-loop, combat-loop
- **Teal Placement:** teal-ward · Signal Chapel (bias: core)
- **Vibe Implication:** Module impact that tunes your attention for deliberate refactor passes without breaking the teal-grid rhythm. (Loop: terminal-loop)
- **Cost:** 746 creds

### Shard Relay (item-023)
- **Category:** console
- **Rarity/Tier:** rare / 1
- **Effect:** control +1 (resilience)
- **Loops:** terminal-loop, combat-loop
- **Teal Placement:** teal-lagoon · Circuit Docks (bias: core)
- **Vibe Implication:** Module impact that keeps pair-programming cadence calm when trace pressure spikes while keeping the room engaged. (Loop: terminal-loop)
- **Cost:** 854 creds

### Pulse Lens (item-024)
- **Category:** console
- **Rarity/Tier:** rare / 4
- **Effect:** flow +6 (focus)
- **Loops:** combat-loop, vendor-loop
- **Teal Placement:** teal-grid · Trace Alley (bias: residential)
- **Vibe Implication:** Module impact that tunes your attention for deliberate refactor passes so collaborators trust the pace you set. (Loop: combat-loop)
- **Cost:** 772 creds

### Prism Coil (item-025)
- **Category:** console
- **Rarity/Tier:** legendary / 4
- **Effect:** reputation +1 (speed)
- **Loops:** combat-loop, vendor-loop
- **Teal Placement:** teal-spine · Trace Alley (bias: core)
- **Vibe Implication:** Module impact that stabilizes flow state during long vibe-coding sessions while keeping the room engaged. (Loop: combat-loop)
- **Cost:** 560 creds

### Ghost Buffer (item-026)
- **Category:** cyberware
- **Rarity/Tier:** rare / 1
- **Effect:** flow +6 (stealth)
- **Loops:** quest-loop, vendor-loop
- **Teal Placement:** teal-ward · Trace Alley (bias: core)
- **Vibe Implication:** Module impact that adds a soft landing after a failed build so you can reset with fewer late-night regressions. (Loop: quest-loop)
- **Cost:** 362 creds

### Neon Coil (item-027)
- **Category:** rig
- **Rarity/Tier:** common / 2
- **Effect:** module_slots +6 (speed)
- **Loops:** terminal-loop, ether-loop
- **Teal Placement:** teal-market · Teal Market (bias: hub)
- **Vibe Implication:** Module impact that tunes your attention for deliberate refactor passes without breaking the teal-grid rhythm. (Loop: terminal-loop)
- **Cost:** 159 creds

### Echo Patch (item-028)
- **Category:** program
- **Rarity/Tier:** legendary / 3
- **Effect:** flow +1 (speed)
- **Loops:** quest-loop, vendor-loop
- **Teal Placement:** teal-lagoon · Signal Chapel (bias: hub)
- **Vibe Implication:** Module impact that keeps the vibe meter high when you context-switch while keeping the room engaged. (Loop: quest-loop)
- **Cost:** 479 creds

### Shard Fuse (item-029)
- **Category:** console
- **Rarity/Tier:** rare / 1
- **Effect:** perception +5 (stability)
- **Loops:** terminal-loop, quest-loop
- **Teal Placement:** teal-spine · Lagoon Switchyard (bias: decay)
- **Vibe Implication:** Module impact that stabilizes flow state during long vibe-coding sessions so collaborators trust the pace you set. (Loop: terminal-loop)
- **Cost:** 866 creds

### Pulse Beacon (item-030)
- **Category:** implant
- **Rarity/Tier:** common / 4
- **Effect:** reputation +1 (focus)
- **Loops:** quest-loop, terminal-loop
- **Teal Placement:** teal-spine · Lagoon Switchyard (bias: market)
- **Vibe Implication:** Module impact that stabilizes flow state during long vibe-coding sessions with fewer late-night regressions. (Loop: quest-loop)
- **Cost:** 561 creds

### Flux Crown (item-031)
- **Category:** implant
- **Rarity/Tier:** rare / 1
- **Effect:** module_slots +3 (focus)
- **Loops:** terminal-loop, world-loop
- **Teal Placement:** teal-market · Quiet Mesh Plaza (bias: residential)
- **Vibe Implication:** Module impact that adds a soft landing after a failed build so you can reset and keeps the review queue respectful. (Loop: terminal-loop)
- **Cost:** 250 creds

### Circuit Beacon (item-032)
- **Category:** console
- **Rarity/Tier:** legendary / 2
- **Effect:** reputation +4 (resilience)
- **Loops:** world-loop, terminal-loop
- **Teal Placement:** teal-lagoon · Teal Market (bias: market)
- **Vibe Implication:** Module impact that stabilizes flow state during long vibe-coding sessions while keeping the room engaged. (Loop: world-loop)
- **Cost:** 713 creds

### Glyph Crown (item-033)
- **Category:** rig
- **Rarity/Tier:** legendary / 4
- **Effect:** module_slots +4 (speed)
- **Loops:** quest-loop, world-loop
- **Teal Placement:** teal-spine · Lagoon Switchyard (bias: core)
- **Vibe Implication:** Module impact that nudges you toward smaller commits and cleaner diffs in vibe coding while keeping the room engaged. (Loop: quest-loop)
- **Cost:** 215 creds

### Lattice Spine (item-034)
- **Category:** program
- **Rarity/Tier:** uncommon / 2
- **Effect:** perception +4 (resilience)
- **Loops:** combat-loop, quest-loop
- **Teal Placement:** teal-ward · Circuit Docks (bias: core)
- **Vibe Implication:** Module impact that nudges you toward smaller commits and cleaner diffs in vibe coding and keeps the review queue respectful. (Loop: combat-loop)
- **Cost:** 855 creds

### Moss Module (item-035)
- **Category:** rig
- **Rarity/Tier:** uncommon / 2
- **Effect:** module_slots +1 (focus)
- **Loops:** vendor-loop, combat-loop
- **Teal Placement:** teal-market · Ferry Node 7 (bias: core)
- **Vibe Implication:** Module impact that reinforces test-first loops while you vibe code in public without breaking the teal-grid rhythm. (Loop: vendor-loop)
- **Cost:** 171 creds

### Vector Patch (item-036)
- **Category:** module
- **Rarity/Tier:** legendary / 2
- **Effect:** program_slots +5 (resilience)
- **Loops:** ether-loop, world-loop
- **Teal Placement:** teal-spine · Teal Market (bias: core)
- **Vibe Implication:** Module impact that adds a soft landing after a failed build so you can reset and keeps the review queue respectful. (Loop: ether-loop)
- **Cost:** 681 creds

### Rift Coil (item-037)
- **Category:** console
- **Rarity/Tier:** legendary / 4
- **Effect:** flow +5 (focus)
- **Loops:** quest-loop, terminal-loop
- **Teal Placement:** teal-ward · Signal Chapel (bias: hub)
- **Vibe Implication:** Module impact that reinforces test-first loops while you vibe code in public while keeping the room engaged. (Loop: quest-loop)
- **Cost:** 360 creds

### Prism Crown (item-038)
- **Category:** cyberware
- **Rarity/Tier:** common / 2
- **Effect:** control +6 (speed)
- **Loops:** quest-loop, ether-loop
- **Teal Placement:** teal-ward · Lagoon Switchyard (bias: decay)
- **Vibe Implication:** Module impact that reinforces test-first loops while you vibe code in public so collaborators trust the pace you set. (Loop: quest-loop)
- **Cost:** 675 creds

### Rift Beacon (item-039)
- **Category:** module
- **Rarity/Tier:** uncommon / 4
- **Effect:** nerve +5 (focus)
- **Loops:** world-loop, combat-loop
- **Teal Placement:** teal-lagoon · Teal Market (bias: residential)
- **Vibe Implication:** Module impact that translates chaos into a readable backlog before you ship so collaborators trust the pace you set. (Loop: world-loop)
- **Cost:** 549 creds

### Vector Array (item-040)
- **Category:** implant
- **Rarity/Tier:** uncommon / 4
- **Effect:** control +4 (stealth)
- **Loops:** terminal-loop, ether-loop
- **Teal Placement:** teal-market · Trace Alley (bias: decay)
- **Vibe Implication:** Module impact that keeps the vibe meter high when you context-switch while keeping the room engaged. (Loop: terminal-loop)
- **Cost:** 598 creds

### Ghost Spur (item-041)
- **Category:** implant
- **Rarity/Tier:** common / 4
- **Effect:** reputation +1 (focus)
- **Loops:** world-loop, combat-loop
- **Teal Placement:** teal-cascade · Signal Chapel (bias: hub)
- **Vibe Implication:** Module impact that keeps pair-programming cadence calm when trace pressure spikes and keeps the review queue respectful. (Loop: world-loop)
- **Cost:** 508 creds

### Pulse Lens (item-042)
- **Category:** rig
- **Rarity/Tier:** rare / 3
- **Effect:** program_slots +4 (stability)
- **Loops:** ether-loop, terminal-loop
- **Teal Placement:** teal-grid · Latchpoint Yard (bias: core)
- **Vibe Implication:** Module impact that nudges you toward smaller commits and cleaner diffs in vibe coding and keeps the review queue respectful. (Loop: ether-loop)
- **Cost:** 478 creds

### Lattice Injector (item-043)
- **Category:** console
- **Rarity/Tier:** common / 1
- **Effect:** control +5 (speed)
- **Loops:** quest-loop, combat-loop
- **Teal Placement:** teal-ward · Gridfall Atrium (bias: hub)
- **Vibe Implication:** Module impact that reinforces test-first loops while you vibe code in public without breaking the teal-grid rhythm. (Loop: quest-loop)
- **Cost:** 343 creds

### Rift Antenna (item-044)
- **Category:** cyberware
- **Rarity/Tier:** uncommon / 1
- **Effect:** program_slots +1 (resilience)
- **Loops:** quest-loop, terminal-loop
- **Teal Placement:** teal-spine · Teal Market (bias: decay)
- **Vibe Implication:** Module impact that stabilizes flow state during long vibe-coding sessions while keeping the room engaged. (Loop: quest-loop)
- **Cost:** 852 creds

### Circuit Injector (item-045)
- **Category:** implant
- **Rarity/Tier:** uncommon / 1
- **Effect:** module_slots +1 (resilience)
- **Loops:** terminal-loop, world-loop
- **Teal Placement:** teal-spine · Lagoon Switchyard (bias: decay)
- **Vibe Implication:** Module impact that stabilizes flow state during long vibe-coding sessions while keeping the room engaged. (Loop: terminal-loop)
- **Cost:** 190 creds

### Shard Crown (item-046)
- **Category:** module
- **Rarity/Tier:** legendary / 4
- **Effect:** perception +6 (focus)
- **Loops:** ether-loop, terminal-loop
- **Teal Placement:** teal-cascade · Signal Chapel (bias: core)
- **Vibe Implication:** Module impact that keeps pair-programming cadence calm when trace pressure spikes and keeps the review queue respectful. (Loop: ether-loop)
- **Cost:** 750 creds

### Vector Module (item-047)
- **Category:** rig
- **Rarity/Tier:** legendary / 3
- **Effect:** flow +3 (focus)
- **Loops:** quest-loop, combat-loop
- **Teal Placement:** teal-spine · Teal Market (bias: core)
- **Vibe Implication:** Module impact that reinforces test-first loops while you vibe code in public and keeps the review queue respectful. (Loop: quest-loop)
- **Cost:** 464 creds

### Teal Module (item-048)
- **Category:** cyberware
- **Rarity/Tier:** uncommon / 4
- **Effect:** control +3 (stability)
- **Loops:** terminal-loop, vendor-loop
- **Teal Placement:** teal-grid · Circuit Docks (bias: core)
- **Vibe Implication:** Module impact that tunes your attention for deliberate refactor passes with fewer late-night regressions. (Loop: terminal-loop)
- **Cost:** 207 creds

### Lattice Beacon (item-049)
- **Category:** rig
- **Rarity/Tier:** uncommon / 4
- **Effect:** module_slots +4 (stealth)
- **Loops:** vendor-loop, ether-loop
- **Teal Placement:** teal-cascade · Circuit Docks (bias: decay)
- **Vibe Implication:** Module impact that nudges you toward smaller commits and cleaner diffs in vibe coding while keeping the room engaged. (Loop: vendor-loop)
- **Cost:** 433 creds

### Harbor Keystone (item-050)
- **Category:** rig
- **Rarity/Tier:** rare / 4
- **Effect:** module_slots +3 (focus)
- **Loops:** world-loop, terminal-loop
- **Teal Placement:** teal-lagoon · Data Bazaar (bias: market)
- **Vibe Implication:** Module impact that tunes your attention for deliberate refactor passes while keeping the room engaged. (Loop: world-loop)
- **Cost:** 858 creds

### Circuit Crown (item-051)
- **Category:** module
- **Rarity/Tier:** uncommon / 2
- **Effect:** control +3 (resilience)
- **Loops:** vendor-loop, ether-loop
- **Teal Placement:** teal-cascade · Circuit Docks (bias: residential)
- **Vibe Implication:** Module impact that tunes your attention for deliberate refactor passes so collaborators trust the pace you set. (Loop: vendor-loop)
- **Cost:** 489 creds

### Neon Spine (item-052)
- **Category:** module
- **Rarity/Tier:** uncommon / 3
- **Effect:** perception +3 (speed)
- **Loops:** combat-loop, world-loop
- **Teal Placement:** teal-grid · Signal Chapel (bias: core)
- **Vibe Implication:** Module impact that translates chaos into a readable backlog before you ship so collaborators trust the pace you set. (Loop: combat-loop)
- **Cost:** 600 creds

### Echo Harness (item-053)
- **Category:** cyberware
- **Rarity/Tier:** uncommon / 1
- **Effect:** flow +1 (focus)
- **Loops:** ether-loop, combat-loop
- **Teal Placement:** teal-spine · Trace Alley (bias: hub)
- **Vibe Implication:** Module impact that translates chaos into a readable backlog before you ship so collaborators trust the pace you set. (Loop: ether-loop)
- **Cost:** 272 creds

### Harbor Spine (item-054)
- **Category:** module
- **Rarity/Tier:** uncommon / 1
- **Effect:** reputation +5 (resilience)
- **Loops:** ether-loop, world-loop
- **Teal Placement:** teal-ward · Ferry Node 7 (bias: decay)
- **Vibe Implication:** Module impact that reinforces test-first loops while you vibe code in public with fewer late-night regressions. (Loop: ether-loop)
- **Cost:** 424 creds

### Harbor Beacon (item-055)
- **Category:** cyberware
- **Rarity/Tier:** common / 1
- **Effect:** program_slots +3 (stealth)
- **Loops:** quest-loop, vendor-loop
- **Teal Placement:** teal-cascade · Data Bazaar (bias: core)
- **Vibe Implication:** Module impact that keeps pair-programming cadence calm when trace pressure spikes without breaking the teal-grid rhythm. (Loop: quest-loop)
- **Cost:** 280 creds

### Teal Beacon (item-056)
- **Category:** rig
- **Rarity/Tier:** legendary / 3
- **Effect:** perception +6 (stability)
- **Loops:** quest-loop, terminal-loop
- **Teal Placement:** teal-market · Signal Chapel (bias: market)
- **Vibe Implication:** Module impact that translates chaos into a readable backlog before you ship so collaborators trust the pace you set. (Loop: quest-loop)
- **Cost:** 760 creds

### Harbor Lens (item-057)
- **Category:** rig
- **Rarity/Tier:** common / 2
- **Effect:** module_slots +2 (stealth)
- **Loops:** quest-loop, terminal-loop
- **Teal Placement:** teal-lagoon · Gridfall Atrium (bias: core)
- **Vibe Implication:** Module impact that stabilizes flow state during long vibe-coding sessions without breaking the teal-grid rhythm. (Loop: quest-loop)
- **Cost:** 415 creds

### Rift Mirror (item-058)
- **Category:** rig
- **Rarity/Tier:** rare / 4
- **Effect:** flow +4 (focus)
- **Loops:** world-loop, vendor-loop
- **Teal Placement:** teal-grid · Lagoon Switchyard (bias: decay)
- **Vibe Implication:** Module impact that nudges you toward smaller commits and cleaner diffs in vibe coding with fewer late-night regressions. (Loop: world-loop)
- **Cost:** 738 creds

### Prism Relay (item-059)
- **Category:** module
- **Rarity/Tier:** uncommon / 1
- **Effect:** program_slots +5 (stealth)
- **Loops:** vendor-loop, terminal-loop
- **Teal Placement:** teal-spine · Signal Chapel (bias: decay)
- **Vibe Implication:** Module impact that keeps pair-programming cadence calm when trace pressure spikes and keeps the review queue respectful. (Loop: vendor-loop)
- **Cost:** 305 creds

### Harbor Beacon (item-060)
- **Category:** console
- **Rarity/Tier:** legendary / 1
- **Effect:** nerve +3 (stability)
- **Loops:** terminal-loop, ether-loop
- **Teal Placement:** teal-lagoon · Ferry Node 7 (bias: decay)
- **Vibe Implication:** Module impact that nudges you toward smaller commits and cleaner diffs in vibe coding without breaking the teal-grid rhythm. (Loop: terminal-loop)
- **Cost:** 415 creds

### Moss Array (item-061)
- **Category:** module
- **Rarity/Tier:** legendary / 1
- **Effect:** flow +1 (focus)
- **Loops:** terminal-loop, vendor-loop
- **Teal Placement:** teal-spine · Teal Market (bias: decay)
- **Vibe Implication:** Module impact that stabilizes flow state during long vibe-coding sessions and keeps the narrative calm for the stream. (Loop: terminal-loop)
- **Cost:** 175 creds

### Circuit Shell (item-062)
- **Category:** cyberware
- **Rarity/Tier:** legendary / 4
- **Effect:** program_slots +3 (resilience)
- **Loops:** combat-loop, quest-loop
- **Teal Placement:** teal-ward · Data Bazaar (bias: decay)
- **Vibe Implication:** Module impact that keeps pair-programming cadence calm when trace pressure spikes while keeping the room engaged. (Loop: combat-loop)
- **Cost:** 149 creds

### Glyph Patch (item-063)
- **Category:** console
- **Rarity/Tier:** uncommon / 3
- **Effect:** reputation +4 (stealth)
- **Loops:** combat-loop, world-loop
- **Teal Placement:** teal-ward · Trace Alley (bias: hub)
- **Vibe Implication:** Module impact that reinforces test-first loops while you vibe code in public so collaborators trust the pace you set. (Loop: combat-loop)
- **Cost:** 630 creds

### Anchor Shell (item-064)
- **Category:** console
- **Rarity/Tier:** rare / 4
- **Effect:** program_slots +2 (focus)
- **Loops:** ether-loop, vendor-loop
- **Teal Placement:** teal-cascade · Quiet Mesh Plaza (bias: core)
- **Vibe Implication:** Module impact that keeps pair-programming cadence calm when trace pressure spikes and keeps the review queue respectful. (Loop: ether-loop)
- **Cost:** 884 creds

### Ghost Injector (item-065)
- **Category:** cyberware
- **Rarity/Tier:** legendary / 3
- **Effect:** program_slots +1 (stability)
- **Loops:** world-loop, terminal-loop
- **Teal Placement:** teal-spine · Trace Alley (bias: decay)
- **Vibe Implication:** Module impact that tunes your attention for deliberate refactor passes with fewer late-night regressions. (Loop: world-loop)
- **Cost:** 577 creds

### Vector Module (item-066)
- **Category:** cyberware
- **Rarity/Tier:** rare / 4
- **Effect:** nerve +6 (speed)
- **Loops:** terminal-loop, quest-loop
- **Teal Placement:** teal-ward · Lagoon Switchyard (bias: hub)
- **Vibe Implication:** Module impact that keeps the vibe meter high when you context-switch without breaking the teal-grid rhythm. (Loop: terminal-loop)
- **Cost:** 882 creds

### Echo Fuse (item-067)
- **Category:** rig
- **Rarity/Tier:** uncommon / 4
- **Effect:** perception +5 (stability)
- **Loops:** quest-loop, world-loop
- **Teal Placement:** teal-grid · Ferry Node 7 (bias: core)
- **Vibe Implication:** Module impact that nudges you toward smaller commits and cleaner diffs in vibe coding and keeps the review queue respectful. (Loop: quest-loop)
- **Cost:** 135 creds

### Ghost Beacon (item-068)
- **Category:** console
- **Rarity/Tier:** uncommon / 1
- **Effect:** nerve +5 (focus)
- **Loops:** terminal-loop, vendor-loop
- **Teal Placement:** teal-market · Teal Market (bias: core)
- **Vibe Implication:** Module impact that nudges you toward smaller commits and cleaner diffs in vibe coding while keeping the room engaged. (Loop: terminal-loop)
- **Cost:** 444 creds

### Echo Array (item-069)
- **Category:** module
- **Rarity/Tier:** common / 2
- **Effect:** module_slots +2 (stealth)
- **Loops:** vendor-loop, terminal-loop
- **Teal Placement:** teal-market · Ferry Node 7 (bias: hub)
- **Vibe Implication:** Module impact that keeps the vibe meter high when you context-switch so collaborators trust the pace you set. (Loop: vendor-loop)
- **Cost:** 290 creds

### Anchor Relay (item-070)
- **Category:** module
- **Rarity/Tier:** rare / 1
- **Effect:** flow +4 (speed)
- **Loops:** terminal-loop, vendor-loop
- **Teal Placement:** teal-ward · Trace Alley (bias: core)
- **Vibe Implication:** Module impact that reinforces test-first loops while you vibe code in public with fewer late-night regressions. (Loop: terminal-loop)
- **Cost:** 294 creds

### Neon Injector (item-071)
- **Category:** implant
- **Rarity/Tier:** legendary / 2
- **Effect:** nerve +2 (focus)
- **Loops:** world-loop, quest-loop
- **Teal Placement:** teal-lagoon · Ferry Node 7 (bias: hub)
- **Vibe Implication:** Module impact that tunes your attention for deliberate refactor passes and keeps the review queue respectful. (Loop: world-loop)
- **Cost:** 414 creds

### Vector Coil (item-072)
- **Category:** module
- **Rarity/Tier:** legendary / 3
- **Effect:** reputation +6 (stability)
- **Loops:** terminal-loop, ether-loop
- **Teal Placement:** teal-cascade · Ferry Node 7 (bias: decay)
- **Vibe Implication:** Module impact that translates chaos into a readable backlog before you ship while keeping the room engaged. (Loop: terminal-loop)
- **Cost:** 229 creds

### Lattice Fuse (item-073)
- **Category:** implant
- **Rarity/Tier:** rare / 3
- **Effect:** module_slots +6 (focus)
- **Loops:** terminal-loop, combat-loop
- **Teal Placement:** teal-spine · Gridfall Atrium (bias: hub)
- **Vibe Implication:** Module impact that tunes your attention for deliberate refactor passes so collaborators trust the pace you set. (Loop: terminal-loop)
- **Cost:** 883 creds

### Echo Spine (item-074)
- **Category:** program
- **Rarity/Tier:** rare / 2
- **Effect:** module_slots +3 (speed)
- **Loops:** quest-loop, world-loop
- **Teal Placement:** teal-market · Signal Chapel (bias: hub)
- **Vibe Implication:** Module impact that nudges you toward smaller commits and cleaner diffs in vibe coding and keeps the narrative calm for the stream. (Loop: quest-loop)
- **Cost:** 571 creds

### Signal Gate (item-075)
- **Category:** cyberware
- **Rarity/Tier:** uncommon / 1
- **Effect:** flow +2 (speed)
- **Loops:** terminal-loop, ether-loop
- **Teal Placement:** teal-lagoon · Quiet Mesh Plaza (bias: core)
- **Vibe Implication:** Module impact that keeps pair-programming cadence calm when trace pressure spikes with fewer late-night regressions. (Loop: terminal-loop)
- **Cost:** 399 creds

### Neon Antenna (item-076)
- **Category:** rig
- **Rarity/Tier:** rare / 3
- **Effect:** program_slots +1 (speed)
- **Loops:** combat-loop, ether-loop
- **Teal Placement:** teal-market · Quiet Mesh Plaza (bias: decay)
- **Vibe Implication:** Module impact that reinforces test-first loops while you vibe code in public and keeps the narrative calm for the stream. (Loop: combat-loop)
- **Cost:** 494 creds

### Flux Fuse (item-077)
- **Category:** module
- **Rarity/Tier:** rare / 1
- **Effect:** nerve +5 (focus)
- **Loops:** terminal-loop, vendor-loop
- **Teal Placement:** teal-market · Ferry Node 7 (bias: market)
- **Vibe Implication:** Module impact that adds a soft landing after a failed build so you can reset so collaborators trust the pace you set. (Loop: terminal-loop)
- **Cost:** 145 creds

### Glyph Array (item-078)
- **Category:** cyberware
- **Rarity/Tier:** uncommon / 1
- **Effect:** module_slots +6 (focus)
- **Loops:** ether-loop, terminal-loop
- **Teal Placement:** teal-grid · Signal Chapel (bias: hub)
- **Vibe Implication:** Module impact that nudges you toward smaller commits and cleaner diffs in vibe coding without breaking the teal-grid rhythm. (Loop: ether-loop)
- **Cost:** 624 creds

### Quiet Mirror (item-079)
- **Category:** program
- **Rarity/Tier:** uncommon / 4
- **Effect:** nerve +4 (resilience)
- **Loops:** terminal-loop, world-loop
- **Teal Placement:** teal-market · Ferry Node 7 (bias: hub)
- **Vibe Implication:** Module impact that keeps pair-programming cadence calm when trace pressure spikes and keeps the review queue respectful. (Loop: terminal-loop)
- **Cost:** 750 creds

### Cascade Antenna (item-080)
- **Category:** module
- **Rarity/Tier:** rare / 2
- **Effect:** nerve +3 (stealth)
- **Loops:** ether-loop, quest-loop
- **Teal Placement:** teal-market · Latchpoint Yard (bias: residential)
- **Vibe Implication:** Module impact that adds a soft landing after a failed build so you can reset with fewer late-night regressions. (Loop: ether-loop)
- **Cost:** 527 creds

### Prism Lens (item-081)
- **Category:** module
- **Rarity/Tier:** legendary / 1
- **Effect:** module_slots +1 (stealth)
- **Loops:** quest-loop, world-loop
- **Teal Placement:** teal-cascade · Circuit Docks (bias: core)
- **Vibe Implication:** Module impact that adds a soft landing after a failed build so you can reset without breaking the teal-grid rhythm. (Loop: quest-loop)
- **Cost:** 190 creds

### Vector Lens (item-082)
- **Category:** implant
- **Rarity/Tier:** uncommon / 2
- **Effect:** flow +1 (stability)
- **Loops:** quest-loop, world-loop
- **Teal Placement:** teal-spine · Trace Alley (bias: residential)
- **Vibe Implication:** Module impact that keeps pair-programming cadence calm when trace pressure spikes without breaking the teal-grid rhythm. (Loop: quest-loop)
- **Cost:** 232 creds

### Teal Spool (item-083)
- **Category:** module
- **Rarity/Tier:** rare / 2
- **Effect:** reputation +2 (stability)
- **Loops:** terminal-loop, combat-loop
- **Teal Placement:** teal-market · Quiet Mesh Plaza (bias: decay)
- **Vibe Implication:** Module impact that stabilizes flow state during long vibe-coding sessions without breaking the teal-grid rhythm. (Loop: terminal-loop)
- **Cost:** 236 creds

### Flux Module (item-084)
- **Category:** rig
- **Rarity/Tier:** rare / 1
- **Effect:** nerve +5 (stealth)
- **Loops:** world-loop, quest-loop
- **Teal Placement:** teal-market · Latchpoint Yard (bias: hub)
- **Vibe Implication:** Module impact that tunes your attention for deliberate refactor passes and keeps the review queue respectful. (Loop: world-loop)
- **Cost:** 610 creds

### Moss Beacon (item-085)
- **Category:** console
- **Rarity/Tier:** common / 4
- **Effect:** module_slots +1 (stability)
- **Loops:** ether-loop, combat-loop
- **Teal Placement:** teal-cascade · Gridfall Atrium (bias: residential)
- **Vibe Implication:** Module impact that keeps pair-programming cadence calm when trace pressure spikes so collaborators trust the pace you set. (Loop: ether-loop)
- **Cost:** 768 creds

### Harbor Array (item-086)
- **Category:** console
- **Rarity/Tier:** rare / 4
- **Effect:** reputation +4 (resilience)
- **Loops:** world-loop, terminal-loop
- **Teal Placement:** teal-market · Quiet Mesh Plaza (bias: hub)
- **Vibe Implication:** Module impact that keeps the vibe meter high when you context-switch so collaborators trust the pace you set. (Loop: world-loop)
- **Cost:** 858 creds

### Circuit Beacon (item-087)
- **Category:** rig
- **Rarity/Tier:** uncommon / 4
- **Effect:** flow +4 (stealth)
- **Loops:** ether-loop, vendor-loop
- **Teal Placement:** teal-lagoon · Lagoon Switchyard (bias: residential)
- **Vibe Implication:** Module impact that adds a soft landing after a failed build so you can reset and keeps the review queue respectful. (Loop: ether-loop)
- **Cost:** 276 creds

### Echo Injector (item-088)
- **Category:** module
- **Rarity/Tier:** common / 1
- **Effect:** nerve +2 (resilience)
- **Loops:** combat-loop, terminal-loop
- **Teal Placement:** teal-spine · Lagoon Switchyard (bias: core)
- **Vibe Implication:** Module impact that stabilizes flow state during long vibe-coding sessions with fewer late-night regressions. (Loop: combat-loop)
- **Cost:** 806 creds

### Quiet Beacon (item-089)
- **Category:** cyberware
- **Rarity/Tier:** legendary / 1
- **Effect:** flow +3 (stealth)
- **Loops:** world-loop, terminal-loop
- **Teal Placement:** teal-market · Circuit Docks (bias: decay)
- **Vibe Implication:** Module impact that reinforces test-first loops while you vibe code in public without breaking the teal-grid rhythm. (Loop: world-loop)
- **Cost:** 230 creds

### Vertex Array (item-090)
- **Category:** cyberware
- **Rarity/Tier:** common / 3
- **Effect:** reputation +5 (resilience)
- **Loops:** quest-loop, ether-loop
- **Teal Placement:** teal-market · Latchpoint Yard (bias: residential)
- **Vibe Implication:** Module impact that stabilizes flow state during long vibe-coding sessions with fewer late-night regressions. (Loop: quest-loop)
- **Cost:** 304 creds

### Prism Spine (item-091)
- **Category:** cyberware
- **Rarity/Tier:** rare / 1
- **Effect:** control +6 (focus)
- **Loops:** quest-loop, world-loop
- **Teal Placement:** teal-market · Data Bazaar (bias: hub)
- **Vibe Implication:** Module impact that nudges you toward smaller commits and cleaner diffs in vibe coding without breaking the teal-grid rhythm. (Loop: quest-loop)
- **Cost:** 884 creds

### Shard Lens (item-092)
- **Category:** rig
- **Rarity/Tier:** legendary / 4
- **Effect:** flow +3 (stability)
- **Loops:** quest-loop, terminal-loop
- **Teal Placement:** teal-cascade · Gridfall Atrium (bias: market)
- **Vibe Implication:** Module impact that nudges you toward smaller commits and cleaner diffs in vibe coding so collaborators trust the pace you set. (Loop: quest-loop)
- **Cost:** 170 creds

### Flux Antenna (item-093)
- **Category:** rig
- **Rarity/Tier:** legendary / 4
- **Effect:** reputation +3 (speed)
- **Loops:** ether-loop, vendor-loop
- **Teal Placement:** teal-ward · Signal Chapel (bias: hub)
- **Vibe Implication:** Module impact that nudges you toward smaller commits and cleaner diffs in vibe coding while keeping the room engaged. (Loop: ether-loop)
- **Cost:** 814 creds

### Harbor Module (item-094)
- **Category:** implant
- **Rarity/Tier:** rare / 1
- **Effect:** control +1 (stealth)
- **Loops:** ether-loop, world-loop
- **Teal Placement:** teal-cascade · Signal Chapel (bias: market)
- **Vibe Implication:** Module impact that reinforces test-first loops while you vibe code in public while keeping the room engaged. (Loop: ether-loop)
- **Cost:** 416 creds

### Pulse Mirror (item-095)
- **Category:** module
- **Rarity/Tier:** legendary / 4
- **Effect:** control +5 (speed)
- **Loops:** quest-loop, ether-loop
- **Teal Placement:** teal-ward · Teal Market (bias: hub)
- **Vibe Implication:** Module impact that adds a soft landing after a failed build so you can reset so collaborators trust the pace you set. (Loop: quest-loop)
- **Cost:** 139 creds

### Rift Injector (item-096)
- **Category:** cyberware
- **Rarity/Tier:** legendary / 4
- **Effect:** module_slots +3 (stealth)
- **Loops:** vendor-loop, ether-loop
- **Teal Placement:** teal-lagoon · Gridfall Atrium (bias: market)
- **Vibe Implication:** Module impact that keeps the vibe meter high when you context-switch so collaborators trust the pace you set. (Loop: vendor-loop)
- **Cost:** 591 creds

### Vertex Injector (item-097)
- **Category:** rig
- **Rarity/Tier:** common / 2
- **Effect:** nerve +5 (stealth)
- **Loops:** world-loop, ether-loop
- **Teal Placement:** teal-market · Circuit Docks (bias: residential)
- **Vibe Implication:** Module impact that keeps the vibe meter high when you context-switch while keeping the room engaged. (Loop: world-loop)
- **Cost:** 461 creds

### Neon Injector (item-098)
- **Category:** implant
- **Rarity/Tier:** common / 2
- **Effect:** program_slots +6 (speed)
- **Loops:** terminal-loop, vendor-loop
- **Teal Placement:** teal-cascade · Circuit Docks (bias: residential)
- **Vibe Implication:** Module impact that reinforces test-first loops while you vibe code in public so collaborators trust the pace you set. (Loop: terminal-loop)
- **Cost:** 297 creds

### Glyph Spool (item-099)
- **Category:** console
- **Rarity/Tier:** common / 2
- **Effect:** program_slots +4 (resilience)
- **Loops:** vendor-loop, ether-loop
- **Teal Placement:** teal-spine · Lagoon Switchyard (bias: core)
- **Vibe Implication:** Module impact that translates chaos into a readable backlog before you ship and keeps the narrative calm for the stream. (Loop: vendor-loop)
- **Cost:** 762 creds

### Pulse Spool (item-100)
- **Category:** rig
- **Rarity/Tier:** common / 4
- **Effect:** nerve +3 (resilience)
- **Loops:** vendor-loop, terminal-loop
- **Teal Placement:** teal-spine · Signal Chapel (bias: hub)
- **Vibe Implication:** Module impact that stabilizes flow state during long vibe-coding sessions while keeping the room engaged. (Loop: vendor-loop)
- **Cost:** 592 creds

## Skills (100)

Skills are class‑aligned tactics that shape your loop tempo, trace pressure, and narrative flow.

### Decker Construct Pulse (skill-001)
- **Archetype:** decker
- **Tier:** 3
- **Cooldown:** 1 turns
- **Trace Impact:** 5
- **Effect:** reputation +6
- **Loops:** terminal-loop, combat-loop
- **Teal Placement:** teal-spine · Quiet Mesh Plaza
- **Vibe Implication:** Skill impact that keeps the vibe meter high when you context-switch and keeps the review queue respectful. (Loop: terminal-loop)

### Architect Protocol Bridge (skill-002)
- **Archetype:** architect
- **Tier:** 2
- **Cooldown:** 4 turns
- **Trace Impact:** 5
- **Effect:** control +2
- **Loops:** terminal-loop, world-loop
- **Teal Placement:** teal-lagoon · Data Bazaar
- **Vibe Implication:** Skill impact that translates chaos into a readable backlog before you ship so collaborators trust the pace you set. (Loop: terminal-loop)

### Decker Chain Lock (skill-003)
- **Archetype:** decker
- **Tier:** 2
- **Cooldown:** 4 turns
- **Trace Impact:** 5
- **Effect:** reputation +6
- **Loops:** vendor-loop, ether-loop
- **Teal Placement:** teal-lagoon · Signal Chapel
- **Vibe Implication:** Skill impact that keeps pair-programming cadence calm when trace pressure spikes while keeping the room engaged. (Loop: vendor-loop)

### Fixer Thread Fold (skill-004)
- **Archetype:** fixer
- **Tier:** 1
- **Cooldown:** 1 turns
- **Trace Impact:** 3
- **Effect:** perception +6
- **Loops:** vendor-loop, terminal-loop
- **Teal Placement:** teal-lagoon · Gridfall Atrium
- **Vibe Implication:** Skill impact that keeps the vibe meter high when you context-switch while keeping the room engaged. (Loop: vendor-loop)

### Decker Cadence Trace (skill-005)
- **Archetype:** decker
- **Tier:** 2
- **Cooldown:** 4 turns
- **Trace Impact:** 2
- **Effect:** reputation +7
- **Loops:** terminal-loop, vendor-loop
- **Teal Placement:** teal-spine · Teal Market
- **Vibe Implication:** Skill impact that nudges you toward smaller commits and cleaner diffs in vibe coding while keeping the room engaged. (Loop: terminal-loop)

### Architect Subroutine Lock (skill-006)
- **Archetype:** architect
- **Tier:** 1
- **Cooldown:** 3 turns
- **Trace Impact:** 1
- **Effect:** flow +4
- **Loops:** vendor-loop, ether-loop
- **Teal Placement:** teal-lagoon · Ferry Node 7
- **Vibe Implication:** Skill impact that keeps pair-programming cadence calm when trace pressure spikes without breaking the teal-grid rhythm. (Loop: vendor-loop)

### Decker Gesture Shift (skill-007)
- **Archetype:** decker
- **Tier:** 2
- **Cooldown:** 1 turns
- **Trace Impact:** 5
- **Effect:** reputation +7
- **Loops:** combat-loop, terminal-loop
- **Teal Placement:** teal-lagoon · Gridfall Atrium
- **Vibe Implication:** Skill impact that stabilizes flow state during long vibe-coding sessions and keeps the narrative calm for the stream. (Loop: combat-loop)

### Fixer Cadence Index (skill-008)
- **Archetype:** fixer
- **Tier:** 2
- **Cooldown:** 2 turns
- **Trace Impact:** 4
- **Effect:** perception +5
- **Loops:** quest-loop, vendor-loop
- **Teal Placement:** teal-market · Circuit Docks
- **Vibe Implication:** Skill impact that adds a soft landing after a failed build so you can reset and keeps the narrative calm for the stream. (Loop: quest-loop)

### Fixer Construct Index (skill-009)
- **Archetype:** fixer
- **Tier:** 4
- **Cooldown:** 2 turns
- **Trace Impact:** 3
- **Effect:** nerve +3
- **Loops:** quest-loop, world-loop
- **Teal Placement:** teal-spine · Ferry Node 7
- **Vibe Implication:** Skill impact that adds a soft landing after a failed build so you can reset and keeps the narrative calm for the stream. (Loop: quest-loop)

### Fixer Construct Vector (skill-010)
- **Archetype:** fixer
- **Tier:** 4
- **Cooldown:** 2 turns
- **Trace Impact:** 3
- **Effect:** perception +7
- **Loops:** quest-loop, vendor-loop
- **Teal Placement:** teal-spine · Data Bazaar
- **Vibe Implication:** Skill impact that translates chaos into a readable backlog before you ship while keeping the room engaged. (Loop: quest-loop)

### Fixer Chain Drift (skill-011)
- **Archetype:** fixer
- **Tier:** 1
- **Cooldown:** 4 turns
- **Trace Impact:** 5
- **Effect:** control +5
- **Loops:** quest-loop, terminal-loop
- **Teal Placement:** teal-ward · Lagoon Switchyard
- **Vibe Implication:** Skill impact that nudges you toward smaller commits and cleaner diffs in vibe coding without breaking the teal-grid rhythm. (Loop: quest-loop)

### Decker Protocol Fold (skill-012)
- **Archetype:** decker
- **Tier:** 4
- **Cooldown:** 2 turns
- **Trace Impact:** 4
- **Effect:** perception +4
- **Loops:** world-loop, terminal-loop
- **Teal Placement:** teal-lagoon · Data Bazaar
- **Vibe Implication:** Skill impact that reinforces test-first loops while you vibe code in public so collaborators trust the pace you set. (Loop: world-loop)

### Decker Subroutine Lock (skill-013)
- **Archetype:** decker
- **Tier:** 1
- **Cooldown:** 2 turns
- **Trace Impact:** 4
- **Effect:** nerve +6
- **Loops:** terminal-loop, ether-loop
- **Teal Placement:** teal-grid · Signal Chapel
- **Vibe Implication:** Skill impact that stabilizes flow state during long vibe-coding sessions so collaborators trust the pace you set. (Loop: terminal-loop)

### Architect Gesture Lock (skill-014)
- **Archetype:** architect
- **Tier:** 4
- **Cooldown:** 2 turns
- **Trace Impact:** 3
- **Effect:** perception +2
- **Loops:** combat-loop, terminal-loop
- **Teal Placement:** teal-market · Gridfall Atrium
- **Vibe Implication:** Skill impact that reinforces test-first loops while you vibe code in public and keeps the review queue respectful. (Loop: combat-loop)

### Decker Construct Drift (skill-015)
- **Archetype:** decker
- **Tier:** 4
- **Cooldown:** 1 turns
- **Trace Impact:** 5
- **Effect:** reputation +3
- **Loops:** world-loop, vendor-loop
- **Teal Placement:** teal-ward · Latchpoint Yard
- **Vibe Implication:** Skill impact that keeps pair-programming cadence calm when trace pressure spikes while keeping the room engaged. (Loop: world-loop)

### Decker Mantra Trace (skill-016)
- **Archetype:** decker
- **Tier:** 4
- **Cooldown:** 3 turns
- **Trace Impact:** 1
- **Effect:** reputation +6
- **Loops:** quest-loop, combat-loop
- **Teal Placement:** teal-ward · Latchpoint Yard
- **Vibe Implication:** Skill impact that stabilizes flow state during long vibe-coding sessions and keeps the review queue respectful. (Loop: quest-loop)

### Fixer Thread Trace (skill-017)
- **Archetype:** fixer
- **Tier:** 1
- **Cooldown:** 3 turns
- **Trace Impact:** 2
- **Effect:** perception +6
- **Loops:** terminal-loop, combat-loop
- **Teal Placement:** teal-grid · Lagoon Switchyard
- **Vibe Implication:** Skill impact that adds a soft landing after a failed build so you can reset without breaking the teal-grid rhythm. (Loop: terminal-loop)

### Architect Chain Trace (skill-018)
- **Archetype:** architect
- **Tier:** 2
- **Cooldown:** 4 turns
- **Trace Impact:** 2
- **Effect:** control +2
- **Loops:** vendor-loop, ether-loop
- **Teal Placement:** teal-lagoon · Circuit Docks
- **Vibe Implication:** Skill impact that translates chaos into a readable backlog before you ship so collaborators trust the pace you set. (Loop: vendor-loop)

### Decker Protocol Shift (skill-019)
- **Archetype:** decker
- **Tier:** 3
- **Cooldown:** 4 turns
- **Trace Impact:** 5
- **Effect:** nerve +4
- **Loops:** terminal-loop, world-loop
- **Teal Placement:** teal-cascade · Signal Chapel
- **Vibe Implication:** Skill impact that stabilizes flow state during long vibe-coding sessions and keeps the narrative calm for the stream. (Loop: terminal-loop)

### Architect Subroutine Pulse (skill-020)
- **Archetype:** architect
- **Tier:** 3
- **Cooldown:** 3 turns
- **Trace Impact:** 4
- **Effect:** nerve +7
- **Loops:** terminal-loop, combat-loop
- **Teal Placement:** teal-lagoon · Trace Alley
- **Vibe Implication:** Skill impact that translates chaos into a readable backlog before you ship and keeps the review queue respectful. (Loop: terminal-loop)

### Fixer Construct Bridge (skill-021)
- **Archetype:** fixer
- **Tier:** 3
- **Cooldown:** 1 turns
- **Trace Impact:** 4
- **Effect:** reputation +3
- **Loops:** combat-loop, ether-loop
- **Teal Placement:** teal-grid · Data Bazaar
- **Vibe Implication:** Skill impact that tunes your attention for deliberate refactor passes while keeping the room engaged. (Loop: combat-loop)

### Fixer Subroutine Vector (skill-022)
- **Archetype:** fixer
- **Tier:** 4
- **Cooldown:** 2 turns
- **Trace Impact:** 4
- **Effect:** flow +5
- **Loops:** world-loop, ether-loop
- **Teal Placement:** teal-lagoon · Gridfall Atrium
- **Vibe Implication:** Skill impact that stabilizes flow state during long vibe-coding sessions and keeps the narrative calm for the stream. (Loop: world-loop)

### Architect Thread Vector (skill-023)
- **Archetype:** architect
- **Tier:** 1
- **Cooldown:** 3 turns
- **Trace Impact:** 5
- **Effect:** control +2
- **Loops:** combat-loop, ether-loop
- **Teal Placement:** teal-market · Ferry Node 7
- **Vibe Implication:** Skill impact that keeps pair-programming cadence calm when trace pressure spikes with fewer late-night regressions. (Loop: combat-loop)

### Decker Protocol Lock (skill-024)
- **Archetype:** decker
- **Tier:** 2
- **Cooldown:** 3 turns
- **Trace Impact:** 4
- **Effect:** reputation +2
- **Loops:** vendor-loop, terminal-loop
- **Teal Placement:** teal-ward · Lagoon Switchyard
- **Vibe Implication:** Skill impact that keeps pair-programming cadence calm when trace pressure spikes and keeps the narrative calm for the stream. (Loop: vendor-loop)

### Decker Subroutine Bridge (skill-025)
- **Archetype:** decker
- **Tier:** 2
- **Cooldown:** 4 turns
- **Trace Impact:** 3
- **Effect:** flow +3
- **Loops:** world-loop, terminal-loop
- **Teal Placement:** teal-market · Trace Alley
- **Vibe Implication:** Skill impact that nudges you toward smaller commits and cleaner diffs in vibe coding so collaborators trust the pace you set. (Loop: world-loop)

### Fixer Construct Whisper (skill-026)
- **Archetype:** fixer
- **Tier:** 1
- **Cooldown:** 4 turns
- **Trace Impact:** 2
- **Effect:** reputation +4
- **Loops:** terminal-loop, vendor-loop
- **Teal Placement:** teal-grid · Trace Alley
- **Vibe Implication:** Skill impact that translates chaos into a readable backlog before you ship without breaking the teal-grid rhythm. (Loop: terminal-loop)

### Decker Routine Bridge (skill-027)
- **Archetype:** decker
- **Tier:** 4
- **Cooldown:** 3 turns
- **Trace Impact:** 1
- **Effect:** reputation +6
- **Loops:** combat-loop, terminal-loop
- **Teal Placement:** teal-cascade · Trace Alley
- **Vibe Implication:** Skill impact that tunes your attention for deliberate refactor passes while keeping the room engaged. (Loop: combat-loop)

### Decker Subroutine Whisper (skill-028)
- **Archetype:** decker
- **Tier:** 1
- **Cooldown:** 2 turns
- **Trace Impact:** 4
- **Effect:** perception +4
- **Loops:** quest-loop, vendor-loop
- **Teal Placement:** teal-spine · Trace Alley
- **Vibe Implication:** Skill impact that adds a soft landing after a failed build so you can reset and keeps the review queue respectful. (Loop: quest-loop)

### Decker Mantra Drift (skill-029)
- **Archetype:** decker
- **Tier:** 3
- **Cooldown:** 4 turns
- **Trace Impact:** 4
- **Effect:** reputation +2
- **Loops:** ether-loop, vendor-loop
- **Teal Placement:** teal-market · Data Bazaar
- **Vibe Implication:** Skill impact that keeps pair-programming cadence calm when trace pressure spikes while keeping the room engaged. (Loop: ether-loop)

### Architect Construct Bridge (skill-030)
- **Archetype:** architect
- **Tier:** 3
- **Cooldown:** 2 turns
- **Trace Impact:** 2
- **Effect:** nerve +6
- **Loops:** quest-loop, world-loop
- **Teal Placement:** teal-spine · Trace Alley
- **Vibe Implication:** Skill impact that stabilizes flow state during long vibe-coding sessions so collaborators trust the pace you set. (Loop: quest-loop)

### Decker Ritual Lock (skill-031)
- **Archetype:** decker
- **Tier:** 3
- **Cooldown:** 3 turns
- **Trace Impact:** 5
- **Effect:** flow +2
- **Loops:** vendor-loop, quest-loop
- **Teal Placement:** teal-market · Quiet Mesh Plaza
- **Vibe Implication:** Skill impact that tunes your attention for deliberate refactor passes without breaking the teal-grid rhythm. (Loop: vendor-loop)

### Architect Ritual Lock (skill-032)
- **Archetype:** architect
- **Tier:** 3
- **Cooldown:** 1 turns
- **Trace Impact:** 5
- **Effect:** control +6
- **Loops:** world-loop, vendor-loop
- **Teal Placement:** teal-market · Gridfall Atrium
- **Vibe Implication:** Skill impact that keeps pair-programming cadence calm when trace pressure spikes without breaking the teal-grid rhythm. (Loop: world-loop)

### Architect Mantra Trace (skill-033)
- **Archetype:** architect
- **Tier:** 1
- **Cooldown:** 1 turns
- **Trace Impact:** 5
- **Effect:** flow +7
- **Loops:** combat-loop, vendor-loop
- **Teal Placement:** teal-ward · Gridfall Atrium
- **Vibe Implication:** Skill impact that reinforces test-first loops while you vibe code in public with fewer late-night regressions. (Loop: combat-loop)

### Architect Protocol Bridge (skill-034)
- **Archetype:** architect
- **Tier:** 3
- **Cooldown:** 4 turns
- **Trace Impact:** 2
- **Effect:** nerve +4
- **Loops:** vendor-loop, terminal-loop
- **Teal Placement:** teal-market · Latchpoint Yard
- **Vibe Implication:** Skill impact that translates chaos into a readable backlog before you ship so collaborators trust the pace you set. (Loop: vendor-loop)

### Fixer Cadence Bridge (skill-035)
- **Archetype:** fixer
- **Tier:** 4
- **Cooldown:** 3 turns
- **Trace Impact:** 5
- **Effect:** control +4
- **Loops:** ether-loop, quest-loop
- **Teal Placement:** teal-lagoon · Teal Market
- **Vibe Implication:** Skill impact that adds a soft landing after a failed build so you can reset and keeps the narrative calm for the stream. (Loop: ether-loop)

### Architect Cadence Trace (skill-036)
- **Archetype:** architect
- **Tier:** 1
- **Cooldown:** 4 turns
- **Trace Impact:** 1
- **Effect:** flow +5
- **Loops:** terminal-loop, quest-loop
- **Teal Placement:** teal-grid · Latchpoint Yard
- **Vibe Implication:** Skill impact that reinforces test-first loops while you vibe code in public without breaking the teal-grid rhythm. (Loop: terminal-loop)

### Architect Ritual Fold (skill-037)
- **Archetype:** architect
- **Tier:** 4
- **Cooldown:** 3 turns
- **Trace Impact:** 5
- **Effect:** flow +3
- **Loops:** quest-loop, vendor-loop
- **Teal Placement:** teal-spine · Ferry Node 7
- **Vibe Implication:** Skill impact that keeps pair-programming cadence calm when trace pressure spikes and keeps the review queue respectful. (Loop: quest-loop)

### Fixer Construct Vector (skill-038)
- **Archetype:** fixer
- **Tier:** 1
- **Cooldown:** 4 turns
- **Trace Impact:** 2
- **Effect:** control +6
- **Loops:** combat-loop, ether-loop
- **Teal Placement:** teal-grid · Signal Chapel
- **Vibe Implication:** Skill impact that adds a soft landing after a failed build so you can reset so collaborators trust the pace you set. (Loop: combat-loop)

### Architect Construct Index (skill-039)
- **Archetype:** architect
- **Tier:** 4
- **Cooldown:** 1 turns
- **Trace Impact:** 1
- **Effect:** nerve +3
- **Loops:** terminal-loop, world-loop
- **Teal Placement:** teal-lagoon · Teal Market
- **Vibe Implication:** Skill impact that tunes your attention for deliberate refactor passes and keeps the narrative calm for the stream. (Loop: terminal-loop)

### Fixer Subroutine Pulse (skill-040)
- **Archetype:** fixer
- **Tier:** 1
- **Cooldown:** 2 turns
- **Trace Impact:** 3
- **Effect:** reputation +4
- **Loops:** world-loop, vendor-loop
- **Teal Placement:** teal-spine · Ferry Node 7
- **Vibe Implication:** Skill impact that nudges you toward smaller commits and cleaner diffs in vibe coding and keeps the review queue respectful. (Loop: world-loop)

### Architect Chain Vector (skill-041)
- **Archetype:** architect
- **Tier:** 1
- **Cooldown:** 4 turns
- **Trace Impact:** 3
- **Effect:** flow +6
- **Loops:** quest-loop, combat-loop
- **Teal Placement:** teal-cascade · Gridfall Atrium
- **Vibe Implication:** Skill impact that adds a soft landing after a failed build so you can reset without breaking the teal-grid rhythm. (Loop: quest-loop)

### Architect Chain Fold (skill-042)
- **Archetype:** architect
- **Tier:** 1
- **Cooldown:** 2 turns
- **Trace Impact:** 3
- **Effect:** nerve +6
- **Loops:** combat-loop, vendor-loop
- **Teal Placement:** teal-spine · Quiet Mesh Plaza
- **Vibe Implication:** Skill impact that translates chaos into a readable backlog before you ship without breaking the teal-grid rhythm. (Loop: combat-loop)

### Architect Cadence Trace (skill-043)
- **Archetype:** architect
- **Tier:** 3
- **Cooldown:** 3 turns
- **Trace Impact:** 5
- **Effect:** flow +6
- **Loops:** quest-loop, ether-loop
- **Teal Placement:** teal-spine · Signal Chapel
- **Vibe Implication:** Skill impact that translates chaos into a readable backlog before you ship and keeps the narrative calm for the stream. (Loop: quest-loop)

### Fixer Construct Pulse (skill-044)
- **Archetype:** fixer
- **Tier:** 3
- **Cooldown:** 4 turns
- **Trace Impact:** 5
- **Effect:** flow +7
- **Loops:** vendor-loop, combat-loop
- **Teal Placement:** teal-ward · Signal Chapel
- **Vibe Implication:** Skill impact that stabilizes flow state during long vibe-coding sessions with fewer late-night regressions. (Loop: vendor-loop)

### Decker Mantra Index (skill-045)
- **Archetype:** decker
- **Tier:** 1
- **Cooldown:** 2 turns
- **Trace Impact:** 5
- **Effect:** reputation +5
- **Loops:** world-loop, ether-loop
- **Teal Placement:** teal-cascade · Latchpoint Yard
- **Vibe Implication:** Skill impact that keeps pair-programming cadence calm when trace pressure spikes and keeps the narrative calm for the stream. (Loop: world-loop)

### Decker Mantra Drift (skill-046)
- **Archetype:** decker
- **Tier:** 1
- **Cooldown:** 4 turns
- **Trace Impact:** 2
- **Effect:** nerve +7
- **Loops:** ether-loop, terminal-loop
- **Teal Placement:** teal-spine · Gridfall Atrium
- **Vibe Implication:** Skill impact that reinforces test-first loops while you vibe code in public and keeps the review queue respectful. (Loop: ether-loop)

### Architect Construct Pulse (skill-047)
- **Archetype:** architect
- **Tier:** 2
- **Cooldown:** 3 turns
- **Trace Impact:** 4
- **Effect:** reputation +5
- **Loops:** world-loop, quest-loop
- **Teal Placement:** teal-ward · Quiet Mesh Plaza
- **Vibe Implication:** Skill impact that adds a soft landing after a failed build so you can reset without breaking the teal-grid rhythm. (Loop: world-loop)

### Fixer Subroutine Whisper (skill-048)
- **Archetype:** fixer
- **Tier:** 3
- **Cooldown:** 2 turns
- **Trace Impact:** 2
- **Effect:** flow +6
- **Loops:** world-loop, ether-loop
- **Teal Placement:** teal-lagoon · Signal Chapel
- **Vibe Implication:** Skill impact that tunes your attention for deliberate refactor passes without breaking the teal-grid rhythm. (Loop: world-loop)

### Fixer Gesture Bridge (skill-049)
- **Archetype:** fixer
- **Tier:** 4
- **Cooldown:** 3 turns
- **Trace Impact:** 3
- **Effect:** perception +6
- **Loops:** terminal-loop, world-loop
- **Teal Placement:** teal-lagoon · Trace Alley
- **Vibe Implication:** Skill impact that keeps the vibe meter high when you context-switch and keeps the review queue respectful. (Loop: terminal-loop)

### Fixer Ritual Pulse (skill-050)
- **Archetype:** fixer
- **Tier:** 1
- **Cooldown:** 3 turns
- **Trace Impact:** 4
- **Effect:** control +3
- **Loops:** terminal-loop, ether-loop
- **Teal Placement:** teal-market · Signal Chapel
- **Vibe Implication:** Skill impact that tunes your attention for deliberate refactor passes with fewer late-night regressions. (Loop: terminal-loop)

### Architect Cadence Drift (skill-051)
- **Archetype:** architect
- **Tier:** 2
- **Cooldown:** 2 turns
- **Trace Impact:** 2
- **Effect:** perception +2
- **Loops:** quest-loop, combat-loop
- **Teal Placement:** teal-market · Ferry Node 7
- **Vibe Implication:** Skill impact that keeps the vibe meter high when you context-switch while keeping the room engaged. (Loop: quest-loop)

### Decker Routine Lock (skill-052)
- **Archetype:** decker
- **Tier:** 2
- **Cooldown:** 4 turns
- **Trace Impact:** 2
- **Effect:** flow +4
- **Loops:** ether-loop, vendor-loop
- **Teal Placement:** teal-grid · Data Bazaar
- **Vibe Implication:** Skill impact that tunes your attention for deliberate refactor passes and keeps the narrative calm for the stream. (Loop: ether-loop)

### Architect Mantra Shift (skill-053)
- **Archetype:** architect
- **Tier:** 1
- **Cooldown:** 2 turns
- **Trace Impact:** 1
- **Effect:** nerve +5
- **Loops:** quest-loop, ether-loop
- **Teal Placement:** teal-lagoon · Latchpoint Yard
- **Vibe Implication:** Skill impact that keeps pair-programming cadence calm when trace pressure spikes and keeps the narrative calm for the stream. (Loop: quest-loop)

### Architect Protocol Vector (skill-054)
- **Archetype:** architect
- **Tier:** 1
- **Cooldown:** 4 turns
- **Trace Impact:** 5
- **Effect:** reputation +5
- **Loops:** terminal-loop, vendor-loop
- **Teal Placement:** teal-ward · Signal Chapel
- **Vibe Implication:** Skill impact that keeps pair-programming cadence calm when trace pressure spikes with fewer late-night regressions. (Loop: terminal-loop)

### Fixer Gesture Drift (skill-055)
- **Archetype:** fixer
- **Tier:** 2
- **Cooldown:** 3 turns
- **Trace Impact:** 2
- **Effect:** perception +7
- **Loops:** vendor-loop, ether-loop
- **Teal Placement:** teal-spine · Circuit Docks
- **Vibe Implication:** Skill impact that adds a soft landing after a failed build so you can reset while keeping the room engaged. (Loop: vendor-loop)

### Architect Cadence Index (skill-056)
- **Archetype:** architect
- **Tier:** 4
- **Cooldown:** 3 turns
- **Trace Impact:** 1
- **Effect:** nerve +7
- **Loops:** ether-loop, world-loop
- **Teal Placement:** teal-cascade · Ferry Node 7
- **Vibe Implication:** Skill impact that nudges you toward smaller commits and cleaner diffs in vibe coding without breaking the teal-grid rhythm. (Loop: ether-loop)

### Decker Subroutine Shift (skill-057)
- **Archetype:** decker
- **Tier:** 3
- **Cooldown:** 4 turns
- **Trace Impact:** 3
- **Effect:** flow +4
- **Loops:** ether-loop, quest-loop
- **Teal Placement:** teal-market · Lagoon Switchyard
- **Vibe Implication:** Skill impact that stabilizes flow state during long vibe-coding sessions while keeping the room engaged. (Loop: ether-loop)

### Architect Gesture Pulse (skill-058)
- **Archetype:** architect
- **Tier:** 1
- **Cooldown:** 2 turns
- **Trace Impact:** 4
- **Effect:** reputation +7
- **Loops:** ether-loop, terminal-loop
- **Teal Placement:** teal-grid · Signal Chapel
- **Vibe Implication:** Skill impact that tunes your attention for deliberate refactor passes and keeps the narrative calm for the stream. (Loop: ether-loop)

### Decker Subroutine Index (skill-059)
- **Archetype:** decker
- **Tier:** 2
- **Cooldown:** 2 turns
- **Trace Impact:** 4
- **Effect:** reputation +4
- **Loops:** quest-loop, ether-loop
- **Teal Placement:** teal-spine · Ferry Node 7
- **Vibe Implication:** Skill impact that keeps the vibe meter high when you context-switch and keeps the narrative calm for the stream. (Loop: quest-loop)

### Decker Chain Shift (skill-060)
- **Archetype:** decker
- **Tier:** 1
- **Cooldown:** 3 turns
- **Trace Impact:** 1
- **Effect:** reputation +2
- **Loops:** world-loop, ether-loop
- **Teal Placement:** teal-spine · Circuit Docks
- **Vibe Implication:** Skill impact that stabilizes flow state during long vibe-coding sessions with fewer late-night regressions. (Loop: world-loop)

### Decker Mantra Whisper (skill-061)
- **Archetype:** decker
- **Tier:** 2
- **Cooldown:** 4 turns
- **Trace Impact:** 1
- **Effect:** control +7
- **Loops:** terminal-loop, world-loop
- **Teal Placement:** teal-spine · Ferry Node 7
- **Vibe Implication:** Skill impact that translates chaos into a readable backlog before you ship so collaborators trust the pace you set. (Loop: terminal-loop)

### Decker Protocol Bridge (skill-062)
- **Archetype:** decker
- **Tier:** 4
- **Cooldown:** 1 turns
- **Trace Impact:** 5
- **Effect:** nerve +7
- **Loops:** ether-loop, world-loop
- **Teal Placement:** teal-grid · Teal Market
- **Vibe Implication:** Skill impact that tunes your attention for deliberate refactor passes and keeps the narrative calm for the stream. (Loop: ether-loop)

### Architect Ritual Pulse (skill-063)
- **Archetype:** architect
- **Tier:** 2
- **Cooldown:** 1 turns
- **Trace Impact:** 4
- **Effect:** flow +7
- **Loops:** world-loop, combat-loop
- **Teal Placement:** teal-grid · Data Bazaar
- **Vibe Implication:** Skill impact that nudges you toward smaller commits and cleaner diffs in vibe coding with fewer late-night regressions. (Loop: world-loop)

### Fixer Construct Pulse (skill-064)
- **Archetype:** fixer
- **Tier:** 4
- **Cooldown:** 4 turns
- **Trace Impact:** 3
- **Effect:** nerve +5
- **Loops:** quest-loop, vendor-loop
- **Teal Placement:** teal-grid · Quiet Mesh Plaza
- **Vibe Implication:** Skill impact that keeps the vibe meter high when you context-switch and keeps the review queue respectful. (Loop: quest-loop)

### Decker Cadence Trace (skill-065)
- **Archetype:** decker
- **Tier:** 2
- **Cooldown:** 2 turns
- **Trace Impact:** 2
- **Effect:** perception +2
- **Loops:** world-loop, ether-loop
- **Teal Placement:** teal-market · Quiet Mesh Plaza
- **Vibe Implication:** Skill impact that tunes your attention for deliberate refactor passes and keeps the review queue respectful. (Loop: world-loop)

### Fixer Thread Whisper (skill-066)
- **Archetype:** fixer
- **Tier:** 2
- **Cooldown:** 3 turns
- **Trace Impact:** 2
- **Effect:** flow +3
- **Loops:** quest-loop, ether-loop
- **Teal Placement:** teal-market · Teal Market
- **Vibe Implication:** Skill impact that nudges you toward smaller commits and cleaner diffs in vibe coding so collaborators trust the pace you set. (Loop: quest-loop)

### Decker Mantra Pulse (skill-067)
- **Archetype:** decker
- **Tier:** 2
- **Cooldown:** 1 turns
- **Trace Impact:** 4
- **Effect:** reputation +7
- **Loops:** combat-loop, vendor-loop
- **Teal Placement:** teal-market · Latchpoint Yard
- **Vibe Implication:** Skill impact that stabilizes flow state during long vibe-coding sessions without breaking the teal-grid rhythm. (Loop: combat-loop)

### Decker Thread Bridge (skill-068)
- **Archetype:** decker
- **Tier:** 2
- **Cooldown:** 3 turns
- **Trace Impact:** 2
- **Effect:** reputation +4
- **Loops:** combat-loop, quest-loop
- **Teal Placement:** teal-lagoon · Trace Alley
- **Vibe Implication:** Skill impact that adds a soft landing after a failed build so you can reset without breaking the teal-grid rhythm. (Loop: combat-loop)

### Fixer Chain Shift (skill-069)
- **Archetype:** fixer
- **Tier:** 3
- **Cooldown:** 2 turns
- **Trace Impact:** 4
- **Effect:** reputation +5
- **Loops:** terminal-loop, combat-loop
- **Teal Placement:** teal-market · Teal Market
- **Vibe Implication:** Skill impact that stabilizes flow state during long vibe-coding sessions while keeping the room engaged. (Loop: terminal-loop)

### Architect Chain Trace (skill-070)
- **Archetype:** architect
- **Tier:** 4
- **Cooldown:** 3 turns
- **Trace Impact:** 4
- **Effect:** control +6
- **Loops:** ether-loop, quest-loop
- **Teal Placement:** teal-cascade · Signal Chapel
- **Vibe Implication:** Skill impact that translates chaos into a readable backlog before you ship without breaking the teal-grid rhythm. (Loop: ether-loop)

### Decker Cadence Bridge (skill-071)
- **Archetype:** decker
- **Tier:** 4
- **Cooldown:** 2 turns
- **Trace Impact:** 4
- **Effect:** control +4
- **Loops:** ether-loop, world-loop
- **Teal Placement:** teal-market · Data Bazaar
- **Vibe Implication:** Skill impact that reinforces test-first loops while you vibe code in public while keeping the room engaged. (Loop: ether-loop)

### Decker Construct Trace (skill-072)
- **Archetype:** decker
- **Tier:** 2
- **Cooldown:** 4 turns
- **Trace Impact:** 5
- **Effect:** reputation +2
- **Loops:** combat-loop, terminal-loop
- **Teal Placement:** teal-spine · Quiet Mesh Plaza
- **Vibe Implication:** Skill impact that nudges you toward smaller commits and cleaner diffs in vibe coding without breaking the teal-grid rhythm. (Loop: combat-loop)

### Decker Gesture Bridge (skill-073)
- **Archetype:** decker
- **Tier:** 3
- **Cooldown:** 2 turns
- **Trace Impact:** 2
- **Effect:** perception +7
- **Loops:** terminal-loop, combat-loop
- **Teal Placement:** teal-market · Gridfall Atrium
- **Vibe Implication:** Skill impact that translates chaos into a readable backlog before you ship without breaking the teal-grid rhythm. (Loop: terminal-loop)

### Decker Gesture Fold (skill-074)
- **Archetype:** decker
- **Tier:** 3
- **Cooldown:** 4 turns
- **Trace Impact:** 5
- **Effect:** flow +4
- **Loops:** terminal-loop, ether-loop
- **Teal Placement:** teal-spine · Ferry Node 7
- **Vibe Implication:** Skill impact that tunes your attention for deliberate refactor passes while keeping the room engaged. (Loop: terminal-loop)

### Architect Construct Drift (skill-075)
- **Archetype:** architect
- **Tier:** 4
- **Cooldown:** 3 turns
- **Trace Impact:** 3
- **Effect:** nerve +2
- **Loops:** terminal-loop, quest-loop
- **Teal Placement:** teal-cascade · Latchpoint Yard
- **Vibe Implication:** Skill impact that reinforces test-first loops while you vibe code in public and keeps the narrative calm for the stream. (Loop: terminal-loop)

### Architect Ritual Whisper (skill-076)
- **Archetype:** architect
- **Tier:** 4
- **Cooldown:** 2 turns
- **Trace Impact:** 3
- **Effect:** control +5
- **Loops:** terminal-loop, quest-loop
- **Teal Placement:** teal-spine · Lagoon Switchyard
- **Vibe Implication:** Skill impact that reinforces test-first loops while you vibe code in public and keeps the review queue respectful. (Loop: terminal-loop)

### Architect Ritual Bridge (skill-077)
- **Archetype:** architect
- **Tier:** 4
- **Cooldown:** 3 turns
- **Trace Impact:** 2
- **Effect:** control +7
- **Loops:** ether-loop, quest-loop
- **Teal Placement:** teal-spine · Latchpoint Yard
- **Vibe Implication:** Skill impact that translates chaos into a readable backlog before you ship without breaking the teal-grid rhythm. (Loop: ether-loop)

### Decker Chain Pulse (skill-078)
- **Archetype:** decker
- **Tier:** 1
- **Cooldown:** 2 turns
- **Trace Impact:** 2
- **Effect:** perception +7
- **Loops:** combat-loop, ether-loop
- **Teal Placement:** teal-cascade · Quiet Mesh Plaza
- **Vibe Implication:** Skill impact that keeps pair-programming cadence calm when trace pressure spikes so collaborators trust the pace you set. (Loop: combat-loop)

### Decker Construct Trace (skill-079)
- **Archetype:** decker
- **Tier:** 4
- **Cooldown:** 1 turns
- **Trace Impact:** 1
- **Effect:** reputation +6
- **Loops:** vendor-loop, ether-loop
- **Teal Placement:** teal-grid · Quiet Mesh Plaza
- **Vibe Implication:** Skill impact that keeps the vibe meter high when you context-switch so collaborators trust the pace you set. (Loop: vendor-loop)

### Fixer Ritual Whisper (skill-080)
- **Archetype:** fixer
- **Tier:** 1
- **Cooldown:** 2 turns
- **Trace Impact:** 1
- **Effect:** perception +6
- **Loops:** world-loop, ether-loop
- **Teal Placement:** teal-cascade · Gridfall Atrium
- **Vibe Implication:** Skill impact that keeps pair-programming cadence calm when trace pressure spikes without breaking the teal-grid rhythm. (Loop: world-loop)

### Fixer Chain Vector (skill-081)
- **Archetype:** fixer
- **Tier:** 3
- **Cooldown:** 3 turns
- **Trace Impact:** 4
- **Effect:** nerve +6
- **Loops:** ether-loop, combat-loop
- **Teal Placement:** teal-cascade · Signal Chapel
- **Vibe Implication:** Skill impact that reinforces test-first loops while you vibe code in public and keeps the narrative calm for the stream. (Loop: ether-loop)

### Decker Routine Pulse (skill-082)
- **Archetype:** decker
- **Tier:** 4
- **Cooldown:** 4 turns
- **Trace Impact:** 1
- **Effect:** perception +7
- **Loops:** ether-loop, vendor-loop
- **Teal Placement:** teal-ward · Teal Market
- **Vibe Implication:** Skill impact that keeps pair-programming cadence calm when trace pressure spikes so collaborators trust the pace you set. (Loop: ether-loop)

### Decker Subroutine Index (skill-083)
- **Archetype:** decker
- **Tier:** 1
- **Cooldown:** 4 turns
- **Trace Impact:** 3
- **Effect:** perception +2
- **Loops:** quest-loop, vendor-loop
- **Teal Placement:** teal-spine · Latchpoint Yard
- **Vibe Implication:** Skill impact that tunes your attention for deliberate refactor passes with fewer late-night regressions. (Loop: quest-loop)

### Decker Cadence Trace (skill-084)
- **Archetype:** decker
- **Tier:** 2
- **Cooldown:** 4 turns
- **Trace Impact:** 1
- **Effect:** flow +3
- **Loops:** world-loop, quest-loop
- **Teal Placement:** teal-ward · Quiet Mesh Plaza
- **Vibe Implication:** Skill impact that reinforces test-first loops while you vibe code in public with fewer late-night regressions. (Loop: world-loop)

### Architect Subroutine Fold (skill-085)
- **Archetype:** architect
- **Tier:** 2
- **Cooldown:** 3 turns
- **Trace Impact:** 1
- **Effect:** perception +5
- **Loops:** vendor-loop, combat-loop
- **Teal Placement:** teal-lagoon · Gridfall Atrium
- **Vibe Implication:** Skill impact that reinforces test-first loops while you vibe code in public so collaborators trust the pace you set. (Loop: vendor-loop)

### Fixer Mantra Index (skill-086)
- **Archetype:** fixer
- **Tier:** 3
- **Cooldown:** 4 turns
- **Trace Impact:** 4
- **Effect:** control +4
- **Loops:** combat-loop, terminal-loop
- **Teal Placement:** teal-cascade · Gridfall Atrium
- **Vibe Implication:** Skill impact that keeps the vibe meter high when you context-switch and keeps the review queue respectful. (Loop: combat-loop)

### Architect Thread Drift (skill-087)
- **Archetype:** architect
- **Tier:** 3
- **Cooldown:** 1 turns
- **Trace Impact:** 3
- **Effect:** control +5
- **Loops:** quest-loop, combat-loop
- **Teal Placement:** teal-ward · Lagoon Switchyard
- **Vibe Implication:** Skill impact that keeps pair-programming cadence calm when trace pressure spikes and keeps the narrative calm for the stream. (Loop: quest-loop)

### Decker Subroutine Drift (skill-088)
- **Archetype:** decker
- **Tier:** 1
- **Cooldown:** 3 turns
- **Trace Impact:** 3
- **Effect:** perception +3
- **Loops:** terminal-loop, ether-loop
- **Teal Placement:** teal-ward · Ferry Node 7
- **Vibe Implication:** Skill impact that nudges you toward smaller commits and cleaner diffs in vibe coding without breaking the teal-grid rhythm. (Loop: terminal-loop)

### Architect Chain Whisper (skill-089)
- **Archetype:** architect
- **Tier:** 4
- **Cooldown:** 1 turns
- **Trace Impact:** 3
- **Effect:** reputation +2
- **Loops:** combat-loop, vendor-loop
- **Teal Placement:** teal-grid · Signal Chapel
- **Vibe Implication:** Skill impact that adds a soft landing after a failed build so you can reset and keeps the review queue respectful. (Loop: combat-loop)

### Decker Thread Fold (skill-090)
- **Archetype:** decker
- **Tier:** 2
- **Cooldown:** 2 turns
- **Trace Impact:** 4
- **Effect:** control +3
- **Loops:** world-loop, vendor-loop
- **Teal Placement:** teal-lagoon · Ferry Node 7
- **Vibe Implication:** Skill impact that tunes your attention for deliberate refactor passes while keeping the room engaged. (Loop: world-loop)

### Decker Cadence Drift (skill-091)
- **Archetype:** decker
- **Tier:** 4
- **Cooldown:** 3 turns
- **Trace Impact:** 4
- **Effect:** perception +4
- **Loops:** terminal-loop, ether-loop
- **Teal Placement:** teal-market · Ferry Node 7
- **Vibe Implication:** Skill impact that tunes your attention for deliberate refactor passes without breaking the teal-grid rhythm. (Loop: terminal-loop)

### Decker Mantra Index (skill-092)
- **Archetype:** decker
- **Tier:** 4
- **Cooldown:** 3 turns
- **Trace Impact:** 1
- **Effect:** nerve +4
- **Loops:** combat-loop, quest-loop
- **Teal Placement:** teal-ward · Lagoon Switchyard
- **Vibe Implication:** Skill impact that keeps the vibe meter high when you context-switch while keeping the room engaged. (Loop: combat-loop)

### Decker Thread Index (skill-093)
- **Archetype:** decker
- **Tier:** 3
- **Cooldown:** 2 turns
- **Trace Impact:** 4
- **Effect:** flow +3
- **Loops:** terminal-loop, world-loop
- **Teal Placement:** teal-lagoon · Ferry Node 7
- **Vibe Implication:** Skill impact that keeps the vibe meter high when you context-switch while keeping the room engaged. (Loop: terminal-loop)

### Fixer Mantra Shift (skill-094)
- **Archetype:** fixer
- **Tier:** 4
- **Cooldown:** 3 turns
- **Trace Impact:** 1
- **Effect:** reputation +3
- **Loops:** terminal-loop, ether-loop
- **Teal Placement:** teal-spine · Latchpoint Yard
- **Vibe Implication:** Skill impact that keeps pair-programming cadence calm when trace pressure spikes and keeps the narrative calm for the stream. (Loop: terminal-loop)

### Fixer Construct Shift (skill-095)
- **Archetype:** fixer
- **Tier:** 3
- **Cooldown:** 4 turns
- **Trace Impact:** 4
- **Effect:** control +7
- **Loops:** vendor-loop, combat-loop
- **Teal Placement:** teal-lagoon · Trace Alley
- **Vibe Implication:** Skill impact that tunes your attention for deliberate refactor passes without breaking the teal-grid rhythm. (Loop: vendor-loop)

### Decker Thread Fold (skill-096)
- **Archetype:** decker
- **Tier:** 4
- **Cooldown:** 4 turns
- **Trace Impact:** 5
- **Effect:** reputation +7
- **Loops:** world-loop, ether-loop
- **Teal Placement:** teal-grid · Lagoon Switchyard
- **Vibe Implication:** Skill impact that keeps the vibe meter high when you context-switch with fewer late-night regressions. (Loop: world-loop)

### Architect Chain Index (skill-097)
- **Archetype:** architect
- **Tier:** 1
- **Cooldown:** 3 turns
- **Trace Impact:** 2
- **Effect:** reputation +2
- **Loops:** combat-loop, quest-loop
- **Teal Placement:** teal-ward · Data Bazaar
- **Vibe Implication:** Skill impact that keeps the vibe meter high when you context-switch while keeping the room engaged. (Loop: combat-loop)

### Fixer Protocol Drift (skill-098)
- **Archetype:** fixer
- **Tier:** 2
- **Cooldown:** 2 turns
- **Trace Impact:** 4
- **Effect:** flow +5
- **Loops:** world-loop, vendor-loop
- **Teal Placement:** teal-spine · Quiet Mesh Plaza
- **Vibe Implication:** Skill impact that translates chaos into a readable backlog before you ship and keeps the narrative calm for the stream. (Loop: world-loop)

### Decker Cadence Trace (skill-099)
- **Archetype:** decker
- **Tier:** 4
- **Cooldown:** 4 turns
- **Trace Impact:** 1
- **Effect:** perception +7
- **Loops:** combat-loop, terminal-loop
- **Teal Placement:** teal-lagoon · Lagoon Switchyard
- **Vibe Implication:** Skill impact that keeps pair-programming cadence calm when trace pressure spikes while keeping the room engaged. (Loop: combat-loop)

### Architect Construct Shift (skill-100)
- **Archetype:** architect
- **Tier:** 4
- **Cooldown:** 1 turns
- **Trace Impact:** 4
- **Effect:** nerve +4
- **Loops:** terminal-loop, ether-loop
- **Teal Placement:** teal-grid · Data Bazaar
- **Vibe Implication:** Skill impact that nudges you toward smaller commits and cleaner diffs in vibe coding while keeping the room engaged. (Loop: terminal-loop)
