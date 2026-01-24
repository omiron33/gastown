# World Entity → Asset Mapping

## Mapping Inputs
- Entity type (building/prop/npc/marker)
- Activity tier (high/medium/low)
- Marker type (quest/spawn/npc)

## Rules
- Buildings map to building assets by activity tier.
- Props map to prop assets by marker type.
- NPCs map to NPC assets by quest state.
- Markers use simple geometry or UI overlays if no asset exists.

## Fallbacks
- If asset id missing in manifest, render placeholder mesh.
- Fallback asset uses neutral palette and logs a warning.
- Default placeholder token (standee fallback):
  - Top surface: black.
  - Text: neon purple "PLACEHOLDER" using a cybertechy font (Oxanium preferred).
  - Applied when no sticker image is supplied in the pipeline.
