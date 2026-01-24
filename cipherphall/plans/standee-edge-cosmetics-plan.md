---
title: Standee Edge Cosmetics & Unlock System
formula: standee-edge-cosmetics
type: plan
version: 1
priority: 35
depends_on_plans:
  - blender-standee-cutout-integration
convoy:
  name: "Standee Edge Cosmetics"
  threat_level: standard
gates:
  - after: phase-3
    type: build
    command: "pnpm build"
  - after: phase-6
    type: build
    command: "pnpm build"
phases:
  - id: phase-1
  - id: phase-2
    needs: [phase-1]
  - id: phase-3
    needs: [phase-2]
  - id: phase-4
    needs: [phase-3]
  - id: phase-5
    needs: [phase-4]
  - id: phase-6
    needs: [phase-5]
---

# Standee Edge Cosmetics & Unlock System

> **Status:** Planned
> **Goal:** Allow players to customize standee edges with unlockable cosmetic materials (Oak, Chrome, Gold, Ebony) earned through gameplay rewards.

## Overview

Standees currently have a single procedural honeycomb cardboard edge material. This plan adds:
- 4 edge material variants with distinct visual styles
- Unlock/progression system tied to gameplay rewards
- Edge selection in standee generation UI
- Persistence of unlocks and preferences

**Baseline (current pipeline):** Asset Image Gen produces the **Bronze** cosmetic tier (PBR grain/cardboard edge). Bronze is the default cosmetic material for standees until higher tiers are unlocked. Future collectible tiers include both **material cosmetics** and **pose upgrades**.

## Edge Material Tiers

| Edge | Rarity | Visual Style | Unlock Method |
|------|--------|--------------|---------------|
| **Oak** (Default) | Common | Warm brown honeycomb cardboard, matte finish | Unlocked by default |
| **Ebony** | Uncommon | Dark black wood grain, subtle sheen | Complete 10 missions |
| **Chrome** | Rare | Reflective metallic silver, high specular | Reach Tier 3 Cyberdeck |
| **Gold** | Legendary | Brushed gold metal, warm reflections | Complete "The Gilded Run" achievement |

---

## Architecture

### Edge Material System

```
scripts/
├── blender_standee_cutter.py      # Existing (modify)
├── blender_edge_materials.py      # NEW: Material library
└── blender_standee_headless.py    # NEW: CLI wrapper (from cutout plan)

src/app/
├── standees/
│   ├── edgeMaterials.ts           # Edge type definitions
│   └── useStandeeUnlocks.ts       # Unlock state hook
└── screens/
    └── AssetImageGenScreen.tsx    # Add edge selector
```

### Data Model

```typescript
// Edge material types
type StandeeEdgeType = 'oak' | 'ebony' | 'chrome' | 'gold';

interface StandeeEdgeDefinition {
  id: StandeeEdgeType;
  name: string;
  rarity: 'common' | 'uncommon' | 'rare' | 'legendary';
  description: string;
  unlockCondition: UnlockCondition;
  blenderMaterialFn: string; // Function name in blender_edge_materials.py
}

interface UnlockCondition {
  type: 'default' | 'missions' | 'tier' | 'achievement';
  value?: number | string;
}

interface PlayerStandeeUnlocks {
  unlockedEdges: StandeeEdgeType[];
  defaultEdge: StandeeEdgeType;
}
```

---

## Execution Phases

### Phase 1 – Blender Material Library

- [ ] Create `scripts/blender_edge_materials.py` with 4 material functions
- [ ] Refactor `create_edge_material()` to accept edge type parameter
- [ ] Test each material in Blender standalone

**Material Functions:**

```python
# scripts/blender_edge_materials.py

def create_oak_edge_material():
    """Default honeycomb cardboard - warm brown, matte"""
    # Existing honeycomb pattern with oak coloring
    # Base color: #8B6914 (warm brown)
    # Roughness: 0.85 (matte)

def create_ebony_edge_material():
    """Dark wood grain - black with subtle sheen"""
    # Procedural wood grain texture
    # Base color: #1A1A1A (near black)
    # Roughness: 0.6 (slight sheen)
    # Subtle wood fiber normal map

def create_chrome_edge_material():
    """Reflective metal - mirror silver"""
    # High metallic, low roughness
    # Base color: #C0C0C0 (silver)
    # Metallic: 1.0
    # Roughness: 0.1 (highly reflective)
    # Environment reflection

def create_gold_edge_material():
    """Brushed gold - warm metallic"""
    # Metallic with anisotropic brushed effect
    # Base color: #FFD700 (gold)
    # Metallic: 1.0
    # Roughness: 0.3 (brushed, not mirror)
    # Warm tint in reflections

def get_edge_material(edge_type: str):
    """Factory function to get material by type"""
    materials = {
        'oak': create_oak_edge_material,
        'ebony': create_ebony_edge_material,
        'chrome': create_chrome_edge_material,
        'gold': create_gold_edge_material,
    }
    return materials.get(edge_type, create_oak_edge_material)()
```

### Phase 2 – Database Schema

- [ ] Add migration for `standee_edge_unlocks` table
- [ ] Add `edge_type` column to `standee_cutout_queue`
- [ ] Create unlock tracking functions

**Migration SQL:**

```sql
-- Player standee edge unlocks
CREATE TABLE IF NOT EXISTS standee_edge_unlocks (
  id TEXT PRIMARY KEY,
  edge_type TEXT NOT NULL,
  unlocked_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  unlock_source TEXT,  -- 'default', 'mission', 'tier', 'achievement'
  unlock_ref TEXT      -- mission_id, tier_level, achievement_id
);

CREATE INDEX IF NOT EXISTS idx_edge_unlocks_type ON standee_edge_unlocks(edge_type);

-- Player default edge preference
CREATE TABLE IF NOT EXISTS standee_preferences (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Add edge_type to cutout queue
ALTER TABLE standee_cutout_queue
  ADD COLUMN IF NOT EXISTS edge_type TEXT DEFAULT 'oak';

-- Seed default unlock
INSERT INTO standee_edge_unlocks (id, edge_type, unlock_source)
VALUES ('default-oak', 'oak', 'default')
ON CONFLICT (id) DO NOTHING;
```

### Phase 3 – Frontend Edge Definitions

- [ ] Create `src/app/standees/edgeMaterials.ts` with edge definitions
- [ ] Create `src/app/standees/useStandeeUnlocks.ts` hook
- [ ] Add unlock check utilities

**Edge Definitions:**

```typescript
// src/app/standees/edgeMaterials.ts

export const STANDEE_EDGES: Record<StandeeEdgeType, StandeeEdgeDefinition> = {
  oak: {
    id: 'oak',
    name: 'Oak Cardboard',
    rarity: 'common',
    description: 'Classic honeycomb cardboard with warm oak tones',
    unlockCondition: { type: 'default' },
    blenderMaterialFn: 'create_oak_edge_material',
  },
  ebony: {
    id: 'ebony',
    name: 'Ebony Wood',
    rarity: 'uncommon',
    description: 'Sleek dark wood grain with a subtle sheen',
    unlockCondition: { type: 'missions', value: 10 },
    blenderMaterialFn: 'create_ebony_edge_material',
  },
  chrome: {
    id: 'chrome',
    name: 'Chrome Plating',
    rarity: 'rare',
    description: 'Mirror-finish chrome for that street cred',
    unlockCondition: { type: 'tier', value: 3 },
    blenderMaterialFn: 'create_chrome_edge_material',
  },
  gold: {
    id: 'gold',
    name: 'Gilded Edge',
    rarity: 'legendary',
    description: 'Brushed gold reserved for legends of the Grid',
    unlockCondition: { type: 'achievement', value: 'gilded_run' },
    blenderMaterialFn: 'create_gold_edge_material',
  },
};

export const RARITY_COLORS: Record<string, string> = {
  common: '#9CA3AF',    // Gray
  uncommon: '#10B981',  // Green
  rare: '#3B82F6',      // Blue
  legendary: '#F59E0B', // Gold/Amber
};
```

### Phase 4 – Unlock Integration

- [ ] Add unlock triggers to mission completion
- [ ] Add unlock triggers to tier progression
- [ ] Add unlock triggers to achievement system
- [ ] Create unlock notification toast

**Unlock Triggers:**

```typescript
// Called when mission completes
async function checkMissionUnlocks(completedMissionCount: number) {
  if (completedMissionCount >= 10) {
    await unlockEdge('ebony', 'mission', `missions_${completedMissionCount}`);
  }
}

// Called when cyberdeck tier changes
async function checkTierUnlocks(newTier: number) {
  if (newTier >= 3) {
    await unlockEdge('chrome', 'tier', `tier_${newTier}`);
  }
}

// Called when achievement earned
async function checkAchievementUnlocks(achievementId: string) {
  if (achievementId === 'gilded_run') {
    await unlockEdge('gold', 'achievement', achievementId);
  }
}
```

### Phase 5 – UI Integration

- [ ] Add edge selector dropdown to AssetImageGenScreen
- [ ] Show lock icons for unavailable edges
- [ ] Display unlock requirements on hover
- [ ] Add edge preview thumbnails

**UI Component:**

```tsx
// In AssetImageGenScreen.tsx

<div className="standee-edge-selector">
  <label>Edge Style</label>
  <select
    value={selectedEdge}
    onChange={e => setSelectedEdge(e.target.value as StandeeEdgeType)}
  >
    {Object.values(STANDEE_EDGES).map(edge => {
      const isUnlocked = unlockedEdges.includes(edge.id);
      return (
        <option
          key={edge.id}
          value={edge.id}
          disabled={!isUnlocked}
          style={{ color: RARITY_COLORS[edge.rarity] }}
        >
          {isUnlocked ? '' : '🔒 '}{edge.name}
          {!isUnlocked && ` (${getUnlockText(edge.unlockCondition)})`}
        </option>
      );
    })}
  </select>
</div>
```

### Phase 6 – Blender Pipeline Integration

- [ ] Update `blender_standee_headless.py` to accept `--edge` parameter
- [ ] Pass edge type through cutout queue
- [ ] Verify materials render correctly in output

**CLI Update:**

```python
# In blender_standee_headless.py

parser.add_argument("--edge", default="oak",
                    choices=["oak", "ebony", "chrome", "gold"],
                    help="Edge material type")

# In main():
from blender_edge_materials import get_edge_material
edge_mat = get_edge_material(args.edge)
```

**Rust Queue Update:**

```rust
// In standee_cutout_queue.rs

Command::new(&blender_path)
    .args([
        "--background",
        "--python", script_path,
        "--",
        "--image", &job.image_path,
        "--output", &output_path,
        "--edge", &job.edge_type,  // NEW
    ])
```

---

## File Changes Summary

| File | Action | Phase |
|------|--------|-------|
| `scripts/blender_edge_materials.py` | Create (4 material functions) | 1 |
| `scripts/blender_standee_cutter.py` | Modify (import edge materials) | 1 |
| `src-tauri/src/db/migrations.rs` | Add migration | 2 |
| `src-tauri/src/db/standee_unlocks.rs` | Create (unlock CRUD) | 2 |
| `src/app/standees/edgeMaterials.ts` | Create (definitions) | 3 |
| `src/app/standees/useStandeeUnlocks.ts` | Create (hook) | 3 |
| `src/app/progression/unlockTriggers.ts` | Modify (add edge unlocks) | 4 |
| `src/app/screens/AssetImageGenScreen.tsx` | Add edge selector | 5 |
| `scripts/blender_standee_headless.py` | Add --edge param | 6 |
| `src-tauri/src/standee_cutout_queue.rs` | Pass edge_type | 6 |

---

## Visual Reference

```
┌─────────────────────────────────────────┐
│  Edge Style Preview                     │
├──────────┬──────────┬──────────┬────────┤
│   Oak    │  Ebony   │  Chrome  │  Gold  │
│  ┌───┐   │  ┌───┐   │  ┌───┐   │ ┌───┐  │
│  │///│   │  │▓▓▓│   │  │═══│   │ │***│  │
│  │///│   │  │▓▓▓│   │  │═══│   │ │***│  │
│  └───┘   │  └───┘   │  └───┘   │ └───┘  │
│ Default  │ 10 Runs  │ Tier 3   │ Gilded │
│    ✓     │    🔒    │    🔒    │   🔒   │
└──────────┴──────────┴──────────┴────────┘
```

---

## Dependencies

- `blender-standee-cutout-integration-plan.md` - Base cutout pipeline
- `unified-asset-pipeline-plan.md` - UI integration point
- Existing progression/achievement system (if applicable)

## Verification

1. **Material quality** - Each edge renders correctly in Blender
2. **Unlock persistence** - Unlocks save and restore across sessions
3. **UI feedback** - Locked edges show requirements clearly
4. **Pipeline integration** - Selected edge applies to generated standees
5. **Trigger accuracy** - Unlocks fire at correct progression points

---

## Future Enhancements

- [ ] Animated/emissive edges (neon glow, particle effects)
- [ ] Per-standee edge customization (different edges per character)
- [ ] Edge trading/gifting between players
- [ ] Seasonal/event-exclusive edges
- [ ] Custom color tinting for unlocked edges
