> **ARCHIVED:** 2026-01-20 — All phases complete. See master-plan-planner.md for current status.

# Diegetic World Systems Integration Plan

## Outcomes
- All gameplay + “vibe coding app” functionality is accessible via in-world interactions.
- Terminals are the primary interaction surface (full-screen when activated).
- NPCs and POIs gate progression (Streetdeck, class unlocks, agent run access).
- The game no longer feels like a web app: no hub cards, no admin panels, no non-diegetic UI.

## Scope
### In scope
- Terminal “apps” that expose:
  - Mission board (quests, accept/advance/claim rewards).
  - Clinic (Streetdeck purchase/upgrades, class selection).
  - Loadout dock (decks, inventory, skills, equip/unequip).
  - Vendor stall (buy/sell gear, spend creds).
  - Agent ops console (start/cancel runs, show progress timeline).
  - City scan console (scan repo root, rebuild layout, snapshot).
  - AR settings terminal (configure HUD widgets/presets; tier gated).
- Replace route-level UI screens with world interactions that open terminal apps.
- Update docs to describe the game as a 3D diegetic experience.
### Out of scope
- Rich dialogue trees and cutscenes (keep terminal copy + NPC barks for now).
- Multiplayer or cloud sync.
- Final balancing of drop tables and economy.

## Assumptions & Constraints
- Interaction model is 3/4 view with click-to-select and in-world activation.
- Terminal mode is full-screen and captures keyboard input.
- No raw prompt leakage: agent outputs must be scrubbed and summarized.
- The same core systems already implemented (quests, gear, agent runs, persistence) are reused.
- Terminals use the current repo district as default context, with command-level overrides.
- Terminal UX is shell-first (typed commands; `help` is the guide).
- HUD visibility/affordances are deck-scoped (what you see depends on the deck you own/use).
- Terminal exit supports both `exit` command and `ESC`.
- Loot acquisition is physical-only via in-world crates.
- Open-source assets / procedural placeholders are required to avoid blocking content.
- HUD toggle supports both terminal command and hotkey (`H`) and is deck-scoped.
- HUD toggle persists globally for the player (saved in DB).
- HUD (when enabled) can show core + quest + agent + repo/district telemetry around the viewport edges.
- HUD (at higher tiers) can show a “danger/trace estimate” derived from repo metrics + active world modifiers.
- Loot pickup is click-to-pickup (auto-walk into range, then pickup triggers).
- HUD telemetry is deck-tier gated: MVP tiers start at 0–5 (expand later); higher tier decks unlock more telemetry and more HUD customization.
- HUD widget configuration lives behind the `ar_settings` terminal (tier 5+).

## Dependencies
- `plans/3d-world-player-interaction-plan.md` (player + interactables + terminal overlay).
- `docs/poi-map.md` (POI -> terminal app mapping).
- Existing systems:
  - Quests: `src/app/gameplay/quests.ts`
  - Rewards: `src/app/gameplay/rewards.ts`
  - Gear: `src/app/gameplay/gear.ts`, `src/app/gameplay/gearCatalog.ts`
  - Agent pipeline + events: `src-tauri/src/agent/*`, `src/app/tauri/*`
  - Persistence: `src-tauri/src/db/*`

## Execution Phases
### Phase 1 – Discovery ✅
- [x] Inventory all current gameplay features and where they are exposed in the UI today.
- [x] Map each feature to an in-world POI/terminal/NPC interaction.
- [x] Define the minimal set of terminal apps and their command surfaces.
- [x] Identify which non-diegetic components/routes must be removed or retired.
- [x] Define which terminal commands spawn physical loot crates vs grant immediately (should be consistent).

### Phase 2 – Design/Architecture ✅
- [x] Design terminal app framework (router by terminal type, command parser, output renderer).
- [x] Design command sets + data flows for each terminal app (mission/clinic/loadout/vendor/ops/scan/ar_settings), including HUD persistence.
- [x] Design onboarding/gating in-world (Streetdeck purchase -> class selection -> agent unlock).
- [x] Design world feedback loops (lights/markers/modifiers) and privacy rules (no prompt leakage).
- [x] Design loot crate lifecycle (spawn -> highlight -> pickup -> inventory merge -> persistence).

### Phase 3 – Implementation ✅
- [x] Implement terminal app framework and bind it to in-world terminals.
- [x] Implement mission board + clinic + loadout + vendor terminal apps (core loop coverage).
- [x] Implement agent ops + city scan terminal apps and wire events into the terminal timeline.
- [x] Remove/disable web-app-style screens; update README/docs to reflect diegetic-only gameplay.
- [x] Implement loot crate spawns from rewards and vendor purchases (physical-only).

### Phase 4 – Validation ✅
- [x] Full playthrough: Streetdeck -> deck selection -> quest -> reward -> equip -> agent run -> rescan.
- [x] Verify no prompt leakage in terminal output, logs, or UI state.
- [x] Verify persistence for quests/progression/gear/agent events and that reload returns to world safely.
- [x] Verify mock mode is opt-in only (`VITE_USE_MOCKS=true`) and Tauri mode behaves correctly.
- [x] Verify loot crates are required and cannot be bypassed unintentionally.

## Risks & Mitigations
- **Risk:** Terminal apps become a second UI framework. **Mitigation:** one terminal component, multiple “apps” behind a shared router/contract.
- **Risk:** Moving features into terminals loses discoverability. **Mitigation:** strong POI naming, floating interaction prompts, and onboarding quest that walks players to each terminal.

## Open Questions
- How much “shell” flavor vs structured commands (autocomplete, help pages) do we want for MVP?

## Task Backlog
- Add terminal autocomplete and command history per terminal.
- Add NPC barks tied to world modifiers and quest status.

## Parallel / Unblock Options
- Implement terminal app router while world interactables are being wired.
