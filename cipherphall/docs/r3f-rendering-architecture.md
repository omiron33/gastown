# R3F Rendering Architecture

## Scene Graph
- Root scene
  - CityGrid
  - Districts
  - Entities (buildings/props/NPCs)
  - UI Overlays (markers, quest cues)

## Grid
- Fixed grid with 3/4 top-down camera alignment.
- Snap entities to grid for deterministic layout.

## Lighting
- Ambient + key directional.
- District-based color temperature for mood.

## Camera Rig
- 3/4 top-down with limited orbit.
- Zoom bounds for readability.
- Smooth pan on input.

