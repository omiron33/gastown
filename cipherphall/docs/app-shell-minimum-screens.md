# App Shell Minimum Screens

## Goal
Define the minimum UI screens required for the MVP app shell to support onboarding, world traversal, terminal gameplay, and agent runs.

## Minimum Screens
1. **Hub / Latchpoint Yard**
   - Default spawn and narrative anchor (Rook Vance, Dr. Lira vendor, mission board).
   - Hosts Streetdeck purchase and onboarding dialogue beats (class selection occurs in Ops/Ether during Q003).
   - Displays HUD with quest, risk/trace, and resources.

2. **World Map View**
   - District/entity-driven layout seeded by repo scan.
   - Shows hub as fixed anchor and overlays quest/NPC markers.
   - Supports camera navigation per input overlay spec.

3. **Terminal Minigame**
   - Diegetic sysadmin shell with login, mail/log browsing, and key extraction flow.
   - Dedicated reward summary on success/failure to feed world modifiers.

4. **Agent Run View**
   - Starts/monitors agent runs without exposing raw prompts.
   - Displays progress events, completion/failure outcomes, and unlocks.

## Sources
- docs/onboarding-first-contact-hub.md
- docs/onboarding-flow-state-machine.md
- docs/world-visualization-implementation.md
- docs/terminal-minigame-ux.md
- docs/agent-pipeline-design.md
