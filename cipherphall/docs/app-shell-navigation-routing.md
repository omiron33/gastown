# App Shell Navigation & Routing

## Goal
Define the navigation scheme and route structure for the MVP app shell so UI flows are consistent across hub, world, terminal, and agent runs.

## Routing Scheme
- Use a single shell layout with nested routes (HUD + global overlays remain mounted).
- Primary routes map to the minimum screens.
- Onboarding beats and diegetic UI surfaces are overlays/state-driven, not separate routes.

### Route Map (MVP)
- `/` -> redirect to `/hub` (default boot target).
- `/hub` -> Latchpoint Yard hub (vendors, mission board, onboarding dialogue).
- `/world` -> world map view (districts, markers, camera controls).
- `/terminal` -> terminal minigame (login, inbox/logs, extraction, reward summary).
- `/agent-run` -> agent run view (progress, outcomes, unlocks).

## Navigation Rules
- Hub is the default spawn and return target after major flows.
- World and Hub share the same HUD surface; Terminal and Agent Run can use a reduced HUD variant.
- Quest/risk/trace overlays are global components layered on top of all routes.
- Modals for risk selection, reward screens, and Streetdeck purchase are triggered by state flags, not deep links. (Class selection is a Q003 Ops/Ether beat; respec can be a later overlay.)
- Navigation is event-driven (quest updates, onboarding state changes) and should not expose raw prompts.

## State-Driven Overlays (Non-routes)
- Rumor card, risk selection, encounter card, reward screen.
- Streetdeck shop prompt (and optional later respec).
- Quest log and unlock toasts.

## Notes
- Routing should allow quick swap between `/hub` and `/world` without reinitializing world state.
- Terminal and Agent Run exit routes return to `/hub` by default.
- Input overlays for camera controls apply only on `/world`.

## Sources
- docs/app-shell-minimum-screens.md
- docs/onboarding-flow-state-machine.md
- docs/input-navigation-overlays.md
- docs/terminal-minigame-ux.md
