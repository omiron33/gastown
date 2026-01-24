# Standee Token Spec (Hex Grid Alignment)

The standee token must fit **exactly** inside one combat hex cell. Combat uses a
**pointy‑top axial hex grid** defined in `src/app/combat/grid/hexGrid.ts`.

## Grid Source of Truth

From `hexGrid.ts`:

- `HEX_SIZE = 1.0` (world units, center → corner)
- `HEX_WIDTH = sqrt(3) * HEX_SIZE` (flat‑to‑flat)
- `HEX_HEIGHT = 2 * HEX_SIZE` (point‑to‑point)

## Token Base Shape

- **Shape:** regular hexagonal prism (Blender cylinder with 6 vertices)
- **Orientation:** pointy‑top to match grid
- **Flat‑to‑flat width:** `0.4857342541`
- **Point‑to‑point height:** `0.5608776212`

Token creation script:
- `scripts/standee_token_hex.py` (recreates `Standee_Token` at these locked dimensions)

## Token Thickness

Use a fixed thickness derived from standee base defaults:

- `TOKEN_THICKNESS = 0.0366363730` world units

## Placement Rules

- Token origin sits at the cell center.
- Standee bottom **must intersect** token top by a small penetration.
- Placement is handled by `scripts/blender_standee_full.py` (auto-snap),
  which uses the same logic as `scripts/standee_snap_to_token.py`.

## Outputs (must match)

When exporting tokens for runtime:

- Hex prism geometry sized to the locked flat‑to‑flat and point‑to‑point values above
- Thickness `0.0366363730`
- Orientation pointy‑top
