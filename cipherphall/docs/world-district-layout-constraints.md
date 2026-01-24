# District Layout Constraints & Bounds

## Grid
- Layout is a square grid with deterministic spacing.
- District positions derived from sorted repo list index.

## Bounds
- Clamp camera pan to a padded bounding box around district extents.
- Hub district sits at grid origin and is always present.

## Spacing
- Minimum district spacing: 12 units.
- Building clusters use local offsets within district bounds.

## Naming
- District IDs: `district-<repoId>` or `hub-latchpoint` for the hub.
