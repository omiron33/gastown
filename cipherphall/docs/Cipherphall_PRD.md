# PRD: Cipherphall (Expanded)

## Vision
Cipherphall is a desktop-first cyberpunk RPG where **playing the game is the act of building software**. Players inhabit a living city whose physical form is generated directly from their local filesystem. Repositories become buildings, activity becomes light and motion, and NPC agents live inside the city as citizens rather than tools.

The product is intentionally **game-dominant**:
- ~70% RPG systems, exploration, combat, narrative
- ~30% invisible agent orchestration

If a player feels like they are “prompting an AI,” the product has failed.

---

## Core Pillars
1. **Game First** – Fun, failure, exploration, and progression are primary.
2. **Filesystem = World State** – No fake progression.
3. **Async Reality** – Coding happens in the background; gameplay never waits.
4. **Failure is Content** – Risk and loss create new opportunities.
5. **Diegetic UI** – All tooling is represented as in-world equipment.

---

## Platform & Stack
- Desktop app: **Tauri**
- UI: **React**
- 3D world: **Three.js via React Three Fiber**
- OS integration: **Rust sidecars**
- Agent backend: **OpenAI Codex CLI + Agent SDK**
- Local-first, privacy-preserving, offline-capable where possible

---

## World Model
- User selects a parent directory.
- All git repos beneath it form a single city.
- Repo = building or district.
- Monorepos = megastructures with internal zones.
- Subfolders = floors / rooms.
- Repo creation triggers city construction events.
- Repo deletion causes abandonment or quarantine.
- Commit frequency controls population density and NPC behavior.

The city visually and mechanically reflects the real health of the codebase.

---

## Time Domains
### Real-Time (Async)
- Agent execution
- Git operations
- Builds/tests
- Long-running commands

### Game-Time (Immediate)
- Combat
- Dialogue
- Exploration
- Inventory
- Progression

Domains communicate through **events and modifiers only**.

---

## Gameplay Overview
Players roam the city, meet NPCs, accept rumors, fight enemies, customize their deck, upgrade ships, and shape factions. Meanwhile, agents quietly operate on real codebases, producing commits, branches, and artifacts.

The player is a **fixer / runner / architect**, not an operator.

---

## Success Criteria
- City growth mirrors real work.
- Players can play for hours without writing prompts.
- Failure is fun and productive.
- Gamers enjoy the experience even without caring about code output.
