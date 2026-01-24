# World Updates Changelog

This document tracks updates to the game world, including Blender scene exports and game integration changes.

---

## 2026-01-15: Hub City v1 - Initial 3x3 Street Grid

### Blender Backup
- **File**: `assets/blender_backups/hub_city_v1_20260115_194348.blend`
- **Description**: First complete hub city with 3x3 street grid layout

### Changes Made

#### Layout
- Replaced open plaza design with 3x3 city block street grid
- Total area: ~122m x 122m
- Street width: 8m
- Central Spire landmark at origin (0, 0, 0)

#### Buildings Placed
| Building | Position | Scale | Description |
|----------|----------|-------|-------------|
| Spire | (0, 0, 0) | 35m | Central landmark tower |
| Clinic | (-25, 0, 0) | 20m | West side, medical building |
| Vendor | (25, 0, 0) | 18m | East side, gear shop |
| Ops | (0, 0, 25) | 27m | North side, operations center |

#### Assets Used (Tripo-generated)
- `img-1768357714202-bld_hub_spire_a/tripo/model.glb`
- `img-1768357755086-bld_hub_clinic_a/tripo/model.glb`
- `img-1768357796365-bld_hub_vendor_a/tripo/model.glb`
- `img-1768357841155-bld_hub_ops_a/tripo/model.glb`

#### NPCs Positioned
| NPC | Position | Role |
|-----|----------|------|
| Rook Vance | (-4, 0, -20) | Quest broker, near Mission Board |
| Yard Runner | (5, 0, -15) | Ambient NPC |
| Lira | (-20, 0, 5) | Clinic NPC, shard analysis |
| Null Avatar | (4, 0, 20) | Ether guide, near Ops |

#### Terminals Positioned
| Terminal | Position | Purpose |
|----------|----------|---------|
| Mission Board | (0, 1, -24) | Main quest terminal |
| Loadout | (8, 1, -24) | Gear management |
| Clinic | (-23, 1, 0) | Medical services |
| Vendor | (23, 1, 0) | Shop |
| Ops | (0, 1, 24) | Agent operations |

#### Additional Elements
- 12 cyberpunk street lights with cyan/magenta neon
- 3 filler buildings with window strips and neon accents
- Custom hub floor mesh (hexagonal platform with grid pattern)

### Files Modified
1. `src/app/world/poi.ts` - Updated all POI positions for city grid
2. `src/app/world/WorldScene.tsx` - Added HubCityGeometry component, expanded bounds
3. `assets/manifests/assets.json` - Added Tripo-generated assets
4. `assets/manifests/hub_world_layout.json` - Position data from Blender

### Export Files Created
- `assets/exported/glb/hub_floor_city.glb` - Hub floor mesh

### How to Revert
1. Open backup file in Blender: `assets/blender_backups/hub_city_v1_20260115_194348.blend`
2. Revert `poi.ts` to use smaller coordinates (±20 bounds)
3. Remove HubCityGeometry component from WorldScene.tsx

---

## 2026-01-15: Hub City v2 - Cramped Dystopian Layout

### Blender Backup
- **File**: `assets/blender_backups/hub_city_cramped_20260115_194910.blend`
- **Description**: Tighter, more claustrophobic city layout with narrow streets

### Changes Made

#### Layout Changes
- Buildings scaled down 50% for better avatar proportion
- All positions brought closer together (narrow 3-4m streets)
- Scene bounds reduced from ±65 to ±25

#### Updated Building Positions
| Building | Position | Scale | Description |
|----------|----------|-------|-------------|
| Spire | (0, 0, 0) | 8 | Central landmark |
| Clinic | (-8, 0, 0) | 5 | West side |
| Vendor | (8, 0, 0) | 4.5 | East side |
| Ops | (0, 0, 8) | 6 | North side |

#### Updated POI Positions
- Terminals moved to ~6-10 units from center
- NPCs positioned within 6 units of their buildings
- Portals at 6 units from center
- Gates at 18 units (city edge)

#### Camera & Fog
- Follow camera distance: 8 (was 15)
- Zoom range: 4-25 (was 8-50)
- Fog: 10-50 (was 20-120)
- Hub floor scale: 25 (was 70)

### Files Modified
1. `src/app/world/poi.ts` - Tighter POI positions
2. `src/app/world/WorldScene.tsx` - Smaller scales, closer positions

---

## 2026-01-15: Hub City v3 - Floor Surface Fix

### Blender Backup
- **File**: `assets/blender_backups/hub_city_floor_fixed_20260115_202552.blend`
- **Description**: All objects repositioned to sit ON TOP of the hub floor mesh

### Problem Fixed
The hub floor mesh has physical thickness. When loaded at scale 35, its top surface is at Y=4.07, not Y=0. All buildings, NPCs, terminals, and props were positioned at Y=0, causing them to appear inside/below the floor.

### Blender Changes
- Calculated floor top surface height: Z=4.066 (Blender coordinates)
- Raised all buildings to sit on floor surface
- Raised all NPCs and terminals to floor surface
- Fixed street light poles and bulbs to be on floor

### Game Code Changes
- Added `HUB_FLOOR_Y_OFFSET = -4.07` constant
- Hub floor now positioned at Y=-4.07 so its top surface is at Y=0
- Buildings at Y=0 now correctly sit on the floor
- Player baseHeight=0.3 correctly walks on floor surface

### Files Modified
1. `src/app/world/WorldScene.tsx` - Added floor Y offset for proper surface alignment

### How to Verify
1. Buildings should appear sitting on the floor, not floating or sunken
2. Player should walk on visible floor surface
3. NPCs and terminals should be at floor level

---

## Template for Future Updates

```markdown
## YYYY-MM-DD: [Version Name]

### Blender Backup
- **File**: `assets/blender_backups/[filename].blend`
- **Description**: [Brief description]

### Changes Made
[Describe layout, buildings, NPCs, etc.]

### Files Modified
[List modified files]

### How to Revert
[Steps to undo changes]
```
