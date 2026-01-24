// src/app/cards/deckBuilder.ts
// Build deck from equipped items

import type { Card, DeckConfig, DEFAULT_DECK_CONFIG } from "./types";
import { getCard, STARTER_DECK_CARD_IDS } from "./cardRegistry";

// ============================================================================
// Equipment Slot Types
// ============================================================================

/** Equipment slot identifiers */
export const EQUIPMENT_SLOTS = [
  "weapon",
  "armor",
  "implant",
  "deck",      // Cyberdeck
  "boots",
  "gloves",
  "accessory",
] as const;

export type EquipmentSlot = (typeof EQUIPMENT_SLOTS)[number];

/** Equipment item with card contributions */
export type EquipmentItem = {
  id: string;
  name: string;
  slot: EquipmentSlot;
  rarity: "common" | "uncommon" | "rare" | "epic" | "legendary";
  /** Cards this equipment adds to deck */
  cardIds: string[];
  /** Number of copies of each card */
  cardCopies?: number;
};

// ============================================================================
// Equipment → Cards Mapping
// ============================================================================

/** Equipment registry */
const EQUIPMENT_REGISTRY = new Map<string, EquipmentItem>();

/** Register equipment */
function registerEquipment(item: EquipmentItem): void {
  EQUIPMENT_REGISTRY.set(item.id, item);
}

/** Get equipment by ID */
export function getEquipment(id: string): EquipmentItem | undefined {
  return EQUIPMENT_REGISTRY.get(id);
}

// ============================================================================
// Starter Equipment
// ============================================================================

registerEquipment({
  id: "weapon_basic_pistol",
  name: "Basic Pistol",
  slot: "weapon",
  rarity: "common",
  cardIds: ["strike_burst", "strike_punch"],
  cardCopies: 2,
});

registerEquipment({
  id: "armor_street_vest",
  name: "Street Vest",
  slot: "armor",
  rarity: "common",
  cardIds: ["plating_reinforced", "deflect_parry"],
  cardCopies: 2,
});

registerEquipment({
  id: "boots_runner",
  name: "Runner Boots",
  slot: "boots",
  rarity: "common",
  cardIds: ["traverse_walk", "traverse_sidestep"],
  cardCopies: 2,
});

registerEquipment({
  id: "implant_reflex",
  name: "Reflex Chip",
  slot: "implant",
  rarity: "uncommon",
  cardIds: ["traverse_dash", "deflect_dodge"],
  cardCopies: 1,
});

registerEquipment({
  id: "deck_basic",
  name: "Basic Cyberdeck",
  slot: "deck",
  rarity: "common",
  cardIds: ["neural_focus", "hack_disrupt"],
  cardCopies: 1,
});

registerEquipment({
  id: "gloves_combat",
  name: "Combat Gloves",
  slot: "gloves",
  rarity: "common",
  cardIds: ["strike_slash"],
  cardCopies: 1,
});

registerEquipment({
  id: "accessory_medkit",
  name: "Medkit",
  slot: "accessory",
  rarity: "common",
  cardIds: ["tech_medkit"],
  cardCopies: 2,
});

// ============================================================================
// Deck Building
// ============================================================================

/** Build deck from equipped items */
export function buildDeckFromEquipment(
  equippedIds: string[]
): string[] {
  const cardIds: string[] = [];

  for (const equipId of equippedIds) {
    const equipment = getEquipment(equipId);
    if (!equipment) continue;

    const copies = equipment.cardCopies ?? 1;
    for (const cardId of equipment.cardIds) {
      for (let i = 0; i < copies; i++) {
        cardIds.push(cardId);
      }
    }
  }

  return cardIds;
}

/** Get starter equipment set */
export function getStarterEquipment(): string[] {
  return [
    "weapon_basic_pistol",
    "armor_street_vest",
    "boots_runner",
    "deck_basic",
    "accessory_medkit",
  ];
}

/** Build starter deck from starter equipment */
export function buildStarterDeck(): string[] {
  const equipment = getStarterEquipment();
  const deckFromEquipment = buildDeckFromEquipment(equipment);

  // If deck is too small, pad with starter cards
  if (deckFromEquipment.length < 12) {
    const needed = 12 - deckFromEquipment.length;
    const starterCards = STARTER_DECK_CARD_IDS.slice(0, needed);
    return [...deckFromEquipment, ...starterCards];
  }

  return deckFromEquipment;
}

/** Validate deck meets requirements */
export function validateDeck(
  cardIds: string[],
  config: typeof DEFAULT_DECK_CONFIG
): { valid: boolean; errors: string[] } {
  const errors: string[] = [];

  // Check size
  if (cardIds.length < config.minSize) {
    errors.push(`Deck too small: ${cardIds.length}/${config.minSize} minimum`);
  }
  if (cardIds.length > config.maxSize) {
    errors.push(`Deck too large: ${cardIds.length}/${config.maxSize} maximum`);
  }

  // Check card validity
  for (const cardId of cardIds) {
    if (!getCard(cardId)) {
      errors.push(`Unknown card: ${cardId}`);
    }
  }

  // Check copy limits
  const cardCounts = new Map<string, number>();
  for (const cardId of cardIds) {
    const count = (cardCounts.get(cardId) ?? 0) + 1;
    cardCounts.set(cardId, count);
  }

  for (const [cardId, count] of cardCounts) {
    if (count > config.maxCopies) {
      const card = getCard(cardId);
      errors.push(
        `Too many copies of ${card?.name ?? cardId}: ${count}/${config.maxCopies}`
      );
    }
  }

  return {
    valid: errors.length === 0,
    errors,
  };
}

/** Get deck summary (card counts by type) */
export function getDeckSummary(
  cardIds: string[]
): Record<string, { count: number; cards: Card[] }> {
  const summary: Record<string, { count: number; cards: Card[] }> = {};

  for (const cardId of cardIds) {
    const card = getCard(cardId);
    if (!card) continue;

    if (!summary[card.type]) {
      summary[card.type] = { count: 0, cards: [] };
    }

    summary[card.type].count++;
    if (!summary[card.type].cards.find((c) => c.id === card.id)) {
      summary[card.type].cards.push(card);
    }
  }

  return summary;
}

// ============================================================================
// Equipment Slot Management
// ============================================================================

/** Player's equipped items by slot */
export type EquippedItems = Partial<Record<EquipmentSlot, string>>;

/** Get empty equipped items */
export function createEmptyEquipment(): EquippedItems {
  return {};
}

/** Equip an item */
export function equipItem(
  current: EquippedItems,
  itemId: string
): EquippedItems {
  const item = getEquipment(itemId);
  if (!item) return current;

  return {
    ...current,
    [item.slot]: itemId,
  };
}

/** Unequip from a slot */
export function unequipSlot(
  current: EquippedItems,
  slot: EquipmentSlot
): EquippedItems {
  const { [slot]: _, ...rest } = current;
  return rest;
}

/** Get all equipped item IDs */
export function getEquippedItemIds(equipped: EquippedItems): string[] {
  return Object.values(equipped).filter((id): id is string => !!id);
}

/** Build deck from equipped items object */
export function buildDeckFromEquipped(equipped: EquippedItems): string[] {
  const itemIds = getEquippedItemIds(equipped);
  return buildDeckFromEquipment(itemIds);
}
