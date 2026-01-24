// src/app/combat/cardCombat/enemyDecks.ts
// Enemy deck definitions based on enemy types

import type { EnemyTier, EnemyBehavior } from "../types";
import type { DeckState } from "../../cards/types";
import { createDeckState } from "../../cards/handManager";

// ============================================================================
// Types
// ============================================================================

export type EnemyDeckTemplate = {
  id: string;
  name: string;
  tier: EnemyTier;
  behavior: EnemyBehavior;
  cardIds: string[];
};

// ============================================================================
// Deck Templates
// ============================================================================

/** Grunt enemy decks (basic, few cards) */
const GRUNT_DECKS: Record<string, EnemyDeckTemplate> = {
  grunt_melee: {
    id: "grunt_melee",
    name: "Gang Thug",
    tier: "grunt",
    behavior: "aggressive",
    cardIds: [
      "traverse_walk",
      "traverse_walk",
      "traverse_walk",
      "strike_punch",
      "strike_punch",
      "strike_punch",
      "strike_slash",
      "strike_slash",
    ],
  },

  grunt_ranged: {
    id: "grunt_ranged",
    name: "Street Shooter",
    tier: "grunt",
    behavior: "defensive",
    cardIds: [
      "traverse_walk",
      "traverse_walk",
      "strike_pistol_shot",
      "strike_pistol_shot",
      "strike_pistol_shot",
      "strike_pistol_shot",
      "deflect_dodge",
      "deflect_dodge",
    ],
  },
};

/** Specialist enemy decks (more varied, some utility) */
const SPECIALIST_DECKS: Record<string, EnemyDeckTemplate> = {
  specialist_hacker: {
    id: "specialist_hacker",
    name: "Street Netrunner",
    tier: "specialist",
    behavior: "support",
    cardIds: [
      "traverse_walk",
      "traverse_walk",
      "traverse_dash",
      "strike_neural_spike",
      "strike_neural_spike",
      "hack_slow",
      "hack_slow",
      "hack_disrupt",
      "deflect_firewall",
      "deflect_firewall",
    ],
  },

  specialist_tank: {
    id: "specialist_tank",
    name: "Armored Enforcer",
    tier: "specialist",
    behavior: "aggressive",
    cardIds: [
      "traverse_walk",
      "traverse_walk",
      "traverse_walk",
      "strike_heavy_hit",
      "strike_heavy_hit",
      "strike_heavy_hit",
      "plating_light_armor",
      "plating_light_armor",
      "plating_medium_armor",
      "deflect_brace",
    ],
  },

  specialist_flanker: {
    id: "specialist_flanker",
    name: "Ghost Operative",
    tier: "specialist",
    behavior: "flanker",
    cardIds: [
      "traverse_dash",
      "traverse_dash",
      "traverse_dash",
      "traverse_blink",
      "strike_backstab",
      "strike_backstab",
      "strike_slash",
      "strike_slash",
      "deflect_dodge",
      "hack_blind",
    ],
  },
};

/** Elite enemy decks (strong, varied, dangerous) */
const ELITE_DECKS: Record<string, EnemyDeckTemplate> = {
  elite_cyborg: {
    id: "elite_cyborg",
    name: "Corporate Cyborg",
    tier: "elite",
    behavior: "aggressive",
    cardIds: [
      "traverse_walk",
      "traverse_dash",
      "traverse_dash",
      "strike_cyber_arm",
      "strike_cyber_arm",
      "strike_cyber_arm",
      "strike_overcharge",
      "plating_chrome_plating",
      "plating_chrome_plating",
      "neural_combat_stim",
      "deflect_deflect",
      "deflect_deflect",
    ],
  },

  elite_sniper: {
    id: "elite_sniper",
    name: "Precision Assassin",
    tier: "elite",
    behavior: "sniper",
    cardIds: [
      "traverse_walk",
      "traverse_walk",
      "traverse_reposition",
      "strike_sniper_shot",
      "strike_sniper_shot",
      "strike_sniper_shot",
      "strike_headshot",
      "deflect_evade",
      "deflect_evade",
      "hack_mark_target",
      "neural_focus",
      "neural_focus",
    ],
  },
};

/** Boss enemy decks (large, powerful, unique abilities) */
const BOSS_DECKS: Record<string, EnemyDeckTemplate> = {
  boss_daemon: {
    id: "boss_daemon",
    name: "Rogue Daemon",
    tier: "boss",
    behavior: "berserker",
    cardIds: [
      "traverse_glitch",
      "traverse_glitch",
      "traverse_glitch",
      "traverse_teleport",
      "strike_data_spike",
      "strike_data_spike",
      "strike_data_spike",
      "strike_corruption",
      "strike_corruption",
      "hack_system_crash",
      "hack_system_crash",
      "hack_lock_out",
      "deflect_phase_shift",
      "deflect_phase_shift",
      "neural_overclock",
      "tech_spawn_subroutine",
    ],
  },

  boss_corporate_exec: {
    id: "boss_corporate_exec",
    name: "Corporate Security Chief",
    tier: "boss",
    behavior: "defensive",
    cardIds: [
      "traverse_walk",
      "traverse_walk",
      "traverse_tactical_retreat",
      "strike_executive_order",
      "strike_executive_order",
      "strike_called_shot",
      "strike_called_shot",
      "hack_corporate_lockdown",
      "hack_asset_freeze",
      "plating_executive_shield",
      "plating_executive_shield",
      "deflect_bodyguard",
      "deflect_bodyguard",
      "neural_tactical_assessment",
      "tech_deploy_drone",
      "tech_deploy_drone",
    ],
  },
};

// ============================================================================
// Registry
// ============================================================================

const ALL_ENEMY_DECKS: Record<string, EnemyDeckTemplate> = {
  ...GRUNT_DECKS,
  ...SPECIALIST_DECKS,
  ...ELITE_DECKS,
  ...BOSS_DECKS,
};

// ============================================================================
// Public Functions
// ============================================================================

/** Get enemy deck template by ID */
export function getEnemyDeckTemplate(
  templateId: string
): EnemyDeckTemplate | null {
  return ALL_ENEMY_DECKS[templateId] ?? null;
}

/** Get all deck templates */
export function getAllEnemyDeckTemplates(): EnemyDeckTemplate[] {
  return Object.values(ALL_ENEMY_DECKS);
}

/** Get deck templates by tier */
export function getEnemyDecksByTier(tier: EnemyTier): EnemyDeckTemplate[] {
  return Object.values(ALL_ENEMY_DECKS).filter((d) => d.tier === tier);
}

/** Get deck templates by behavior */
export function getEnemyDecksByBehavior(
  behavior: EnemyBehavior
): EnemyDeckTemplate[] {
  return Object.values(ALL_ENEMY_DECKS).filter((d) => d.behavior === behavior);
}

/** Create a DeckState from an enemy deck template */
export function createEnemyDeck(templateId: string): DeckState | null {
  const template = getEnemyDeckTemplate(templateId);
  if (!template) return null;

  return createDeckState(template.cardIds);
}

/** Create a DeckState from a list of card IDs */
export function createEnemyDeckFromCards(cardIds: string[]): DeckState {
  return createDeckState(cardIds);
}

// ============================================================================
// Default Enemy Card IDs (for cards not in main registry)
// ============================================================================

/**
 * Note: The card IDs referenced above should be added to the main card registry.
 * This file defines which cards enemies USE, while cardRegistry defines the cards themselves.
 *
 * Enemy-specific cards to add to registry:
 * - strike_punch: Basic melee attack
 * - strike_slash: Slashing melee attack
 * - strike_pistol_shot: Ranged pistol attack
 * - strike_neural_spike: Hacking damage
 * - strike_heavy_hit: High damage melee
 * - strike_backstab: Flanking bonus damage
 * - strike_cyber_arm: Chrome arm attack
 * - strike_overcharge: High damage with drawback
 * - strike_sniper_shot: Long range attack
 * - strike_headshot: Critical hit chance
 * - strike_data_spike: Digital damage
 * - strike_corruption: DOT damage
 * - strike_executive_order: Command attack
 * - strike_called_shot: Precise attack
 *
 * - hack_slow: Reduce movement
 * - hack_disrupt: Disable abilities
 * - hack_blind: Reduce accuracy
 * - hack_mark_target: Increase damage taken
 * - hack_system_crash: AOE disable
 * - hack_lock_out: Prevent card plays
 * - hack_corporate_lockdown: Area denial
 * - hack_asset_freeze: Prevent actions
 *
 * - deflect_dodge: Basic block
 * - deflect_firewall: Digital block
 * - deflect_brace: Stance block
 * - deflect_evade: High mobility block
 * - deflect_deflect: Reflect damage
 * - deflect_phase_shift: Ghost block
 * - deflect_bodyguard: Protect others
 *
 * - plating_light_armor: Small armor bonus
 * - plating_medium_armor: Medium armor bonus
 * - plating_chrome_plating: Chrome armor
 * - plating_executive_shield: High-tier armor
 *
 * - neural_combat_stim: Damage boost
 * - neural_focus: Accuracy boost
 * - neural_overclock: Action boost
 * - neural_tactical_assessment: Vision boost
 *
 * - tech_spawn_subroutine: Summon minion
 * - tech_deploy_drone: Summon drone
 *
 * - traverse_dash: Quick movement
 * - traverse_blink: Teleport short
 * - traverse_reposition: Tactical move
 * - traverse_glitch: Digital movement
 * - traverse_teleport: Long teleport
 * - traverse_tactical_retreat: Defensive move
 */
