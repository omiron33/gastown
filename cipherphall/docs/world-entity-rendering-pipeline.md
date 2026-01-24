# World Entity Rendering Pipeline

## Pipeline Stages
1. Normalize world layout (entities + districts).
2. Resolve asset mapping per entity type and activity tier.
3. Batch static entities by asset key (instancing).
4. Render dynamic entities (markers/NPCs) as separate meshes.
5. Apply overlay layer for labels and quest markers.

## Batching Rules
- Buildings/props use instancing where possible.
- Markers/NPCs render as individual meshes to support selection and animation.
- Activity tier affects emissive/color variants, not transform.

## Performance Notes
- Group by asset id + material to minimize draw calls.
- Culling based on camera bounds to skip off-grid districts.
