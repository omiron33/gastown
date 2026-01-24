# App Shell Layout Structure

## Goal
Define the shell layout and screen container structure so routing, HUD, and overlays stay consistent across hub, world, terminal, and agent run views.

## Shell Layout Stack (Top to Bottom)
1. **AppShell**: Root wrapper that owns global state providers and theme tokens.
2. **HUD Layer**: Persistent HUD surface (quest/risk/trace/creds/xp).
3. **Screen Frame**: Route outlet container for hub/world/terminal/agent views.
4. **Overlay Layer**: State-driven modals and diegetic overlays (risk select, reward, Streetdeck, class select, quest log, unlock toasts).
5. **System Layer**: Error boundaries + dev diagnostics panel (hidden by default).

## Screen Containers
- **HubScreen**: Latchpoint Yard with vendors, mission board, onboarding dialogue.
- **WorldScreen**: District map + markers + camera controls.
- **TerminalScreen**: Diegetic sysadmin terminal minigame flow.
- **AgentRunScreen**: Agent run progress + outcomes summary.

## HUD Variants
- **Full HUD**: Hub + World screens.
- **Reduced HUD**: Terminal + Agent Run (status-only or compact display).
- **None**: Optional for cold-open title card or full-screen modals.

## Overlay Rules
- Overlays are driven by state flags, not routes.
- Streetdeck purchase is an overlay invoked from hub/clinic flow beats; class selection is an Ops/Ether beat during Q003 (optional respec later).
- Reward, rumor, and risk selection overlays may appear on top of any screen.

## Navigation Notes
- Shell remains mounted when swapping routes to avoid resetting world state.
- Terminal and Agent Run exit paths return to `/hub` by default.

## Sources
- docs/app-shell-navigation-routing.md
- docs/app-shell-minimum-screens.md
- docs/onboarding-flow-state-machine.md
