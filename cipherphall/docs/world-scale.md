# World Scale Reference

> Canonical scale: **1 hex = 4 feet diameter** (flat-to-flat)

## Unit System

| Measurement | Value |
|-------------|-------|
| HEX_SIZE | 1.0 world units |
| HEX_WIDTH (flat-to-flat) | sqrt(3) = 1.732 world units |
| HEX_HEIGHT (point-to-point) | 2.0 world units |
| 1 world unit | 2.309 feet |
| 1 foot | 0.433 world units |

Source of truth: `src/app/world/worldScale.ts`

## Character Sizes

| Size | Height (ft) | Height (WU) | Hex Footprint | Examples |
|------|-------------|-------------|---------------|----------|
| Small | 3-4 | 1.30-1.73 | 1 | Drones, small animals |
| Medium | 5-6 | 2.17-2.60 | 1 | Most NPCs and player characters |
| Large | 7-9 | 3.03-3.90 | 1 | Augmented soldiers, trolls |
| Huge | 10-15 | 4.33-6.50 | 3 (cluster) | Mechs, large creatures |

## Building Sizes

| Size | Height (ft) | Height (WU) | Hex Footprint | Examples |
|------|-------------|-------------|---------------|----------|
| Small | 8-12 | 3.46-5.20 | 1 | Kiosks, terminals, small shops |
| Medium | 12-20 | 5.20-8.66 | 3-7 | Clinics, apartments, warehouses |
| Large | 20-30 | 8.66-13.0 | 7-19 | Corporate towers, factories |

## Scenery & Props

| Item | Height (ft) | Height (WU) |
|------|-------------|-------------|
| Barrel | 3 | 1.30 |
| Crate | 3 | 1.30 |
| Terminal | 4 | 1.73 |
| Street lamp | 12 | 5.20 |
| Vehicle (sedan) | 5 | 2.17 |

## Movement

| Action | Hexes | Feet | Notes |
|--------|-------|------|-------|
| 1 move action | 1 hex | 4 ft | Costs 1 AP |
| Base move range | 3+ hexes | 12+ ft | 3 + floor(Flow/10) |
| Sprint | 2x range | 24+ ft | Costs 2 AP |
| Difficult terrain | 1 hex | 4 ft | Costs 2 AP instead of 1 |

## Weapon Ranges

| Category | Hexes | Feet | Examples |
|----------|-------|------|----------|
| Melee | 1 | 4 | Monofilament blade, shock fist |
| Short | 2-3 | 8-12 | Shotgun, SMG, thrown grenade |
| Medium | 4-6 | 16-24 | Assault rifle, pistol |
| Long | 7-10 | 28-40 | Sniper rifle, railgun |
| Extreme | 11+ | 44+ | Orbital designator, artillery |

## Sight & Detection

| Stat | Hexes | Feet | Formula |
|------|-------|------|---------|
| Base sight | 8+ | 32+ | 8 + floor(Perception/5) |
| Cover detection | 1 (adjacent) | 4 | Automatic |
| Flanking | behind target | - | Attack from rear 180-degree arc |

## Elevation

- 1 elevation level ≈ 4.6 feet (2 world units)
- High ground: +10% hit chance
- Low ground: -5% hit chance
- Full cover blocks LOS; half cover does not

## Combat Stats Reference

| Stat | Formula | Scale Context |
|------|---------|---------------|
| Max HP | 50 + (Nerve × 5) | - |
| Hit Chance | 60 + (Perception × 1.5) | At range, in hexes |
| Dodge | 5 + (Flow × 1) | - |
| Move Range | 3 + floor(Flow/10) | In hexes (× 4 for feet) |
| Sight Range | 8 + floor(Perception/5) | In hexes (× 4 for feet) |
| Initiative | 10 + (Flow × 2) | Turn order priority |

## Arena Sizing Guidelines

| Arena Type | Hexes Across | Feet Across | Notes |
|------------|-------------|-------------|-------|
| Tight alley | 3-5 | 12-20 | Close quarters, limited flanking |
| Street fight | 7-10 | 28-40 | Standard encounter |
| Open plaza | 12-16 | 48-64 | Sniper advantage, cover critical |
| Building interior | 5-8 | 20-32 | Multiple rooms, elevation |

## Config Files

- Scale constants: `src/app/world/worldScale.ts`
- Asset type dimensions: `assets/config/art-style.toml` → `[scale]`
- Blender pipeline targets: `scripts/blender_standee_full.py` → `ASSET_TARGET_HEIGHTS`
- Hex grid math: `src/app/combat/grid/hexGrid.ts`
