# World Spawn Logic Requirements (Latchpoint Hub)

## Sources
- docs/app-shell-navigation-routing.md
- docs/onboarding-first-contact-hub.md
- docs/world-visualization-implementation.md

## Requirements
- Latchpoint Yard is the fixed hub spawn regardless of repo count.
- Spawn anchor must exist even when no repos are discovered.
- Rescans must not change the hub spawn location.
- Hub spawn should allow camera focus on the Relay Spire landmark.

## Data Rules
- Layout must include a persistent hub district (`district_id: "hub-latchpoint"`).
- Layout must include a marker entity with `state.marker_type: "hub_spawn"`.
- Progression can store last hub location but default is Latchpoint Yard.

## Failure Handling
- If the hub marker is missing, fallback to the origin (0, 0, 0) and log a warning.
