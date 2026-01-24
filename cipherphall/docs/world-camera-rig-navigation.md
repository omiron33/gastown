# World Camera Rig & Navigation

## Controls
- WASD/Arrow keys: pan the camera across the grid.
- Mouse wheel: zoom in/out.
- Right mouse drag: limited orbit (kept near 3/4 view).
- Click: select district/entity.

## Camera Rig
- Perspective camera at 3/4 top-down angle (e.g., 55–65 degrees pitch).
- Clamp orbit polar angle to preserve the cinematic view.
- Clamp zoom to keep the city readable (min/max distance).

## Interaction Model
- Selection updates overlay labels and highlights the district.
- Hover reveals district label when available.
- Camera pan respects city bounds and hub anchor.
