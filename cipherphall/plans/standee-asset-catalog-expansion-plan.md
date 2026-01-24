---
title: Standee Asset Catalog Expansion Spec
formula: standee-asset-catalog-expansion
type: plan
version: 1
convoy:
  name: "Standee Asset Catalog Expansion"
  threat_level: standard
phases:
  - id: phase-1
    parallel: false
  - id: phase-2
    needs: [phase-1]
  - id: phase-3
    needs: [phase-2]
---

# Standee Asset Catalog Expansion Spec

> Status: In Progress

## Phase 1: Taxonomy + Sizing Spec {#phase-1}

- [ ] Confirm asset taxonomy coverage against standee-asset-catalog.json summary
- [ ] Define size-class world scale and base footprint rules (XS–XXL)
- [ ] Specify base platforms per category (token, footprint slab, terrain tile, facade plate)
- [ ] Document placeholder rule for missing assets (ast_placeholder_token_a)

## Phase 2: Data + Folder Schema (Partial) {#phase-2}

- [ ] Extend asset metadata schema (size class, base type, anchor point, footprint dims)
- [ ] Map category → source + export folders (blender + glb)
- [ ] Define mesh index + default mesh rules for non-standees
- [ ] Specify manifest updates for runtime lookup (category, size, collider, snap rules)
- [x] Add asset_type to standee characters (character vs building) with DB + UI filters
- [x] Document building standee prompt template + 2048x2048 size guidance

## Phase 3: Pipeline Blueprint {#phase-3}

- [ ] Define shared pipeline steps (import, normalize scale, anchor, base attach, export)
- [ ] Specify per-category script entry points (standee, building, vehicle, prop, terrain)
- [ ] Add validation checklist (scale, origin, collider, bounds, naming)
- [ ] List integration touchpoints (Tauri UI, asset pipeline screens, mesh viewer)

## Spec Details

### Catalog Summary (Input)

57 assets across categories:
- character (14)
- enemy (6)
- drone (4)
- building (7)
- terminal (6)
- vehicle (4)
- prop (12)
- terrain (4)
- marker (3)

Size classes:
- XS (0.5m) drones, markers
- S (1.0m) terminals, props
- M (1.8m) NPCs, characters
- L (4.0m) vehicles, large props
- XL (8.0m) building facades
- XXL (16.0m) towers

### World Scale + Base Rules

- 1 Blender unit = 1 meter.
- Size class defines **target bounding height** for vertical assets.
- Horizontal assets (terrain, terminals, props) use **footprint width/depth** targets.
- Base types:
  - token (hex): characters, enemies, drones, markers
  - footprint slab: props, terminals, vehicles
  - terrain tile: terrain hex tiles
  - facade plate: buildings/towers (billboard or depth slab)
- Default base thickness: 0.05m (match standee slab thickness unless overridden).

### Placement + Anchors

- Origin rule: asset origin sits on world ground plane (Z=0) unless stated otherwise.
- Anchor point:
  - characters/enemies/drones: bottom center of standee slab
  - props/terminals/vehicles: bottom-center of footprint slab
  - buildings: ground center of footprint or facade plate
  - terrain: center of hex tile
- Snap rules:
  - token assets snap to hex center using standee token logic
  - footprint assets snap to tile center with optional rotation
  - facade assets align to edge/slot (rule provided per asset)

### Folder + Output Convention

- Source .blend files:
  - `assets/source/blender/npcs/` (characters, enemies)
  - `assets/source/blender/props/` (props, terminals, markers)
  - `assets/source/blender/vehicles/`
  - `assets/source/blender/buildings/`
  - `assets/source/blender/terrain/`
- Exported GLB:
  - `assets/exported/glb/npcs/`
  - `assets/exported/glb/props/`
  - `assets/exported/glb/vehicles/`
  - `assets/exported/glb/buildings/`
  - `assets/exported/glb/terrain/`
- Legacy standee outputs stay in `assets/standees/` and `assets/exported/glb/standees/`.

### Metadata Additions (per asset)

- `sizeClass`: XS | S | M | L | XL | XXL
- `category`: character | enemy | drone | building | terminal | vehicle | prop | terrain | marker
- `baseType`: token | footprint | terrain | facade
- `targetDims`: { width, depth, height }
- `anchor`: { x, y, z } in meters
- `snapRule`: token | footprint | facadeEdge | none
- `collider`: box | capsule | mesh

### Pipeline Steps (Shared)

1. Load source image/mesh
2. Normalize scale to size class target
3. Ensure origin + anchor alignment
4. Attach base (token/footprint/tile/facade) when required
5. Apply materials + UV preservation
6. Export GLB + update mesh index
7. Register in manifest + runtime preview

### Validation Checklist

- Bounding box matches size class target within tolerance
- Origin and anchor aligned to base
- Collider present + matches category
- Export naming and path valid
- Mesh index updated + default set

## Outcomes

- Spec covering taxonomy, scaling, base types, and folder/layout rules
- Pipeline blueprint for multi-size standee assets beyond NPCs
- Clear metadata + validation contract for runtime integration
