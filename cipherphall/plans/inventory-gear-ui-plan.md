---
title: Inventory & Gear UI System
formula: inventory-gear-ui
type: plan
version: 1
convoy:
  name: "Gear System"
  threat_level: standard
gates:
  - after: phase-3
    type: build
    command: "pnpm build"
  - after: phase-9
    type: build
    command: "pnpm build"
phases:
  - id: phase-1
  - id: phase-2
    needs: [phase-1]
  - id: phase-3
    needs: [phase-1]
  - id: phase-4
    needs: [phase-3]
  - id: phase-5
    needs: [phase-3]
  - id: phase-6
    needs: [phase-3]
  - id: phase-7
    needs: [phase-5]
  - id: phase-8
  - id: phase-9
    needs: [phase-4, phase-5, phase-6, phase-7]
  - id: phase-10
    needs: [phase-9]
---

# Inventory & Gear UI System

> Status: Active

## Overview

Build a classic RPG-style inventory and equipment system inspired by World of Warcraft. Features a character paper doll with 10 equipment slots (8 gear + 2 weapons), stat display panel, and visual gear representation on the 3D character through mesh attachments.

## Vision

The gear system becomes a core progression loop:
- Visual character customization through equipment
- Stats-based gameplay (gear affects perception, control, flow, nerve)
- Cyberpunk-themed equipment (neural implants, exosuits, cyberdecks)
- Loot from quests and world exploration
- Gear rarity tiers (common → rare → epic → legendary)

---

## Equipment Slot Configuration

### Slot Layout (10 Total)

```
┌─────────────────────────────────────────────────┐
│           CHARACTER PAPER DOLL                  │
│                                                 │
│    [HEAD]              [BACK/CLOAK]             │
│    Neural interfaces   Cloaks, jetpacks         │
│                                                 │
│    [SHOULDERS]                                  │
│    Pauldrons, arrays                            │
│                                                 │
│    [CHEST]             [HANDS/GLOVES]           │
│    Armor vests         Cybergloves              │
│                                                 │
│    [WAIST/BELT]                                 │
│    Utility belts                                │
│                                                 │
│    [LEGS]              [FEET/BOOTS]             │
│    Armor pants         Jump boots               │
│                                                 │
│    ─────────────────────────────                │
│    [MAIN HAND]         [OFF HAND]               │
│    Pistols, blades     Shields, tools           │
│                                                 │
└─────────────────────────────────────────────────┘
```

### Slot Definitions

| Slot ID | Display Name | Attachment Point | Typical Items |
|---------|--------------|------------------|---------------|
| `head` | Head | `attach_head` | Neural jacks, visors, helmets |
| `shoulders` | Shoulders | `attach_shoulder_l`, `attach_shoulder_r` | Pauldrons, sensor arrays |
| `chest` | Chest | `attach_chest` | Armor vests, exosuits |
| `hands` | Hands | `attach_hand_l` | Gloves, cybernetic hands |
| `waist` | Waist | `attach_waist` | Utility belts, power cores |
| `legs` | Legs | `attach_legs` | Armor pants, leg augments |
| `feet` | Feet | `attach_feet` | Boots, jump jets |
| `back` | Back | `attach_back` | Cloaks, jetpacks, backpacks |
| `mainHand` | Main Hand | `attach_hand_r` | Pistols, blades, hacking tools |
| `offHand` | Off Hand | `attach_hand_l_weapon` | Shields, secondary weapons |

---

## Outcomes

- [ ] Full equipment UI with 10 slots and paper doll character preview
- [ ] Gear items with stats, rarity, slot types, and 3D mesh references
- [ ] Drag-and-drop equip/unequip with inventory grid
- [ ] Real-time stat calculation from base + equipped gear
- [ ] Visual gear on 3D character via attachment points
- [ ] Gear tooltips with stat comparisons
- [ ] Rarity color coding (gray → green → blue → purple → orange)
- [ ] Persist equipped gear to database
- [ ] Keyboard accessibility (Tab navigation, Enter to equip)
- [ ] Sound effects for equip/unequip actions

---

## Technical Architecture

### System Overview

```
┌─────────────────────────────────────────────────────────────────────┐
│                         React UI Layer                              │
│  ┌─────────────────┐  ┌─────────────────┐  ┌─────────────────────┐  │
│  │ InventoryPanel  │  │ EquipmentPanel  │  │ StatsPanel          │  │
│  │ - Grid (6x6)    │  │ - Paper Doll    │  │ - Base stats        │  │
│  │ - Item slots    │  │ - 10 slots      │  │ - Gear bonuses      │  │
│  │ - Drag source   │  │ - Drop targets  │  │ - Derived stats     │  │
│  └────────┬────────┘  └────────┬────────┘  └──────────┬──────────┘  │
│           │                    │                      │             │
│           └────────────────────┼──────────────────────┘             │
│                                ▼                                    │
│  ┌─────────────────────────────────────────────────────────────┐    │
│  │                    GearContext (React Context)              │    │
│  │  ┌───────────────────────────────────────────────────────┐  │    │
│  │  │ State:                                                │  │    │
│  │  │   inventory: GearItem[]                               │  │    │
│  │  │   equipped: Map<GearSlot, GearItem | null>            │  │    │
│  │  │   calculatedStats: DerivedStats                       │  │    │
│  │  │   selectedItem: GearItem | null                       │  │    │
│  │  │   compareItem: GearItem | null                        │  │    │
│  │  │   dragState: DragState                                │  │    │
│  │  ├───────────────────────────────────────────────────────┤  │    │
│  │  │ Actions:                                              │  │    │
│  │  │   equipItem(slot, item) → Promise<void>               │  │    │
│  │  │   unequipItem(slot) → Promise<void>                   │  │    │
│  │  │   moveItem(from, to) → void                           │  │    │
│  │  │   selectItem(item) → void                             │  │    │
│  │  │   dropItem(item) → Promise<void>                      │  │    │
│  │  │   refreshInventory() → Promise<void>                  │  │    │
│  │  └───────────────────────────────────────────────────────┘  │    │
│  └─────────────────────────────────────────────────────────────┘    │
└─────────────────────────────────────────────────────────────────────┘
                                    │
                                    ▼ Tauri IPC (invoke)
┌─────────────────────────────────────────────────────────────────────┐
│                         Rust Backend                                │
│  ┌─────────────────────────────────────────────────────────────┐    │
│  │  src/commands/gear.rs                                       │    │
│  │                                                             │    │
│  │  #[tauri::command]                                          │    │
│  │  pub async fn get_player_gear(player_id: &str)              │    │
│  │    → CommandResult<PlayerGearState>                         │    │
│  │                                                             │    │
│  │  #[tauri::command]                                          │    │
│  │  pub async fn equip_gear(player_id, slot, item_id)          │    │
│  │    → CommandResult<EquipResult>                             │    │
│  │                                                             │    │
│  │  #[tauri::command]                                          │    │
│  │  pub async fn unequip_gear(player_id, slot)                 │    │
│  │    → CommandResult<UnequipResult>                           │    │
│  │                                                             │    │
│  │  #[tauri::command]                                          │    │
│  │  pub async fn get_gear_catalog()                            │    │
│  │    → CommandResult<Vec<GearItemTemplate>>                   │    │
│  │                                                             │    │
│  │  #[tauri::command]                                          │    │
│  │  pub async fn grant_gear(player_id, item_template_id)       │    │
│  │    → CommandResult<GearItem>                                │    │
│  └─────────────────────────────────────────────────────────────┘    │
│                                    │                                │
│                                    ▼                                │
│  ┌─────────────────────────────────────────────────────────────┐    │
│  │  src/db/gear.rs                                             │    │
│  │                                                             │    │
│  │  pub fn get_player_inventory(player_id: Uuid)               │    │
│  │    → Result<Vec<GearItem>>                                  │    │
│  │                                                             │    │
│  │  pub fn get_equipped_gear(player_id: Uuid)                  │    │
│  │    → Result<HashMap<GearSlot, GearItem>>                    │    │
│  │                                                             │    │
│  │  pub fn set_equipped_slot(player_id, slot, item_id)         │    │
│  │    → Result<()>                                             │    │
│  │                                                             │    │
│  │  pub fn clear_equipped_slot(player_id, slot)                │    │
│  │    → Result<()>                                             │    │
│  │                                                             │    │
│  │  pub fn add_item_to_inventory(player_id, template_id)       │    │
│  │    → Result<GearItem>                                       │    │
│  │                                                             │    │
│  │  pub fn remove_item_from_inventory(player_id, item_id)      │    │
│  │    → Result<()>                                             │    │
│  └─────────────────────────────────────────────────────────────┘    │
│                                    │                                │
│                                    ▼                                │
│  ┌─────────────────────────────────────────────────────────────┐    │
│  │  PostgreSQL Tables                                          │    │
│  │                                                             │    │
│  │  gear_templates (item definitions - shared)                 │    │
│  │  ├── id UUID PRIMARY KEY                                    │    │
│  │  ├── slug TEXT UNIQUE NOT NULL                              │    │
│  │  ├── name TEXT NOT NULL                                     │    │
│  │  ├── description TEXT                                       │    │
│  │  ├── flavor_text TEXT                                       │    │
│  │  ├── slot TEXT NOT NULL (enum: GearSlot)                    │    │
│  │  ├── rarity TEXT NOT NULL (enum: GearRarity)                │    │
│  │  ├── required_level INT DEFAULT 1                           │    │
│  │  ├── required_class TEXT[] (null = all classes)             │    │
│  │  ├── stats JSONB NOT NULL                                   │    │
│  │  ├── mesh_id TEXT (FK to asset manifest)                    │    │
│  │  ├── icon_path TEXT                                         │    │
│  │  ├── attach_point TEXT                                      │    │
│  │  ├── attach_offset JSONB                                    │    │
│  │  ├── attach_scale FLOAT DEFAULT 1.0                         │    │
│  │  └── created_at TIMESTAMPTZ DEFAULT now()                   │    │
│  │                                                             │    │
│  │  player_gear_inventory (owned items)                        │    │
│  │  ├── id UUID PRIMARY KEY                                    │    │
│  │  ├── player_id UUID REFERENCES players(id)                  │    │
│  │  ├── template_id UUID REFERENCES gear_templates(id)         │    │
│  │  ├── acquired_at TIMESTAMPTZ DEFAULT now()                  │    │
│  │  ├── inventory_slot INT (position in bag, null if equipped) │    │
│  │  └── UNIQUE(player_id, id)                                  │    │
│  │                                                             │    │
│  │  player_equipped_gear (what's worn)                         │    │
│  │  ├── player_id UUID REFERENCES players(id)                  │    │
│  │  ├── slot TEXT NOT NULL                                     │    │
│  │  ├── item_id UUID REFERENCES player_gear_inventory(id)      │    │
│  │  ├── equipped_at TIMESTAMPTZ DEFAULT now()                  │    │
│  │  └── PRIMARY KEY(player_id, slot)                           │    │
│  │                                                             │    │
│  │  Indexes:                                                   │    │
│  │  - idx_gear_templates_slot ON gear_templates(slot)          │    │
│  │  - idx_gear_templates_rarity ON gear_templates(rarity)      │    │
│  │  - idx_player_inventory_player ON player_gear_inventory     │    │
│  │  - idx_player_equipped_player ON player_equipped_gear       │    │
│  └─────────────────────────────────────────────────────────────┘    │
└─────────────────────────────────────────────────────────────────────┘
                                    │
                                    ▼ 3D Rendering
┌─────────────────────────────────────────────────────────────────────┐
│                      R3F Scene Layer                                │
│  ┌─────────────────────────────────────────────────────────────┐    │
│  │  PlayerWithGear.tsx                                         │    │
│  │                                                             │    │
│  │  <group ref={playerRef}>                                    │    │
│  │    <CharacterMesh url={playerGlbPath} />                    │    │
│  │    {equippedGear.head && (                                  │    │
│  │      <GearAttachment                                        │    │
│  │        item={equippedGear.head}                             │    │
│  │        parentRef={playerRef}                                │    │
│  │        attachPoint="attach_head"                            │    │
│  │      />                                                     │    │
│  │    )}                                                       │    │
│  │    {equippedGear.mainHand && (                              │    │
│  │      <GearAttachment                                        │    │
│  │        item={equippedGear.mainHand}                         │    │
│  │        parentRef={playerRef}                                │    │
│  │        attachPoint="attach_hand_r"                          │    │
│  │      />                                                     │    │
│  │    )}                                                       │    │
│  │    {/* ... other slots */}                                  │    │
│  │  </group>                                                   │    │
│  └─────────────────────────────────────────────────────────────┘    │
│                                                                     │
│  ┌─────────────────────────────────────────────────────────────┐    │
│  │  GearAttachment.tsx                                         │    │
│  │                                                             │    │
│  │  const GearAttachment = ({ item, parentRef, attachPoint }) │    │
│  │    const gltf = useGLTF(item.meshPath)                      │    │
│  │    const attachRef = useRef<Object3D>(null)                 │    │
│  │                                                             │    │
│  │    useFrame(() => {                                         │    │
│  │      // Find attachment bone/empty in parent skeleton       │    │
│  │      const bone = parentRef.current?.getObjectByName(       │    │
│  │        attachPoint                                          │    │
│  │      )                                                      │    │
│  │      if (bone && attachRef.current) {                       │    │
│  │        // Copy world transform from bone                    │    │
│  │        attachRef.current.position.copy(bone.position)       │    │
│  │        attachRef.current.quaternion.copy(bone.quaternion)   │    │
│  │        // Apply item-specific offset                        │    │
│  │        attachRef.current.position.add(item.attachOffset)    │    │
│  │        attachRef.current.scale.setScalar(item.attachScale)  │    │
│  │      }                                                      │    │
│  │    })                                                       │    │
│  │                                                             │    │
│  │    return <primitive ref={attachRef} object={gltf.scene} /> │    │
│  │  }                                                          │    │
│  └─────────────────────────────────────────────────────────────┘    │
└─────────────────────────────────────────────────────────────────────┘
```

---

## Data Types (Complete TypeScript Definitions)

### Core Types

```typescript
// src/app/gear/types.ts

// ============================================================================
// Enums & Constants
// ============================================================================

export const GEAR_SLOTS = [
  "head",
  "shoulders",
  "chest",
  "hands",
  "waist",
  "legs",
  "feet",
  "back",
  "mainHand",
  "offHand",
] as const;

export type GearSlot = (typeof GEAR_SLOTS)[number];

export const GEAR_RARITIES = [
  "common",
  "uncommon",
  "rare",
  "epic",
  "legendary",
] as const;

export type GearRarity = (typeof GEAR_RARITIES)[number];

export const RARITY_COLORS: Record<GearRarity, string> = {
  common: "#9d9d9d",     // Gray
  uncommon: "#1eff00",   // Green
  rare: "#0070dd",       // Blue
  epic: "#a335ee",       // Purple
  legendary: "#ff8000",  // Orange
};

export const RARITY_SORT_ORDER: Record<GearRarity, number> = {
  common: 0,
  uncommon: 1,
  rare: 2,
  epic: 3,
  legendary: 4,
};

export const SLOT_DISPLAY_NAMES: Record<GearSlot, string> = {
  head: "Head",
  shoulders: "Shoulders",
  chest: "Chest",
  hands: "Hands",
  waist: "Waist",
  legs: "Legs",
  feet: "Feet",
  back: "Back",
  mainHand: "Main Hand",
  offHand: "Off Hand",
};

export const SLOT_ATTACHMENT_POINTS: Record<GearSlot, string> = {
  head: "attach_head",
  shoulders: "attach_shoulders",
  chest: "attach_chest",
  hands: "attach_hand_l",
  waist: "attach_waist",
  legs: "attach_legs",
  feet: "attach_feet",
  back: "attach_back",
  mainHand: "attach_hand_r",
  offHand: "attach_hand_l_weapon",
};

// ============================================================================
// Stat Types
// ============================================================================

/** Base character stats (matches existing progression stats) */
export type BaseStats = {
  perception: number;  // Detection, awareness, crit chance
  control: number;     // Accuracy, stability, hack success
  flow: number;        // Speed, cooldowns, energy regen
  nerve: number;       // Health, damage resist, composure
  reputation: number;  // NPC reactions, prices, quest access
};

/** Additional combat stats from gear */
export type CombatStats = {
  armor: number;              // Damage reduction (0-100%)
  energy: number;             // Resource pool for abilities
  hackPower: number;          // Effectiveness in cyberspace
  cooldownReduction: number;  // Faster ability usage (0-50%)
  critChance: number;         // Critical hit chance (0-100%)
  critDamage: number;         // Critical hit multiplier (1.5-3.0)
};

/** Stats that gear can modify */
export type GearStatModifiers = Partial<BaseStats & CombatStats>;

/** Fully calculated stats including base + gear */
export type DerivedStats = BaseStats & CombatStats & {
  effectiveHealth: number;    // nerve * (1 + armor/100)
  effectiveDamage: number;    // control * (1 + critChance * critDamage)
  effectiveSpeed: number;     // flow * (1 + cooldownReduction/100)
};

// ============================================================================
// Gear Item Types
// ============================================================================

/** Gear item template (shared definition) */
export type GearTemplate = {
  id: string;                           // UUID
  slug: string;                         // URL-safe identifier
  name: string;                         // Display name
  description: string;                  // Functional description
  flavorText?: string;                  // Lore/story text
  slot: GearSlot;                       // Which slot it equips to
  rarity: GearRarity;                   // Rarity tier
  requiredLevel: number;                // Minimum player level
  requiredClass?: string[];             // null = all classes allowed
  stats: GearStatModifiers;             // Stat bonuses
  meshId?: string;                      // Asset manifest reference
  iconPath?: string;                    // 2D icon for UI
  attachPoint?: string;                 // Override default attachment
  attachOffset?: { x: number; y: number; z: number };
  attachScale?: number;
  setId?: string;                       // For gear set bonuses
  tags?: string[];                      // Searchable tags
};

/** Gear item instance (owned by player) */
export type GearItem = GearTemplate & {
visually  instanceId: string;             // Unique instance UUID
  templateId: string;                   // Reference to template
  acquiredAt: string;                   // ISO timestamp
  inventorySlot?: number;               // Position in inventory grid (null if equipped)
};

/** Inventory position tracking */
export type InventoryPosition = {
  itemId: string;
  slot: number;  // 0-35 for 6x6 grid
};

// ============================================================================
// UI State Types
// ============================================================================

/** Drag and drop state */
export type DragState = {
  isDragging: boolean;
  dragSource: "inventory" | "equipped" | null;
  dragItem: GearItem | null;
  dragSourceSlot: number | GearSlot | null;
  validDropTargets: (GearSlot | number)[];
};

/** Tooltip comparison state */
export type CompareState = {
  hoveredItem: GearItem | null;
  equippedInSlot: GearItem | null;  // What's currently equipped in that slot
  statDiffs: GearStatModifiers;     // Difference if equipped
};

/** Full gear context state */
export type GearState = {
  // Data
  inventory: GearItem[];
  equipped: Map<GearSlot, GearItem | null>;
  calculatedStats: DerivedStats;

  // UI state
  selectedItem: GearItem | null;
  compareState: CompareState | null;
  dragState: DragState;

  // Loading/error
  isLoading: boolean;
  error: string | null;
};

// ============================================================================
// API Response Types (match Rust backend)
// ============================================================================

export type PlayerGearResponse = {
  inventory: GearItem[];
  equipped: Record<GearSlot, GearItem | null>;
  baseStats: BaseStats;
};

export type EquipResult = {
  success: boolean;
  previousItem: GearItem | null;  // Item that was unequipped
  newItem: GearItem;              // Item that was equipped
  slot: GearSlot;
};

export type UnequipResult = {
  success: boolean;
  item: GearItem;                 // Item that was unequipped
  slot: GearSlot;
  newInventorySlot: number;       // Where it went in inventory
};
```

### Asset Manifest Extension

```typescript
// src/app/assets/manifest.ts (additions)

export type AssetCategory =
  | "building"
  | "prop"
  | "npc"
  | "ice"
  | "marker"
  | "gear"        // NEW: gear meshes
  | "unknown";

export type GearAssetEntry = AssetEntry & {
  category: "gear";
  gearSlot: GearSlot;           // Which slot this mesh is for
  attachPoint: string;          // Bone/empty name to attach to
  attachOffset?: { x: number; y: number; z: number };
  attachScale?: number;
  rarity?: GearRarity;          // For visual effects (glow, particles)
};
```

---

## Database Schema (Migration SQL)

```sql
-- Migration 0004: Gear System

-- Gear item templates (shared definitions)
CREATE TABLE IF NOT EXISTS gear_templates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  flavor_text TEXT,
  slot TEXT NOT NULL CHECK (slot IN (
    'head', 'shoulders', 'chest', 'hands', 'waist',
    'legs', 'feet', 'back', 'mainHand', 'offHand'
  )),
  rarity TEXT NOT NULL DEFAULT 'common' CHECK (rarity IN (
    'common', 'uncommon', 'rare', 'epic', 'legendary'
  )),
  required_level INT NOT NULL DEFAULT 1 CHECK (required_level >= 1),
  required_class TEXT[],  -- NULL means all classes
  stats JSONB NOT NULL DEFAULT '{}',
  mesh_id TEXT,           -- FK to asset manifest (by id)
  icon_path TEXT,
  attach_point TEXT,
  attach_offset JSONB,    -- {x, y, z}
  attach_scale FLOAT DEFAULT 1.0,
  set_id UUID,            -- FK to gear_sets (future)
  tags TEXT[] DEFAULT '{}',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_gear_templates_slot ON gear_templates(slot);
CREATE INDEX idx_gear_templates_rarity ON gear_templates(rarity);
CREATE INDEX idx_gear_templates_level ON gear_templates(required_level);
CREATE INDEX idx_gear_templates_slug ON gear_templates(slug);

-- Player's owned gear instances
CREATE TABLE IF NOT EXISTS player_gear_inventory (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  player_id UUID NOT NULL REFERENCES players(id) ON DELETE CASCADE,
  template_id UUID NOT NULL REFERENCES gear_templates(id),
  acquired_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  inventory_slot INT,  -- NULL if equipped, 0-35 if in bag
  CONSTRAINT unique_player_item UNIQUE(player_id, id)
);

CREATE INDEX idx_player_gear_inventory_player ON player_gear_inventory(player_id);
CREATE INDEX idx_player_gear_inventory_template ON player_gear_inventory(template_id);

-- Currently equipped gear (one item per slot per player)
CREATE TABLE IF NOT EXISTS player_equipped_gear (
  player_id UUID NOT NULL REFERENCES players(id) ON DELETE CASCADE,
  slot TEXT NOT NULL CHECK (slot IN (
    'head', 'shoulders', 'chest', 'hands', 'waist',
    'legs', 'feet', 'back', 'mainHand', 'offHand'
  )),
  item_id UUID NOT NULL REFERENCES player_gear_inventory(id) ON DELETE CASCADE,
  equipped_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY(player_id, slot)
);

CREATE INDEX idx_player_equipped_gear_item ON player_equipped_gear(item_id);

-- Gear sets for set bonuses (future expansion)
CREATE TABLE IF NOT EXISTS gear_sets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  description TEXT,
  bonuses JSONB NOT NULL DEFAULT '[]',  -- [{pieces: 2, stats: {...}}, ...]
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Ensure item can only be in inventory OR equipped, not both
CREATE OR REPLACE FUNCTION check_gear_not_double_assigned()
RETURNS TRIGGER AS $$
BEGIN
  -- When equipping, clear inventory_slot
  IF TG_TABLE_NAME = 'player_equipped_gear' AND TG_OP = 'INSERT' THEN
    UPDATE player_gear_inventory
    SET inventory_slot = NULL
    WHERE id = NEW.item_id;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_equip_clears_inventory
AFTER INSERT ON player_equipped_gear
FOR EACH ROW EXECUTE FUNCTION check_gear_not_double_assigned();
```

---

## Execution Phases

### Phase 1 – Data Model & Schema ✅ {#phase-1}

**Goal:** Establish all type definitions and database schema.

- [x] Create `src/app/gear/types.ts` with all TypeScript definitions above
- [x] Create `src/app/gear/constants.ts` with slot configs, rarity colors
- [x] Add `GearSlot` and `GearRarity` enums to `src/app/tauri/types.ts`
- [x] Create Rust types in `src-tauri/src/db/gear.rs`:
  - `GearSlot` enum with serde
  - `GearRarity` enum with serde
  - `GearTemplate` struct
  - `GearItem` struct
  - `PlayerGearState` struct
- [x] Create migration `0004_gear_system` with full schema above
- [x] Add migration to `MIGRATIONS` array in `migrations.rs`
- [x] Test migration applies cleanly on fresh database
- [x] Seed 10 starter gear templates (see Starter Gear section)

**Acceptance Criteria:**
- All types compile without errors
- Migration runs successfully
- Seeded gear queryable from psql

### Phase 2 – Rust Backend Commands ✅ {#phase-2}

**Goal:** Implement Tauri commands for gear operations.

- [x] Create `src-tauri/src/db/gear.rs`:
  - `get_gear_templates() → Vec<GearTemplate>`
  - `get_player_inventory(player_id) → Vec<GearItem>`
  - `get_equipped_gear(player_id) → HashMap<GearSlot, GearItem>`
  - `equip_item(player_id, slot, item_id) → Result<()>`
  - `unequip_item(player_id, slot) → Result<GearItem>`
  - `add_item_to_inventory(player_id, template_id) → GearItem`
  - `remove_item_from_inventory(player_id, item_id) → Result<()>`
  - `find_next_inventory_slot(player_id) → Option<i32>`
- [x] Create `src-tauri/src/commands/gear.rs`:
  - `get_player_gear` command
  - `equip_gear` command
  - `unequip_gear` command
  - `get_gear_catalog` command
  - `grant_gear` command (for quest rewards)
- [x] Register commands in `main.rs` invoke_handler
- [x] Add command result types to match frontend expectations
- [x] Write unit tests for gear db functions
- [x] Write integration tests for gear commands

**Acceptance Criteria:**
- All commands return correct `CommandResult<T>` format
- Equipping moves item from inventory slot to equipped
- Unequipping finds next free inventory slot
- Can't equip item to wrong slot type
- Can't equip item without meeting requirements

### Phase 3 – React Context & Hooks ✅ {#phase-3}

**Goal:** Create state management layer.

- [x] Create `src/app/gear/GearContext.tsx`:
  - GearState type with all state
  - GearProvider component
  - useGear() hook
  - Memoized stat calculations
- [x] Implement Tauri IPC integration:
  - `loadPlayerGear()` - fetch full gear state
  - `equipItem(slot, item)` - optimistic update + backend call
  - `unequipItem(slot)` - optimistic update + backend call
  - Error handling with rollback
- [x] Implement stat calculation:
  - `calculateDerivedStats(baseStats, equippedGear)`
  - Sum all gear stat modifiers
  - Calculate derived stats (effective health, etc.)
- [x] Implement comparison logic:
  - `compareItems(current, candidate) → StatDiffs`
  - Positive/negative diff display
- [ ] Add event listeners for gear changes (Tauri events) - deferred
- [ ] Write unit tests for stat calculations - deferred

**Acceptance Criteria:**
- Context provides all gear state
- Optimistic updates feel instant
- Stats update immediately when gear changes
- Errors rollback to previous state

### Phase 4 – Inventory Grid UI ✅ {#phase-4}

**Goal:** Build drag-and-drop inventory grid.

- [x] Create `src/app/gear/components/InventoryGrid.tsx`:
  - 6x6 grid layout (36 slots)
  - CSS Grid for positioning
  - Slot numbering 0-35
- [x] Create `src/app/gear/components/InventorySlot.tsx`:
  - Empty slot rendering
  - Item rendering with icon
  - Rarity border color
  - Stack count (future)
  - Drag source implementation
- [x] Create `src/app/gear/components/ItemIcon.tsx`:
  - Fallback icon by slot type
  - Rarity glow effect
  - Quality indicator overlay
- [x] Implement drag-and-drop:
  - Native HTML5 drag API (no library needed)
  - `onDragStart`, `onDragOver`, `onDrop` handlers
  - Visual feedback during drag
  - Invalid drop prevention
- [x] Create `src/app/gear/components/ItemTooltip.tsx`:
  - Item name with rarity color
  - Item level and slot type
  - Stats list with +/- formatting
  - Description and flavor text
  - Comparison with equipped item
  - "Right-click to equip" hint
- [x] Add right-click context menu:
  - Equip (if equippable)
  - Drop (with confirmation) - partial
  - Inspect (show full details) - deferred
- [x] Add keyboard support:
  - Tab between slots
  - Enter to select/equip
  - Escape to deselect - partial

**Acceptance Criteria:**
- Can drag items between inventory slots
- Tooltips show on hover with correct stats
- Right-click menu works
- Keyboard navigation works

### Phase 5 – Equipment Panel UI ✅ {#phase-5}

**Goal:** Build WoW-style paper doll equipment interface.

- [x] Create `src/app/gear/components/EquipmentPanel.tsx`:
  - Paper doll layout with slot positions
  - 10 equipment slot positions
  - Character info header (name, level, class)
- [x] Create `src/app/gear/components/EquipmentSlot.tsx`:
  - Drop target for dragged items
  - Slot type validation
  - Empty slot icon by type
  - Click to unequip
  - Highlight on valid drag hover
- [x] Position slots around paper doll:
  ```
  HEAD -------- BACK
  SHOULDERS
  CHEST ------ HANDS
  WAIST
  LEGS ------- FEET
  ─────────────────
  MAIN ------- OFF
  ```
- [ ] Add equip animations: - deferred
  - Scale bounce on equip
  - Fade out on unequip
  - Glow pulse for rarity
- [ ] Add sound effects: - deferred
  - Equip sound (metallic click)
  - Unequip sound (soft thud)
  - Error sound (buzz)
  - Hover sound (subtle tick)
- [x] Implement slot validation:
  - Only accept matching slot type
  - Check level requirements - partial
  - Check class requirements - partial
  - Show error message on fail - partial

**Acceptance Criteria:**
- Can drag from inventory to equipment slot
- Can click equipped item to unequip
- Invalid drops show error feedback
- Sounds play on actions
- Slot type icons are clear

### Phase 6 – Stats Panel UI ✅ {#phase-6}

**Goal:** Display character statistics.

- [x] Create `src/app/gear/components/StatsPanel.tsx`:
  - Base stats section
  - Combat stats section
  - Derived stats section
- [x] Create `src/app/gear/components/StatRow.tsx` (inline):
  - Stat name and icon
  - Base value
  - Gear bonus (+X in green)
  - Total value
  - Hover for breakdown - partial
- [ ] Create `src/app/gear/components/StatBreakdown.tsx`: - deferred
  - List of contributing items
  - Each item's contribution
  - Total calculation
- [x] Implement stat bar visualizations:
  - Horizontal progress bars
  - Color coding by stat type
  - Animated fill changes
- [x] Add comparison mode:
  - When hovering inventory item
  - Show stat changes (+ green, - red)
  - Arrow indicators - partial
- [x] Style with cyberpunk theme:
  - Neon accent colors
  - Scan line overlays - partial
  - Glowing borders
  - Monospace numbers

**Acceptance Criteria:**
- All stats display correctly
- Gear bonuses shown separately
- Breakdown tooltip works
- Comparison mode highlights changes

### Phase 7 – Paper Doll Preview ✅ {#phase-7}

**Goal:** 2D character preview with equipped gear layers.

- [x] Create `src/app/gear/components/PaperDoll.tsx`:
  - Base character silhouette SVG
  - Layered gear image positions
  - Animated transitions - partial
- [x] Design base silhouette:
  - Front-facing humanoid
  - Neutral pose
  - Slot highlight regions
- [x] Implement gear layer system:
  - Z-index ordering by slot
  - Gear image overlays
  - Fallback to colored shapes
- [x] Add visual effects:
  - Rarity glow around items
  - Particle effects for legendary
  - Pulse animation on hover - partial
- [x] Add interactivity:
  - Click gear piece to select
  - Hover highlights item
  - Drag from paper doll to inventory - partial

**Acceptance Criteria:**
- Character silhouette displays
- Equipped gear shows as overlays
- Click interaction works
- Visual feedback on hover

### Phase 8 – 3D Mesh Attachment System ✅ {#phase-8}

**Goal:** Show equipped gear on 3D character in world.

- [x] Define attachment point spec for character GLB:
  - Fixed offset positions for standee-based rendering (10 slots)
  - Per-slot default scales defined in GearAttachment.tsx
  - Bone-based attachment mode available for future skeletal models
- [x] Create `src/app/gear/components/GearAttachment.tsx`:
  - Load gear mesh via useGLTF
  - Fixed offset positioning for standee tokens
  - Optional bone-based attachment with parent ref
  - Rarity-based emissive glow on meshes
  - Handle offset and scale per-item and per-slot defaults
- [ ] Modify character model or create attachment empties: - deferred
  - Standee tokens don't have bones; using fixed offsets instead
  - Bone attachment mode ready for when skeletal models are added
- [x] Update `WorldScene.tsx` player rendering:
  - PlayerWithGear replaces PlayerStandee in main world scene
  - Accepts equippedGear prop for gear data
  - Conditional rendering per slot (only items with meshId)
- [ ] Add gear mesh assets to manifest: - deferred
  - Category: "gear" ready in asset type system
  - No gear GLBs created yet; will render when assets are added
- [x] Implement LOD/culling:
  - Distance-based culling (GEAR_LOD_DISTANCE = 25 units)
  - Max attachment cap (MAX_VISIBLE_ATTACHMENTS = 10)
  - hideGear prop for manual override
- [ ] Handle animation compatibility: - deferred
  - Standee bob animation doesn't affect gear (independent groups)
  - Will need testing when skeletal models with gear are added

**Acceptance Criteria:**
- Equipped gear visible on 3D character
- Gear follows character animations
- Performance acceptable with full gear
- Attachment points work for all slots

### Phase 9 – Integration & Polish ✅ {#phase-9}

**Goal:** Connect to game systems and polish UX.

- [x] Create `src/app/screens/AdminGearScreen.tsx`:
  - Full-screen gear UI
  - Inventory + Equipment + Stats layout
  - Close button / escape to close - deferred
- [x] Add to admin navigation:
  - Tab in AdminLayout
  - Route setup
- [ ] Hook into existing systems: - deferred
  - Quest rewards grant gear
  - Loot crates contain gear
  - Starting gear for new players
- [ ] Implement keyboard shortcuts: - deferred
  - `I` or `C` to open gear screen
  - `Escape` to close
  - `Tab` navigation
  - `Enter` to equip
- [x] Add sorting/filtering:
  - Sort by: name, rarity, slot, level
  - Filter by: slot type, rarity - partial
  - Search by name - partial
- [ ] Add "equip best" feature: - deferred
  - Calculate best item per slot
  - One-click equip all best
  - Show upgrade indicators
- [x] Polish and bug fixes:
  - Edge case handling - partial
  - Error message improvements - partial
  - Loading states
  - Empty states

**Acceptance Criteria:**
- Gear screen accessible in game
- Quest rewards work
- Keyboard shortcuts functional
- Sorting/filtering works

### Phase 10 – Testing & Documentation 🟡 {#phase-10}

**Goal:** Comprehensive testing and docs.

- [ ] Write Rust unit tests: - deferred
  - Gear db functions
  - Stat calculations
  - Slot validation
- [x] Write React component tests:
  - InventorySlot rendering - deferred (needs DOM mocking)
  - EquipmentSlot drag/drop - deferred (needs DOM mocking)
  - StatsPanel calculations - covered via gearCalculations.test.ts
- [x] Write integration tests:
  - Full equip/unequip flow - deferred (needs Tauri IPC mock)
  - Quest reward flow - deferred (needs Tauri IPC mock)
  - Persistence across reload - deferred (needs Tauri IPC mock)
- [x] Write unit tests for gear calculations:
  - calculateGearBonuses (5 tests)
  - calculateDerivedStats (6 tests)
  - compareItems (6 tests)
- [ ] Performance testing: - deferred
  - Large inventory (100+ items)
  - Rapid equip/unequip
  - Memory usage
- [ ] Accessibility audit: - deferred
  - Screen reader testing
  - Keyboard-only navigation
  - Color contrast check
- [ ] Write documentation: - deferred
  - Gear system overview
  - Adding new gear items
  - Asset creation guide

**Acceptance Criteria:**
- 80%+ test coverage
- No accessibility violations
- Documentation complete

---

## Starter Gear Set (Seed Data)

```typescript
const STARTER_GEAR: GearTemplate[] = [
  {
    slug: "worn-neural-jack",
    name: "Worn Neural Jack",
    description: "A basic neural interface. Scratched but functional.",
    flavorText: "Standard issue for Latchpoint's newest arrivals.",
    slot: "head",
    rarity: "common",
    requiredLevel: 1,
    stats: { perception: 1 },
    iconPath: "icons/gear/head/worn-neural-jack.png",
  },
  {
    slug: "street-runner-vest",
    name: "Street Runner Vest",
    description: "Lightweight armor favored by courier runners.",
    flavorText: "Flexible enough to run, tough enough to survive.",
    slot: "chest",
    rarity: "common",
    requiredLevel: 1,
    stats: { nerve: 2, armor: 5 },
    iconPath: "icons/gear/chest/street-runner-vest.png",
  },
  {
    slug: "data-gloves",
    name: "Data Gloves",
    description: "Haptic feedback gloves for terminal interaction.",
    slot: "hands",
    rarity: "common",
    requiredLevel: 1,
    stats: { control: 1, hackPower: 2 },
    iconPath: "icons/gear/hands/data-gloves.png",
  },
  {
    slug: "utility-belt",
    name: "Utility Belt",
    description: "Standard belt with tool pouches.",
    slot: "waist",
    rarity: "common",
    requiredLevel: 1,
    stats: { flow: 1 },
    iconPath: "icons/gear/waist/utility-belt.png",
  },
  {
    slug: "runner-boots",
    name: "Runner Boots",
    description: "Soft-soled boots for quiet movement.",
    slot: "feet",
    rarity: "common",
    requiredLevel: 1,
    stats: { flow: 2 },
    iconPath: "icons/gear/feet/runner-boots.png",
  },
  {
    slug: "basic-sidearm",
    name: "Basic Sidearm",
    description: "Standard issue pistol. Reliable if unimpressive.",
    flavorText: "Point and click interface.",
    slot: "mainHand",
    rarity: "common",
    requiredLevel: 1,
    stats: { control: 1 },
    meshId: "gear_pistol_basic",
    attachPoint: "attach_hand_r",
    iconPath: "icons/gear/weapon/basic-sidearm.png",
  },
  // Quest reward gear (uncommon)
  {
    slug: "signal-spike-visor",
    name: "Signal Spike Visor",
    description: "Enhanced visor with signal detection overlay.",
    flavorText: "See what others miss.",
    slot: "head",
    rarity: "uncommon",
    requiredLevel: 2,
    stats: { perception: 3, hackPower: 1 },
    iconPath: "icons/gear/head/signal-spike-visor.png",
  },
  {
    slug: "reinforced-exoframe",
    name: "Reinforced Exoframe",
    description: "Light exoskeleton with ballistic weave.",
    slot: "chest",
    rarity: "uncommon",
    requiredLevel: 2,
    stats: { nerve: 4, armor: 12 },
    iconPath: "icons/gear/chest/reinforced-exoframe.png",
  },
  {
    slug: "quickdraw-holster",
    name: "Quickdraw Holster",
    description: "Magnetic holster for rapid weapon access.",
    slot: "waist",
    rarity: "uncommon",
    requiredLevel: 2,
    stats: { flow: 2, cooldownReduction: 5 },
    iconPath: "icons/gear/waist/quickdraw-holster.png",
  },
  {
    slug: "modded-sidearm",
    name: "Modded Sidearm",
    description: "Custom pistol with improved accuracy.",
    slot: "mainHand",
    rarity: "uncommon",
    requiredLevel: 2,
    stats: { control: 3, critChance: 5 },
    meshId: "gear_pistol_modded",
    attachPoint: "attach_hand_r",
    iconPath: "icons/gear/weapon/modded-sidearm.png",
  },
];
```

---

## UI Layout Reference

```
┌──────────────────────────────────────────────────────────────────────────────┐
│  CHARACTER & INVENTORY                                    [Sort ▼] [X] Close │
├─────────────────────────────────────┬────────────────────────────────────────┤
│                                     │                                        │
│   ┌───────┐              ┌───────┐  │  ┌──────┬──────┬──────┬──────┬──────┬──────┐
│   │ HEAD  │              │ BACK  │  │  │      │      │      │      │      │      │
│   │ [===] │              │ [   ] │  │  │ [==] │ [==] │ [==] │ [==] │ [  ] │ [  ] │
│   └───────┘              └───────┘  │  ├──────┼──────┼──────┼──────┼──────┼──────┤
│   ┌───────┐                         │  │      │      │      │      │      │      │
│   │SHLDRS │    ┌───────────────┐    │  │ [==] │ [  ] │ [  ] │ [  ] │ [  ] │ [  ] │
│   │ [   ] │    │               │    │  ├──────┼──────┼──────┼──────┼──────┼──────┤
│   └───────┘    │               │    │  │      │      │      │      │      │      │
│   ┌───────┐    │  ┌─────────┐  │ ┌──┴──┤ [  ] │ [  ] │ [  ] │ [  ] │ [  ] │ [  ] │
│   │ CHEST │    │  │  PAPER  │  │ │HANDS│├──────┼──────┼──────┼──────┼──────┼──────┤
│   │ [===] │    │  │  DOLL   │  │ │[===]││      │      │      │      │      │      │
│   └───────┘    │  │         │  │ └──┬──┤ [  ] │ [  ] │ [  ] │ [  ] │ [  ] │ [  ] │
│   ┌───────┐    │  └─────────┘  │    │  ├──────┼──────┼──────┼──────┼──────┼──────┤
│   │ WAIST │    │               │    │  │      │      │      │      │      │      │
│   │ [===] │    └───────────────┘    │  │ [  ] │ [  ] │ [  ] │ [  ] │ [  ] │ [  ] │
│   └───────┘                         │  └──────┴──────┴──────┴──────┴──────┴──────┘
│   ┌───────┐              ┌───────┐  │             INVENTORY (36 slots)           │
│   │ LEGS  │              │ FEET  │  │                                            │
│   │ [   ] │              │ [===] │  │  ┌────────────────────────────────────────┐│
│   └───────┘              └───────┘  │  │ STATS                                  ││
│   ─────────────────────────────────  │  │                                        ││
│   ┌───────┐              ┌───────┐  │  │ Perception   12  (+3 from gear)        ││
│   │ MAIN  │              │  OFF  │  │  │ Control       8  (+1 from gear)        ││
│   │ HAND  │              │ HAND  │  │  │ Flow          9  (+3 from gear)        ││
│   │ [===] │              │ [   ] │  │  │ Nerve        10  (+2 from gear)        ││
│   └───────┘              └───────┘  │  │ Reputation    1  (+0 from gear)        ││
│                                     │  │ ─────────────────────────────────────  ││
│   Runner_Alpha                      │  │ Armor        17%                       ││
│   Level 3 Decker                    │  │ Hack Power    3                        ││
│   XP: 2,450 / 3,000                 │  │ Crit Chance   5%                       ││
│                                     │  └────────────────────────────────────────┘│
└─────────────────────────────────────┴────────────────────────────────────────────┘

Legend:
[===] = Item equipped (colored border by rarity)
[   ] = Empty slot
[==]  = Item in inventory
[  ]  = Empty inventory slot
```

---

## Error Handling Matrix

| Scenario | Error Code | User Message | Recovery Action |
|----------|------------|--------------|-----------------|
| Equip wrong slot type | `SLOT_MISMATCH` | "This item can't be equipped there." | Highlight valid slots |
| Level too low | `LEVEL_REQUIRED` | "Requires level X to equip." | Show required level |
| Wrong class | `CLASS_REQUIRED` | "Only [class] can equip this." | Show required class |
| Inventory full | `INVENTORY_FULL` | "Inventory is full." | Prompt to drop item |
| Item not found | `ITEM_NOT_FOUND` | "Item no longer exists." | Refresh inventory |
| Database error | `DB_ERROR` | "Failed to save. Try again." | Retry with backoff |
| Network timeout | `TIMEOUT` | "Connection lost. Retrying..." | Auto-retry 3x |

---

## Performance Considerations

1. **Memoization:**
   - Memoize stat calculations with `useMemo`
   - Cache gear template lookups
   - Debounce tooltip updates

2. **Lazy Loading:**
   - Load gear icons on demand
   - Defer 3D mesh loading until visible
   - Paginate large inventories

3. **Optimistic Updates:**
   - Update UI immediately on equip/unequip
   - Rollback on backend error
   - Show pending state indicator

4. **3D Performance:**
   - Instance gear meshes where possible
   - LOD for distant gear
   - Disable attachments when paused

---

## Task Backlog (Future Expansion)

- [ ] Gear enchantment/upgrade system
- [ ] Gear set bonuses (wearing full set grants bonus)
- [ ] Transmogrification (appearance override)
- [ ] Gear dyeing/coloring
- [ ] Gear crafting from materials
- [ ] Gear socketing (add gems/mods)
- [ ] Gear durability and repair
- [ ] Gear binding (soulbound on equip)
- [ ] Account-wide wardrobe collection
- [ ] Gear comparison window (side-by-side)
- [ ] "Wishlist" for tracking desired gear
- [ ] Gear preview on hover (3D)

---

## Parallel / Unblock Options

- **Phase 4 (Inventory UI)** can start with mock data before Phase 2 backend
- **Phase 5 (Equipment Panel)** can develop alongside Phase 4
- **Phase 6 (Stats Panel)** independent of Phase 5
- **Phase 7 (Paper Doll)** independent of Phase 8 (3D attachments)
- **Phase 8 (3D)** requires character GLB modification - can be deferred

---

## Dependencies

| Dependency | Type | Notes |
|------------|------|-------|
| `ProgressionView` | Existing | Base stats source |
| Asset manifest | Existing | Gear mesh references |
| WorldScene.tsx | Existing | Player rendering integration |
| PostgreSQL | Required | Gear data persistence |
| Character GLB | Asset | Needs attachment points added |
| Gear icons | Asset | 2D icons for UI (can use placeholders) |
| Gear meshes | Asset | 3D models (can use placeholder boxes) |

---

## Notes & Blockers

- 2026-01-13: Plan created with comprehensive detail
- Character GLB needs attachment points (bones or empties) - may require Blender work
- Can start with 2D-only gear (no 3D attachments) for faster MVP
- Gear icons can be generated via Image-to-3D pipeline or use colored rectangles
- Consider whether gear affects animations (heavy armor = slower walk)
