# World Visualization Validation Notes

## Rescan Merge
- Rescans merge entity state by id via `mergeWorldLayouts`.
- Quest/progression slices are untouched by rescan updates.

## Performance Snapshot
- R3F scene uses lightweight box geometries and HUD overlays.
- `Stats` component enabled in dev to observe FPS during large scans.
- No instancing yet; monitor draw calls if repo counts exceed 200.

## Visual Reference Alignment
- No reference shots found; placeholders follow UI palette and 3/4 view spec.
- Camera pitch and zoom clamps match input overlay requirements.

## Overlay Behavior
- Marker entities include quest and hub spawn marker types.
- World screen lists active quest state alongside district signals.

## Spawn Anchor
- Hub spawn marker always included in layout with fixed coordinates.
- Fallback behavior: origin spawn if hub marker missing (see requirements).
