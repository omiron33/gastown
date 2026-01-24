// src/app/cards/types.ts
// Core type definitions for the Card Hunter-style deckbuilding system

// ============================================================================
// Card Type Taxonomy
// ============================================================================

/** Card types with cyberpunk naming */
export const CARD_TYPES = [
  "traverse",  // Movement - Blue
  "strike",    // Attack - Red
  "deflect",   // Block - Green
  "plating",   // Armor - Gray
  "hack",      // Debuff - Purple
  "tech",      // Summon - Orange
  "neural",    // Buff - Yellow
] as const;

export type CardType = (typeof CARD_TYPES)[number];

/** Card type display info */
export const CARD_TYPE_INFO: Record<CardType, {
  displayName: string;
  color: string;
  description: string;
}> = {
  traverse: {
    displayName: "TRAVERSE",
    color: "#3498db", // Blue
    description: "Movement cards - Walk, Dash, Blink",
  },
  strike: {
    displayName: "STRIKE",
    color: "#e74c3c", // Red
    description: "Attack cards - Melee, Ranged, AOE",
  },
  deflect: {
    displayName: "DEFLECT",
    color: "#2ecc71", // Green
    description: "Block cards - Reactive defense",
  },
  plating: {
    displayName: "PLATING",
    color: "#95a5a6", // Gray
    description: "Armor cards - Passive damage reduction",
  },
  hack: {
    displayName: "HACK",
    color: "#9b59b6", // Purple
    description: "Debuff cards - Disable, slow, weaken",
  },
  tech: {
    displayName: "TECH",
    color: "#e67e22", // Orange
    description: "Summon cards - Gadgets, drones, turrets",
  },
  neural: {
    displayName: "NEURAL",
    color: "#f1c40f", // Yellow
    description: "Buff cards - Boost stats, grant abilities",
  },
};

// ============================================================================
// Card Rarity
// ============================================================================

export const CARD_RARITIES = [
  "common",
  "uncommon",
  "rare",
  "epic",
  "legendary",
] as const;

export type CardRarity = (typeof CARD_RARITIES)[number];

/** Rarity display info */
export const CARD_RARITY_INFO: Record<CardRarity, {
  displayName: string;
  color: string;
  glowIntensity: number;
}> = {
  common: {
    displayName: "Common",
    color: "#b0b0b0",
    glowIntensity: 0,
  },
  uncommon: {
    displayName: "Uncommon",
    color: "#1eff00",
    glowIntensity: 0.2,
  },
  rare: {
    displayName: "Rare",
    color: "#0070dd",
    glowIntensity: 0.4,
  },
  epic: {
    displayName: "Epic",
    color: "#a335ee",
    glowIntensity: 0.6,
  },
  legendary: {
    displayName: "Legendary",
    color: "#ff8000",
    glowIntensity: 0.8,
  },
};

// ============================================================================
// Card Targeting
// ============================================================================

export const TARGET_TYPES = [
  "none",       // No targeting (self-buff, passive)
  "self",       // Target self only
  "ally",       // Target friendly unit
  "enemy",      // Target enemy unit
  "hex",        // Target hex (for movement, AOE center)
  "direction",  // Target hex direction (cone attacks)
] as const;

export type TargetType = (typeof TARGET_TYPES)[number];

/** Targeting requirements for a card */
export type CardTargeting = {
  type: TargetType;
  range?: number;        // Max range in hexes (for ranged)
  minRange?: number;     // Min range in hexes (can't target adjacent)
  aoeRadius?: number;    // AOE radius (for splash damage)
  requiresLOS?: boolean; // Requires line of sight
};

// ============================================================================
// Card Effects
// ============================================================================

/** Base effect with common properties */
type BaseEffect = {
  id: string;
  description: string;
};

/** Move effect - TRAVERSE cards */
export type MoveEffect = BaseEffect & {
  type: "move";
  distance: number;      // Max hexes to move
  canDash?: boolean;     // Ignore difficult terrain
  teleport?: boolean;    // Blink (ignore obstacles)
};

/** Damage effect - STRIKE cards */
export type DamageEffect = BaseEffect & {
  type: "damage";
  amount: number;        // Base damage
  damageType: "physical" | "energy" | "neural" | "viral";
  piercing?: number;     // Ignore N armor
  aoe?: boolean;         // Hits all in area
};

/** Block effect - DEFLECT cards */
export type BlockEffect = BaseEffect & {
  type: "block";
  chance: number;        // Block chance % (0-100)
  damageReduction?: number; // If partial block
  canBlockRanged?: boolean;
  canBlockMelee?: boolean;
};

/** Armor effect - PLATING cards */
export type ArmorEffect = BaseEffect & {
  type: "armor";
  amount: number;        // Damage reduction
  duration?: number;     // Turns (undefined = until removed)
};

/** Status effect - HACK cards (debuffs) */
export type StatusEffect = BaseEffect & {
  type: "status";
  statusId: string;      // Reference to status type
  duration: number;      // Turns
  stacks?: number;       // Stack count
  isDebuff: boolean;
};

/** Summon effect - TECH cards */
export type SummonEffect = BaseEffect & {
  type: "summon";
  summonId: string;      // Reference to summon type
  count: number;         // Number of summons
  duration?: number;     // Turns until despawn
};

/** Buff effect - NEURAL cards */
export type BuffEffect = BaseEffect & {
  type: "buff";
  statMod: Partial<{
    damage: number;
    armor: number;
    moveRange: number;
    attackRange: number;
    blockChance: number;
  }>;
  duration: number;      // Turns
};

/** Draw cards effect */
export type DrawEffect = BaseEffect & {
  type: "draw";
  count: number;         // Cards to draw
};

/** Heal effect */
export type HealEffect = BaseEffect & {
  type: "heal";
  amount: number;        // HP restored
};

/** Push/pull effect */
export type DisplaceEffect = BaseEffect & {
  type: "displace";
  distance: number;      // Hexes to push/pull
  direction: "push" | "pull";
};

/** Union of all card effects */
export type CardEffect =
  | MoveEffect
  | DamageEffect
  | BlockEffect
  | ArmorEffect
  | StatusEffect
  | SummonEffect
  | BuffEffect
  | DrawEffect
  | HealEffect
  | DisplaceEffect;

// ============================================================================
// Card Definition
// ============================================================================

/** Full card definition */
export type Card = {
  /** Unique card ID */
  id: string;

  /** Display name */
  name: string;

  /** Card type (determines color and behavior category) */
  type: CardType;

  /** Rarity (affects visuals and availability) */
  rarity: CardRarity;

  /** Primary value (damage, movement, block %, etc.) */
  value: number;

  /** Targeting requirements */
  targeting: CardTargeting;

  /** Effects applied when card is played */
  effects: CardEffect[];

  /** Flavor text for lore/style */
  flavorText: string;

  /** Path to card art asset */
  artAsset: string;

  /** Keywords for filtering/searching */
  keywords: string[];

  /** Whether this is a reactive card (played on enemy turn) */
  isReactive?: boolean;

  /** Source equipment that provides this card */
  sourceEquipment?: string;
};

// ============================================================================
// Card Instance (Runtime)
// ============================================================================

/** Card instance in hand/deck/discard */
export type CardInstance = {
  /** Unique instance ID (for tracking in hand) */
  instanceId: string;

  /** Reference to card definition */
  cardId: string;

  /** Temporary modifiers */
  modifiers?: {
    damageBonus?: number;
    costReduction?: number;
    rangeBonus?: number;
  };

  /** Whether card is exhausted (can't be used this turn) */
  exhausted?: boolean;
};

// ============================================================================
// Deck & Hand State
// ============================================================================

/** Deck configuration */
export type DeckConfig = {
  /** Minimum deck size */
  minSize: number;
  /** Maximum deck size */
  maxSize: number;
  /** Maximum copies of same card */
  maxCopies: number;
  /** Starting hand size */
  startingHandSize: number;
  /** Cards drawn per round */
  drawPerRound: number;
  /** Hand size to discard to at round end */
  endRoundHandSize: number;
};

/** Default deck configuration */
export const DEFAULT_DECK_CONFIG: DeckConfig = {
  minSize: 12,
  maxSize: 36,
  maxCopies: 3,
  startingHandSize: 4,
  drawPerRound: 2,
  endRoundHandSize: 2,
};

/** Current deck/hand/discard state */
export type DeckState = {
  /** Cards remaining in deck (draw pile) */
  drawPile: CardInstance[];

  /** Cards in hand */
  hand: CardInstance[];

  /** Discarded cards */
  discardPile: CardInstance[];

  /** Exhausted cards (removed from play this combat) */
  exhaustPile: CardInstance[];
};

// ============================================================================
// Helpers
// ============================================================================

/** Get card type color */
export function getCardTypeColor(type: CardType): string {
  return CARD_TYPE_INFO[type].color;
}

/** Get card rarity color */
export function getCardRarityColor(rarity: CardRarity): string {
  return CARD_RARITY_INFO[rarity].color;
}

/** Check if card has a specific effect type */
export function cardHasEffectType(
  card: Card,
  effectType: CardEffect["type"]
): boolean {
  return card.effects.some((e) => e.type === effectType);
}

/** Get primary effect of a card (first effect) */
export function getPrimaryEffect(card: Card): CardEffect | undefined {
  return card.effects[0];
}

/** Generate a unique instance ID */
export function generateInstanceId(): string {
  return `inst_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
}

/** Create a card instance from a card definition */
export function createCardInstance(cardId: string): CardInstance {
  return {
    instanceId: generateInstanceId(),
    cardId,
  };
}
