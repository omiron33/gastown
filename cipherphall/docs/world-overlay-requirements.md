# World Overlay Requirements (Quests + Markers)

## Sources
- docs/input-navigation-overlays.md
- docs/repo-city-mapping-rules.md
- docs/repo-activity-visual-signals.md

## Overlay Types
- District labels on hover (name + activity tier).
- Quest markers for active objectives (per district).
- Activity indicators above repo districts (high/medium/low tiers).
- HUD trace/quest status remains visible outside the map.

## Visual Rules
- Overlay density scales with zoom (hide minor props when zoomed out).
- Activity indicators reflect repo health signals (bright/steady/flicker).
- Quest outcomes can temporarily boost signal intensity without relocating entities.

## Interaction
- Click a marker to select district/entity.
- Hover shows district label; selection pins label until cleared.
- Overlays must never shift player position.

## Data Requirements
- World layout entities include marker entities with `state.label` and `state.marker_type`.
- Quest state maps objective location IDs -> district IDs.
- Activity tier derived from repo metrics feeds overlay styling.
