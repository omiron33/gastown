# World Overlay Rendering & Selection Model

## Overlay Layers
- Base: district labels (hover/selected).
- Quest: objective markers (active/primary).
- Activity: tier indicators (high/medium/low).

## Selection Rules
- Hover -> show label.
- Click -> set selected entity/district; persists until cleared.
- Quest marker selection surfaces quest context (title + risk).

## Data Mapping
- Quest markers map to `quest.locationId` or objective spawn rules.
- Marker entity `state.marker_type` drives overlay styling (quest, spawn, npc).
- Overlay color palette varies by activity tier and quest risk tier.
