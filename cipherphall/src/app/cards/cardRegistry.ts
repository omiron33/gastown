// src/app/cards/cardRegistry.ts
// Card database with all card definitions

import type { Card, CardType, CardRarity } from "./types";

// ============================================================================
// Card Registry
// ============================================================================

/** All card definitions indexed by ID */
const CARD_REGISTRY = new Map<string, Card>();

/** Register a card in the registry */
function registerCard(card: Card): void {
  if (CARD_REGISTRY.has(card.id)) {
    console.warn(`[CardRegistry] Duplicate card ID: ${card.id}`);
  }
  CARD_REGISTRY.set(card.id, card);
}

/** Get a card by ID */
export function getCard(id: string): Card | undefined {
  return CARD_REGISTRY.get(id);
}

/** Get all cards */
export function getAllCards(): Card[] {
  return Array.from(CARD_REGISTRY.values());
}

/** Get cards by type */
export function getCardsByType(type: CardType): Card[] {
  return getAllCards().filter((c) => c.type === type);
}

/** Get cards by rarity */
export function getCardsByRarity(rarity: CardRarity): Card[] {
  return getAllCards().filter((c) => c.rarity === rarity);
}

/** Get cards that match all keywords */
export function getCardsByKeywords(keywords: string[]): Card[] {
  return getAllCards().filter((c) =>
    keywords.every((kw) => c.keywords.includes(kw))
  );
}

// ============================================================================
// TRAVERSE Cards (Movement - Blue)
// ============================================================================

registerCard({
  id: "traverse_walk",
  name: "Walk",
  type: "traverse",
  rarity: "common",
  value: 2,
  targeting: { type: "hex", range: 2 },
  effects: [
    {
      id: "move_walk",
      type: "move",
      description: "Move up to 2 hexes",
      distance: 2,
    },
  ],
  flavorText: "One step at a time.",
  artAsset: "cards/traverse/walk.png",
  keywords: ["movement", "basic"],
});

registerCard({
  id: "traverse_dash",
  name: "Dash",
  type: "traverse",
  rarity: "uncommon",
  value: 4,
  targeting: { type: "hex", range: 4 },
  effects: [
    {
      id: "move_dash",
      type: "move",
      description: "Move up to 4 hexes, ignoring difficult terrain",
      distance: 4,
      canDash: true,
    },
  ],
  flavorText: "Speed is survival in the sprawl.",
  artAsset: "cards/traverse/dash.png",
  keywords: ["movement", "speed"],
});

registerCard({
  id: "traverse_blink",
  name: "Blink",
  type: "traverse",
  rarity: "rare",
  value: 3,
  targeting: { type: "hex", range: 3, requiresLOS: true },
  effects: [
    {
      id: "move_blink",
      type: "move",
      description: "Teleport up to 3 hexes (requires line of sight)",
      distance: 3,
      teleport: true,
    },
  ],
  flavorText: "Neural lag compensated. Perception updated.",
  artAsset: "cards/traverse/blink.png",
  keywords: ["movement", "teleport"],
});

registerCard({
  id: "traverse_sidestep",
  name: "Sidestep",
  type: "traverse",
  rarity: "common",
  value: 1,
  targeting: { type: "hex", range: 1 },
  effects: [
    {
      id: "move_sidestep",
      type: "move",
      description: "Move 1 hex",
      distance: 1,
    },
  ],
  flavorText: "A small step can make all the difference.",
  artAsset: "cards/traverse/sidestep.png",
  keywords: ["movement", "basic", "quick"],
});

// ============================================================================
// STRIKE Cards (Attack - Red)
// ============================================================================

registerCard({
  id: "strike_punch",
  name: "Quick Strike",
  type: "strike",
  rarity: "common",
  value: 3,
  targeting: { type: "enemy", range: 1, requiresLOS: true },
  effects: [
    {
      id: "damage_punch",
      type: "damage",
      description: "Deal 3 physical damage",
      amount: 3,
      damageType: "physical",
    },
  ],
  flavorText: "Street rules: hit first, hit hard.",
  artAsset: "cards/strike/punch.png",
  keywords: ["attack", "melee", "basic"],
});

registerCard({
  id: "strike_slash",
  name: "Mono-Edge Slash",
  type: "strike",
  rarity: "uncommon",
  value: 5,
  targeting: { type: "enemy", range: 1, requiresLOS: true },
  effects: [
    {
      id: "damage_slash",
      type: "damage",
      description: "Deal 5 physical damage, piercing 2",
      amount: 5,
      damageType: "physical",
      piercing: 2,
    },
  ],
  flavorText: "Molecular edge. Corporate issue.",
  artAsset: "cards/strike/slash.png",
  keywords: ["attack", "melee", "piercing"],
});

registerCard({
  id: "strike_burst",
  name: "Burst Fire",
  type: "strike",
  rarity: "common",
  value: 4,
  targeting: { type: "enemy", range: 4, requiresLOS: true },
  effects: [
    {
      id: "damage_burst",
      type: "damage",
      description: "Deal 4 physical damage at range",
      amount: 4,
      damageType: "physical",
    },
  ],
  flavorText: "Three-round solution.",
  artAsset: "cards/strike/burst.png",
  keywords: ["attack", "ranged", "basic"],
});

registerCard({
  id: "strike_plasma",
  name: "Plasma Bolt",
  type: "strike",
  rarity: "rare",
  value: 7,
  targeting: { type: "enemy", range: 5, requiresLOS: true },
  effects: [
    {
      id: "damage_plasma",
      type: "damage",
      description: "Deal 7 energy damage, piercing 3",
      amount: 7,
      damageType: "energy",
      piercing: 3,
    },
  ],
  flavorText: "Superheated hydrogen. Very illegal.",
  artAsset: "cards/strike/plasma.png",
  keywords: ["attack", "ranged", "energy", "piercing"],
});

registerCard({
  id: "strike_frag",
  name: "Frag Grenade",
  type: "strike",
  rarity: "uncommon",
  value: 4,
  targeting: { type: "hex", range: 4, aoeRadius: 1, requiresLOS: true },
  effects: [
    {
      id: "damage_frag",
      type: "damage",
      description: "Deal 4 physical damage in radius 1",
      amount: 4,
      damageType: "physical",
      aoe: true,
    },
  ],
  flavorText: "Fire in the hole!",
  artAsset: "cards/strike/frag.png",
  keywords: ["attack", "ranged", "aoe", "explosive"],
});

// ============================================================================
// DEFLECT Cards (Block - Green)
// ============================================================================

registerCard({
  id: "deflect_parry",
  name: "Parry",
  type: "deflect",
  rarity: "common",
  value: 50,
  targeting: { type: "self" },
  effects: [
    {
      id: "block_parry",
      type: "block",
      description: "50% chance to block melee attack",
      chance: 50,
      canBlockMelee: true,
      canBlockRanged: false,
    },
  ],
  flavorText: "Reflexes like chrome.",
  artAsset: "cards/deflect/parry.png",
  keywords: ["defense", "block", "melee"],
  isReactive: true,
});

registerCard({
  id: "deflect_dodge",
  name: "Dodge Roll",
  type: "deflect",
  rarity: "uncommon",
  value: 40,
  targeting: { type: "self" },
  effects: [
    {
      id: "block_dodge",
      type: "block",
      description: "40% chance to dodge any attack, move 1 hex",
      chance: 40,
      canBlockMelee: true,
      canBlockRanged: true,
    },
    {
      id: "move_dodge",
      type: "move",
      description: "Move 1 hex after dodging",
      distance: 1,
    },
  ],
  flavorText: "Not where you expected.",
  artAsset: "cards/deflect/dodge.png",
  keywords: ["defense", "block", "movement"],
  isReactive: true,
});

registerCard({
  id: "deflect_shield",
  name: "Kinetic Shield",
  type: "deflect",
  rarity: "rare",
  value: 70,
  targeting: { type: "self" },
  effects: [
    {
      id: "block_shield",
      type: "block",
      description: "70% chance to block ranged attack",
      chance: 70,
      canBlockMelee: false,
      canBlockRanged: true,
    },
  ],
  flavorText: "Hardlight barrier deployed.",
  artAsset: "cards/deflect/shield.png",
  keywords: ["defense", "block", "ranged", "tech"],
  isReactive: true,
});

// ============================================================================
// PLATING Cards (Armor - Gray)
// ============================================================================

registerCard({
  id: "plating_reinforced",
  name: "Reinforced Plating",
  type: "plating",
  rarity: "common",
  value: 2,
  targeting: { type: "self" },
  effects: [
    {
      id: "armor_reinforced",
      type: "armor",
      description: "Reduce incoming damage by 2 (permanent)",
      amount: 2,
    },
  ],
  flavorText: "Standard issue. Better than nothing.",
  artAsset: "cards/plating/reinforced.png",
  keywords: ["defense", "armor", "passive"],
});

registerCard({
  id: "plating_ablative",
  name: "Ablative Coating",
  type: "plating",
  rarity: "uncommon",
  value: 4,
  targeting: { type: "self" },
  effects: [
    {
      id: "armor_ablative",
      type: "armor",
      description: "Reduce incoming damage by 4 for 2 turns",
      amount: 4,
      duration: 2,
    },
  ],
  flavorText: "Burns away so you don't.",
  artAsset: "cards/plating/ablative.png",
  keywords: ["defense", "armor", "temporary"],
});

registerCard({
  id: "plating_hardsuit",
  name: "Hardsuit Protocol",
  type: "plating",
  rarity: "epic",
  value: 6,
  targeting: { type: "self" },
  effects: [
    {
      id: "armor_hardsuit",
      type: "armor",
      description: "Reduce incoming damage by 6 for 3 turns",
      amount: 6,
      duration: 3,
    },
  ],
  flavorText: "Full exo-frame lockdown initiated.",
  artAsset: "cards/plating/hardsuit.png",
  keywords: ["defense", "armor", "heavy"],
});

// ============================================================================
// HACK Cards (Debuff - Purple)
// ============================================================================

registerCard({
  id: "hack_disrupt",
  name: "System Disrupt",
  type: "hack",
  rarity: "common",
  value: 2,
  targeting: { type: "enemy", range: 4, requiresLOS: true },
  effects: [
    {
      id: "status_disrupt",
      type: "status",
      description: "Target loses 1 action next turn",
      statusId: "disrupted",
      duration: 1,
      isDebuff: true,
    },
  ],
  flavorText: "Buffer overflow detected.",
  artAsset: "cards/hack/disrupt.png",
  keywords: ["debuff", "disable"],
});

registerCard({
  id: "hack_slow",
  name: "Lag Spike",
  type: "hack",
  rarity: "uncommon",
  value: 2,
  targeting: { type: "enemy", range: 5, requiresLOS: true },
  effects: [
    {
      id: "status_slow",
      type: "status",
      description: "Target movement reduced by 2 for 2 turns",
      statusId: "slowed",
      duration: 2,
      isDebuff: true,
    },
  ],
  flavorText: "Latency is a killer.",
  artAsset: "cards/hack/slow.png",
  keywords: ["debuff", "slow"],
});

registerCard({
  id: "hack_expose",
  name: "Firewall Breach",
  type: "hack",
  rarity: "rare",
  value: 3,
  targeting: { type: "enemy", range: 4, requiresLOS: true },
  effects: [
    {
      id: "status_expose",
      type: "status",
      description: "Target takes 50% more damage for 2 turns",
      statusId: "exposed",
      duration: 2,
      isDebuff: true,
    },
  ],
  flavorText: "All security protocols bypassed.",
  artAsset: "cards/hack/expose.png",
  keywords: ["debuff", "vulnerability"],
});

// ============================================================================
// TECH Cards (Summon - Orange)
// ============================================================================

registerCard({
  id: "tech_drone",
  name: "Deploy Recon Drone",
  type: "tech",
  rarity: "uncommon",
  value: 1,
  targeting: { type: "hex", range: 3 },
  effects: [
    {
      id: "summon_drone",
      type: "summon",
      description: "Deploy a recon drone for 3 turns",
      summonId: "recon_drone",
      count: 1,
      duration: 3,
    },
  ],
  flavorText: "Eyes in the sky.",
  artAsset: "cards/tech/drone.png",
  keywords: ["summon", "drone", "scout"],
});

registerCard({
  id: "tech_turret",
  name: "Deploy Sentry",
  type: "tech",
  rarity: "rare",
  value: 1,
  targeting: { type: "hex", range: 2 },
  effects: [
    {
      id: "summon_turret",
      type: "summon",
      description: "Deploy a sentry turret for 4 turns",
      summonId: "sentry_turret",
      count: 1,
      duration: 4,
    },
  ],
  flavorText: "Automated security solution.",
  artAsset: "cards/tech/turret.png",
  keywords: ["summon", "turret", "defense"],
});

registerCard({
  id: "tech_medkit",
  name: "Deploy Medkit",
  type: "tech",
  rarity: "common",
  value: 5,
  targeting: { type: "self" },
  effects: [
    {
      id: "heal_medkit",
      type: "heal",
      description: "Restore 5 HP",
      amount: 5,
    },
  ],
  flavorText: "Street doc special.",
  artAsset: "cards/tech/medkit.png",
  keywords: ["heal", "utility"],
});

// ============================================================================
// NEURAL Cards (Buff - Yellow)
// ============================================================================

registerCard({
  id: "neural_focus",
  name: "Combat Focus",
  type: "neural",
  rarity: "common",
  value: 2,
  targeting: { type: "self" },
  effects: [
    {
      id: "buff_focus",
      type: "buff",
      description: "+2 damage for 2 turns",
      statMod: { damage: 2 },
      duration: 2,
    },
  ],
  flavorText: "Clarity in chaos.",
  artAsset: "cards/neural/focus.png",
  keywords: ["buff", "damage"],
});

registerCard({
  id: "neural_reflex",
  name: "Reflex Boost",
  type: "neural",
  rarity: "uncommon",
  value: 2,
  targeting: { type: "self" },
  effects: [
    {
      id: "buff_reflex",
      type: "buff",
      description: "+2 movement range for 2 turns",
      statMod: { moveRange: 2 },
      duration: 2,
    },
  ],
  flavorText: "Synaptic accelerators online.",
  artAsset: "cards/neural/reflex.png",
  keywords: ["buff", "movement"],
});

registerCard({
  id: "neural_insight",
  name: "Tactical Insight",
  type: "neural",
  rarity: "rare",
  value: 2,
  targeting: { type: "self" },
  effects: [
    {
      id: "draw_insight",
      type: "draw",
      description: "Draw 2 cards",
      count: 2,
    },
  ],
  flavorText: "See the pattern. Exploit the weakness.",
  artAsset: "cards/neural/insight.png",
  keywords: ["utility", "draw"],
});

registerCard({
  id: "neural_overclock",
  name: "Overclock",
  type: "neural",
  rarity: "epic",
  value: 3,
  targeting: { type: "self" },
  effects: [
    {
      id: "buff_overclock",
      type: "buff",
      description: "+3 damage, +1 movement for 1 turn",
      statMod: { damage: 3, moveRange: 1 },
      duration: 1,
    },
  ],
  flavorText: "Push beyond limits. Pay later.",
  artAsset: "cards/neural/overclock.png",
  keywords: ["buff", "damage", "movement", "burst"],
});

// ============================================================================
// Starter Deck Cards
// ============================================================================

/** IDs of cards in the default starting deck */
export const STARTER_DECK_CARD_IDS = [
  // Movement (6)
  "traverse_walk",
  "traverse_walk",
  "traverse_walk",
  "traverse_sidestep",
  "traverse_sidestep",
  "traverse_dash",
  // Attack (4)
  "strike_punch",
  "strike_punch",
  "strike_burst",
  "strike_burst",
  // Defense (4)
  "deflect_parry",
  "deflect_parry",
  "plating_reinforced",
  "plating_reinforced",
  // Utility (2)
  "tech_medkit",
  "neural_focus",
];

/** Get the starter deck card definitions */
export function getStarterDeck(): Card[] {
  return STARTER_DECK_CARD_IDS.map((id) => getCard(id)).filter(
    (c): c is Card => c !== undefined
  );
}

// ============================================================================
// Export Registry Size
// ============================================================================

export function getRegistrySize(): number {
  return CARD_REGISTRY.size;
}

console.log(`[CardRegistry] Initialized with ${getRegistrySize()} cards`);
