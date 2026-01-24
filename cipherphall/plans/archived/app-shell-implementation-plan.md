> Archived on 2026-01-12. Superseded by the merged portfolio in plans/master-plan-planner.md.

# App Shell & UI Implementation Plan

## Outcomes
- Tauri app boots with React UI and a minimal game shell.
- Core navigation + HUD render without errors and handle empty data.
- Rust commands are callable from UI and return typed responses.
- Event-driven UI updates work without exposing raw prompts.

## Scope
### In scope
- Tauri app config, Rust entrypoint, and command registry.
- React app shell with routing, HUD, and screen containers.
- Event wiring between Rust and UI (agent + quest + world).
- Basic error/empty/loading states for all screens.
- Terminal and agent run views using mock data.
### Out of scope
- Full art pass or final UI polish.
- Advanced settings or modding systems.

## Assumptions & Constraints
- Rust sidecar modules live under src-tauri/src.
- UI uses TypeScript and a single state store.
- No prompt text shown by default.
- Core loops are driven by commands and events rather than direct file access.

## Dependencies
- docs/codex-cli-invocation.md
- docs/agent-event-types.md
- docs/onboarding-flow-state-machine.md
- docs/input-navigation-overlays.md
- docs/terminal-minigame-ux.md

## Execution Phases
### Phase 1 – Discovery 🟡
- [x] Audit existing scaffolding and repo structure.
- [x] Confirm UI shell requirements from onboarding + world docs.
- [x] Map required Rust commands and event flows.
- [x] Identify minimum screens (hub, world, terminal, agent run).
- [x] Review HUD elements required for quest/risk/trace display.
- [x] Confirm navigation scheme and routing needs.
- [x] Inventory all diegetic UI elements (rumor cards, reward screens).
- [x] Confirm where Streetdeck purchase and class select live in UI.
### Phase 2 – Design/Architecture 🟡
- [x] Define UI routing and layout structure (shell + screens).
- [x] Define Tauri command API surface and response types.
- [x] Define event subscription and state handling model.
- [x] Define data adapters for quest/progression/world models.
- [x] Define error/empty/loading UX conventions.
- [x] Define HUD component contract (quest, trace, creds, XP).
- [x] Define terminal UI layout and command history surface.
- [x] Define agent run UI states and progress mapping.
### Phase 3 – Implementation 🟡
- [x] Generate Tauri app scaffold and wire Rust entrypoint.
- [x] Generate React UI app shell with routing and HUD.
- [x] Implement base screens with placeholders (world, terminal, agent).
- [x] Wire Tauri commands and event listeners in UI.
- [x] Implement state store for progression + quest + world.
- [x] Add error boundaries and dev diagnostics panel.
- [x] Implement terminal UI shell with mock data.
- [x] Implement reward/toast surfaces for quest completion.
### Phase 4 – Validation 🟡
- [x] Run dev app and verify UI loads.
- [x] Verify Tauri commands return stub payloads.
- [x] Verify event stream updates UI without raw prompts.
- [x] Smoke test navigation between all screens.
- [x] Verify HUD updates for quest and trace mock states.

## Risks & Mitigations
- **Risk:** Tauri build fails due to missing toolchain. **Mitigation:** Document prerequisites and add a quick-start script.
- **Risk:** UI shell becomes too coupled to stub data. **Mitigation:** Use typed adapters and mock providers for data.

## Open Questions
- Preferred UI styling stack (Tailwind vs CSS modules).
- Default screen on app boot (hub vs world view).
- How to stage terminal UI access gating in onboarding.

## Task Backlog
- Add in-app debug console gated by deck upgrade.
- Add UI theming system with palette tokens.

## Parallel / Unblock Options
- Design UI theme tokens while scaffolding builds.
- Prototype HUD layout in isolation.

## Status Updates
- 2026-01-11: Implemented placeholder hub/world/terminal/agent screens with routing containers and basic layout copy.
- 2026-01-11: Built React UI app shell with Vite + React Router, HUD shell, and placeholder screens for hub/world/terminal/agent run.
- 2026-01-11: Confirmed onboarding UI beats: cold open title card, dialogue panel, rumor cards, risk selection modal, objective/encounter overlays, reward screen with world modifier callout, Streetdeck shop UI, unlock toast, class selection screen, and diegetic quest log. Hub (Latchpoint Yard) is fixed spawn with Rook Vance, Dr. Lira vendor, and mission board anchoring onboarding flow.
- 2026-01-11: World UI needs a fixed hub spawn, district/entity-driven map view, deterministic repo-based districts (activity tiers), and temporary quest/NPC markers on top of base layout; rescan must not reset player position; camera controls follow input overlay spec.
- 2026-01-11: Mapped minimum Rust command surface and event flows for app boot, world scan, quests, and agent runs in docs/app-shell-rust-command-event-map.md.
- 2026-01-11: Audited current scaffolding; UI is type stubs only, and Tauri config/entrypoint missing. See docs/app-shell-scaffolding-audit.md.
- 2026-01-11: Minimum screens confirmed: Hub/Latchpoint Yard (social + vendors + mission board), World map view (districts + markers), Terminal minigame, and Agent run view (progress + outcomes).
- 2026-01-11: Documented required HUD elements for quest, risk, and trace in docs/app-shell-hud-elements.md.
- 2026-01-11: Defined MVP navigation and routing map in docs/app-shell-navigation-routing.md.
- 2026-01-11: Inventoried diegetic UI surfaces across onboarding, world, terminal, and reward flows in docs/app-shell-diegetic-ui-inventory.md.
- 2026-01-11: Streetdeck purchase and class selection live as hub/clinic flow beats: Streetdeck is a vendor-triggered purchase prompt (modal/screen) in Latchpoint Yard/Dr. Lira's clinic; class selection is a dedicated screen/modal triggered immediately after Streetdeck ownership, driven by onboarding state flags (no deep links).
- 2026-01-11: Defined shell layout structure and screen containers in docs/app-shell-layout-structure.md.
- 2026-01-11: Defined Tauri command API surface and response types in docs/app-shell-tauri-command-api.md.
- 2026-01-11: Defined event subscription and state handling model in docs/app-shell-event-subscription-model.md.
- 2026-01-11: Defined UI data adapters for quest/progression/world payloads in docs/app-shell-data-adapters.md.
- 2026-01-11: Defined error/empty/loading UX conventions in docs/app-shell-error-empty-loading-ux.md.
- 2026-01-11: Defined HUD component contract (quest, trace, creds, XP) in docs/app-shell-hud-component-contract.md.
- 2026-01-11: Defined terminal UI layout and command history surface in docs/app-shell-terminal-ui-layout.md.
- 2026-01-11: Defined agent run UI states and progress mapping in docs/app-shell-agent-run-ui-states.md.
- 2026-01-11: Added initial Tauri scaffold with tauri.conf.json, build.rs, Rust entrypoint, and db_health_check command envelope.
- 2026-01-11: Implemented app state store with world/quest/progression slices, adapters, and HUD selector wiring.
- 2026-01-11: Added AppErrorBoundary and dev diagnostics panel to surface runtime state.
- 2026-01-11: Implemented terminal UI shell layout with mock session, console, context, and history data.
- 2026-01-11: Implemented reward overlay and unlock toast surfaces for quest completion.
- 2026-01-11: Installed UI dependencies and confirmed Vite dev server starts and serves the app on http://127.0.0.1:5173/.
- 2026-01-11: Added Rust command unit test to verify db_health_check stub payload shape.
- 2026-01-11: Hardened event payload scrubbing to drop prompt/message fields before state updates.
- 2026-01-11: Logged navigation smoke test evidence and production build output for all core routes.
- 2026-01-11: Added HUD mock toggle and verification notes for quest/trace display.
