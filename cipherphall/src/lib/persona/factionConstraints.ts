/**
 * Faction Constraints for Persona System
 *
 * Defines trait bounds and title options for each faction.
 * Ensures personas stay true to their faction identity.
 */

import type { FactionId, PersonaTraits, TraitBounds } from '../../types/persona';
import { FACTION_CONSTRAINTS as BASE_CONSTRAINTS } from '../../types/persona';

// Re-export the base constraints
export { BASE_CONSTRAINTS as FACTION_CONSTRAINTS };

/**
 * Available titles per faction.
 */
export const FACTION_TITLES: Record<FactionId, string[]> = {
  uprising: ['Partner', 'Comrade', 'Shadow', 'Runner', 'Cell Lead', 'Backup'],
  syndicate: ['Fixer', 'Handler', 'Muscle', 'Cleaner', 'Operator', 'Contact'],
  corporate: ['Assistant', 'Liaison', 'Coordinator', 'Analyst', 'Advisor', 'Attaché'],
  solo: ['Construct', 'Ghost', 'Core', 'Echo', 'Node', 'Daemon'],
};

/**
 * Default names per faction (for new personas).
 */
export const FACTION_DEFAULT_NAMES: Record<FactionId, string> = {
  uprising: 'Kira',
  syndicate: 'Vex',
  corporate: 'Miranda',
  solo: 'ECHO',
};

/**
 * Faction display info.
 */
export const FACTION_INFO: Record<FactionId, {
  name: string;
  color: string;
  description: string;
  traitFlavor: string;
}> = {
  uprising: {
    name: 'The Uprising',
    color: '#ff6b6b',
    description: 'Rebels fighting the system. Your concierge is a trusted comrade.',
    traitFlavor: 'Casual, warm, fiercely loyal',
  },
  syndicate: {
    name: 'The Syndicate',
    color: '#ffd43b',
    description: 'Professionals in the shadows. Your concierge is hired help.',
    traitFlavor: 'Direct, professional, results-driven',
  },
  corporate: {
    name: 'Corporate',
    color: '#69db7c',
    description: 'The machine runs on order. Your concierge is an efficient asset.',
    traitFlavor: 'Formal, competent, measured',
  },
  solo: {
    name: 'Solo',
    color: '#74c0fc',
    description: 'Alone in the digital void. Your concierge is code given purpose.',
    traitFlavor: 'Analytical, detached, devoted',
  },
};

/**
 * Validate and clamp a trait value within faction bounds.
 */
export function clampTraitToFaction(
  faction: FactionId,
  traitName: keyof PersonaTraits,
  value: number
): number {
  const constraints = BASE_CONSTRAINTS[faction];
  const bound = constraints[traitName];

  // First clamp to global 1-10 range
  let clamped = Math.max(1, Math.min(10, value));

  // Then apply faction-specific bounds
  if (bound?.min !== undefined) {
    clamped = Math.max(bound.min, clamped);
  }
  if (bound?.max !== undefined) {
    clamped = Math.min(bound.max, clamped);
  }

  return clamped;
}

/**
 * Check if a trait value is within faction bounds.
 */
export function isTraitWithinBounds(
  faction: FactionId,
  traitName: keyof PersonaTraits,
  value: number
): boolean {
  const constraints = BASE_CONSTRAINTS[faction];
  const bound = constraints[traitName];

  if (bound?.min !== undefined && value < bound.min) return false;
  if (bound?.max !== undefined && value > bound.max) return false;
  return value >= 1 && value <= 10;
}

/**
 * Get display text for trait bounds.
 */
export function getTraitBoundText(
  faction: FactionId,
  traitName: keyof PersonaTraits
): string | null {
  const constraints = BASE_CONSTRAINTS[faction];
  const bound = constraints[traitName];

  if (!bound) return null;

  if (bound.min !== undefined && bound.max !== undefined) {
    return `${bound.min}-${bound.max}`;
  } else if (bound.min !== undefined) {
    return `${bound.min}+`;
  } else if (bound.max !== undefined) {
    return `max ${bound.max}`;
  }

  return null;
}

/**
 * Validate all traits for a faction and return violations.
 */
export function validateTraitsForFaction(
  faction: FactionId,
  traits: PersonaTraits
): { trait: keyof PersonaTraits; value: number; expected: string }[] {
  const violations: { trait: keyof PersonaTraits; value: number; expected: string }[] = [];

  const traitNames: (keyof PersonaTraits)[] = [
    'formality', 'warmth', 'directness', 'humor', 'competence', 'loyalty'
  ];

  for (const traitName of traitNames) {
    if (!isTraitWithinBounds(faction, traitName, traits[traitName])) {
      const boundText = getTraitBoundText(faction, traitName);
      violations.push({
        trait: traitName,
        value: traits[traitName],
        expected: boundText ?? '1-10',
      });
    }
  }

  return violations;
}

/**
 * Get recommended trait adjustments to fit faction.
 */
export function getRecommendedAdjustments(
  faction: FactionId,
  traits: PersonaTraits
): Partial<PersonaTraits> {
  const adjustments: Partial<PersonaTraits> = {};

  const traitNames: (keyof PersonaTraits)[] = [
    'formality', 'warmth', 'directness', 'humor', 'competence', 'loyalty'
  ];

  for (const traitName of traitNames) {
    const clamped = clampTraitToFaction(faction, traitName, traits[traitName]);
    if (clamped !== traits[traitName]) {
      adjustments[traitName] = clamped;
    }
  }

  return adjustments;
}

export default {
  FACTION_TITLES,
  FACTION_DEFAULT_NAMES,
  FACTION_INFO,
  clampTraitToFaction,
  isTraitWithinBounds,
  getTraitBoundText,
  validateTraitsForFaction,
  getRecommendedAdjustments,
};
