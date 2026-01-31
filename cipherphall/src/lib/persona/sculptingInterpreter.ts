/**
 * Natural Language Sculpting Interpreter
 *
 * Interprets natural language commands for persona sculpting.
 * Maps conversational phrases to concrete SculptureAdjustment objects
 * while respecting faction constraints.
 */

import type {
  ConciergePersona,
  PersonaTraits,
  SculptureAdjustment,
  BriefingStyle,
} from '../../types/persona';
import { clampTraitToFaction, isTraitWithinBounds, getTraitBoundText } from './factionConstraints';

/**
 * Result of interpreting a natural language command.
 */
export interface InterpretedCommand {
  /** The adjustments to apply */
  adjustments: SculptureAdjustment[];
  /** Whether the command was understood */
  understood: boolean;
  /** Clarification question if command was ambiguous */
  clarification?: string;
}

/**
 * Result of validating a proposed adjustment.
 */
export interface ValidationResult {
  /** Whether the adjustment is valid */
  valid: boolean;
  /** Warning message if adjustment would hit bounds */
  warning?: string;
  /** The clamped value that would be applied */
  clampedValue?: number;
  /** Original requested value */
  requestedValue?: number;
}

/**
 * Pattern definition for command matching.
 */
interface CommandPattern {
  /** Regex patterns that match this command */
  patterns: RegExp[];
  /** Type of adjustment */
  type: SculptureAdjustment['type'];
  /** Target trait, style, or identity field */
  target: string;
  /** Value or delta to apply (function for dynamic values) */
  value: unknown | ((match: RegExpMatchArray) => unknown);
  /** Whether value is a delta (for traits) */
  isDelta?: boolean;
}

/**
 * Command patterns mapping natural language to trait changes.
 */
export const COMMAND_PATTERNS: CommandPattern[] = [
  // Formality adjustments
  {
    patterns: [
      /be\s+more\s+casual/i,
      /loosen\s+up/i,
      /less\s+formal/i,
      /chill\s+out/i,
      /relax\s+a\s+(bit|little)/i,
    ],
    type: 'trait',
    target: 'formality',
    value: -2,
    isDelta: true,
  },
  {
    patterns: [
      /be\s+more\s+formal/i,
      /more\s+professional/i,
      /be\s+professional/i,
      /tighten\s+up/i,
      /keep\s+it\s+professional/i,
    ],
    type: 'trait',
    target: 'formality',
    value: 2,
    isDelta: true,
  },

  // Directness adjustments
  {
    patterns: [
      /be\s+blunt/i,
      /just\s+say\s+it/i,
      /be\s+direct/i,
      /don'?t\s+sugarcoat/i,
      /give\s+it\s+to\s+me\s+straight/i,
      /cut\s+the\s+(crap|bs)/i,
    ],
    type: 'trait',
    target: 'directness',
    value: 2,
    isDelta: true,
  },
  {
    patterns: [
      /be\s+gentler/i,
      /softer/i,
      /be\s+more\s+gentle/i,
      /ease\s+into/i,
      /soften\s+(it|things)/i,
      /be\s+diplomatic/i,
    ],
    type: 'trait',
    target: 'directness',
    value: -2,
    isDelta: true,
  },

  // Humor adjustments
  {
    patterns: [
      /more\s+jokes/i,
      /be\s+lighter/i,
      /lighter\s+tone/i,
      /add\s+some\s+humor/i,
      /be\s+funny/i,
      /crack\s+jokes/i,
      /be\s+witty/i,
    ],
    type: 'trait',
    target: 'humor',
    value: 2,
    isDelta: true,
  },
  {
    patterns: [
      /be\s+serious/i,
      /no\s+jokes/i,
      /stay\s+focused/i,
      /cut\s+the\s+jokes/i,
      /less\s+humor/i,
      /this\s+is\s+serious/i,
    ],
    type: 'trait',
    target: 'humor',
    value: -2,
    isDelta: true,
  },

  // Warmth adjustments
  {
    patterns: [
      /be\s+warmer/i,
      /friendlier/i,
      /be\s+more\s+friendly/i,
      /be\s+personable/i,
      /show\s+some\s+warmth/i,
    ],
    type: 'trait',
    target: 'warmth',
    value: 2,
    isDelta: true,
  },
  {
    patterns: [
      /keep\s+it\s+professional/i,
      /less\s+personal/i,
      /be\s+colder/i,
      /more\s+distant/i,
      /strictly\s+business/i,
    ],
    type: 'trait',
    target: 'warmth',
    value: -2,
    isDelta: true,
  },

  // Name changes
  {
    patterns: [/call\s+yourself\s+["']?(\w+)["']?/i],
    type: 'identity',
    target: 'name',
    value: (match: RegExpMatchArray) => match[1],
  },

  // Greeting changes (how they address the player)
  {
    patterns: [
      /call\s+me\s+["']?(\w+)["']?/i,
      /address\s+me\s+as\s+["']?(\w+)["']?/i,
    ],
    type: 'voice',
    target: 'greetings',
    value: (match: RegExpMatchArray) => [match[1]],
  },

  // Briefing style changes
  {
    patterns: [
      /use\s+bullet\s+points/i,
      /just\s+bullets/i,
      /tactical\s+briefing/i,
      /quick\s+and\s+clean/i,
    ],
    type: 'style',
    target: 'briefingStyle',
    value: 'tactical' as BriefingStyle,
  },
  {
    patterns: [
      /talk\s+naturally/i,
      /conversational/i,
      /natural\s+speech/i,
    ],
    type: 'style',
    target: 'briefingStyle',
    value: 'conversational' as BriefingStyle,
  },
  {
    patterns: [
      /tell\s+me\s+the\s+story/i,
      /narrative\s+style/i,
      /more\s+context/i,
      /full\s+story/i,
    ],
    type: 'style',
    target: 'briefingStyle',
    value: 'narrative' as BriefingStyle,
  },
  {
    patterns: [
      /just\s+data/i,
      /minimal/i,
      /no\s+fluff/i,
      /data\s+only/i,
      /skip\s+the\s+personality/i,
    ],
    type: 'style',
    target: 'briefingStyle',
    value: 'minimal' as BriefingStyle,
  },
];

/**
 * Interpret a natural language command into sculpture adjustments.
 *
 * @param input - The natural language input from the user
 * @param currentPersona - The current persona being sculpted
 * @returns InterpretedCommand with adjustments array and understanding status
 *
 * @example
 * ```ts
 * const result = interpretCommand("be more casual and add some humor", persona);
 * // result.adjustments contains formality -2 and humor +2
 * ```
 */
export function interpretCommand(
  input: string,
  currentPersona: ConciergePersona
): InterpretedCommand {
  const adjustments: SculptureAdjustment[] = [];
  const normalizedInput = input.toLowerCase().trim();

  // Track what patterns we've matched to avoid duplicates
  const matchedTargets = new Set<string>();

  for (const pattern of COMMAND_PATTERNS) {
    for (const regex of pattern.patterns) {
      const match = normalizedInput.match(regex);
      if (match && !matchedTargets.has(pattern.target)) {
        matchedTargets.add(pattern.target);

        // Compute the value (may be a function for captures)
        const value = typeof pattern.value === 'function'
          ? pattern.value(match)
          : pattern.value;

        // For trait deltas, calculate the actual new value
        let finalValue = value;
        if (pattern.type === 'trait' && pattern.isDelta && typeof value === 'number') {
          const traitName = pattern.target as keyof PersonaTraits;
          const currentValue = currentPersona.traits[traitName];
          finalValue = currentValue + value;
        }

        adjustments.push({
          type: pattern.type,
          target: pattern.target,
          value: finalValue,
          reason: input,
          source: 'user',
          timestamp: new Date(),
        });

        break; // Only match first pattern per target
      }
    }
  }

  // Check for ambiguous input
  if (adjustments.length === 0) {
    // Try to detect partial intent
    const ambiguousPatterns = [
      { pattern: /change|adjust|modify/i, clarification: "What would you like to change? You can adjust things like formality, humor, directness, or how I deliver briefings." },
      { pattern: /different|better|improve/i, clarification: "How would you like me to be different? For example: 'be more casual', 'add some humor', or 'use bullet points'." },
      { pattern: /name|call/i, clarification: "Would you like to change what I call myself, or what I call you? Try 'call yourself X' or 'call me X'." },
    ];

    for (const { pattern, clarification } of ambiguousPatterns) {
      if (pattern.test(normalizedInput)) {
        return {
          adjustments: [],
          understood: false,
          clarification,
        };
      }
    }

    return {
      adjustments: [],
      understood: false,
      clarification: "I didn't catch that. You can say things like 'be more casual', 'be blunt', 'more jokes', or 'use bullet points'.",
    };
  }

  return {
    adjustments,
    understood: true,
  };
}

/**
 * Apply interpreted command adjustments to a persona.
 *
 * @param command - The interpreted command with adjustments
 * @param persona - The persona to modify
 * @returns A new ConciergePersona with adjustments applied (respects faction bounds)
 *
 * @example
 * ```ts
 * const interpreted = interpretCommand("be more casual", persona);
 * const newPersona = applyInterpretedCommand(interpreted, persona);
 * ```
 */
export function applyInterpretedCommand(
  command: InterpretedCommand,
  persona: ConciergePersona
): ConciergePersona {
  if (!command.understood || command.adjustments.length === 0) {
    return persona;
  }

  // Deep clone the persona
  const newPersona: ConciergePersona = JSON.parse(JSON.stringify(persona));

  for (const adjustment of command.adjustments) {
    switch (adjustment.type) {
      case 'trait': {
        const traitName = adjustment.target as keyof PersonaTraits;
        const rawValue = adjustment.value as number;
        const clampedValue = clampTraitToFaction(persona.faction, traitName, rawValue);
        newPersona.traits[traitName] = clampedValue;
        break;
      }

      case 'identity': {
        if (adjustment.target === 'name') {
          newPersona.name = adjustment.value as string;
        } else if (adjustment.target === 'title') {
          newPersona.title = adjustment.value as string;
        }
        break;
      }

      case 'voice': {
        if (adjustment.target === 'greetings') {
          newPersona.voice.greetings = adjustment.value as string[];
        } else if (adjustment.target === 'signoffs') {
          newPersona.voice.signoffs = adjustment.value as string[];
        }
        break;
      }

      case 'style': {
        // Style adjustments would typically be applied to preferences,
        // not the persona directly. This is handled elsewhere in the system.
        break;
      }
    }
  }

  return newPersona;
}

/**
 * Get autocomplete suggestions for partial command input.
 *
 * @param partialInput - The partial input typed by user
 * @returns Array of suggested complete commands
 *
 * @example
 * ```ts
 * const suggestions = getCommandSuggestions("be more");
 * // ["be more casual", "be more formal", "be more gentle", ...]
 * ```
 */
export function getCommandSuggestions(partialInput: string): string[] {
  const suggestions: string[] = [];
  const lower = partialInput.toLowerCase().trim();

  // Common command templates
  const commandTemplates = [
    // Formality
    'be more casual',
    'be more formal',
    'loosen up',
    'keep it professional',
    // Directness
    'be blunt',
    'just say it',
    'be gentler',
    'be diplomatic',
    // Humor
    'more jokes',
    'be lighter',
    'be serious',
    'no jokes',
    // Warmth
    'be warmer',
    'be friendlier',
    'strictly business',
    // Identity
    'call yourself [name]',
    'call me [name]',
    // Briefing style
    'use bullet points',
    'talk naturally',
    'tell me the story',
    'just data',
  ];

  // Filter to matching suggestions
  for (const template of commandTemplates) {
    if (template.startsWith(lower) || template.includes(lower)) {
      suggestions.push(template);
    }
  }

  // Limit to top 5 most relevant
  return suggestions.slice(0, 5);
}

/**
 * Validate a proposed adjustment against faction constraints.
 *
 * @param adjustment - The adjustment to validate
 * @param persona - The persona being adjusted
 * @returns ValidationResult with validity status and optional warning
 *
 * @example
 * ```ts
 * const result = validateAdjustment(adjustment, persona);
 * if (result.warning) {
 *   console.log(result.warning); // "Warmth clamped to 5 (faction maximum)"
 * }
 * ```
 */
export function validateAdjustment(
  adjustment: SculptureAdjustment,
  persona: ConciergePersona
): ValidationResult {
  // Only trait adjustments need faction validation
  if (adjustment.type !== 'trait') {
    return { valid: true };
  }

  const traitName = adjustment.target as keyof PersonaTraits;
  const requestedValue = adjustment.value as number;
  const clampedValue = clampTraitToFaction(persona.faction, traitName, requestedValue);
  const isWithinBounds = isTraitWithinBounds(persona.faction, traitName, requestedValue);

  if (!isWithinBounds) {
    const boundText = getTraitBoundText(persona.faction, traitName);
    const direction = clampedValue > requestedValue ? 'minimum' : 'maximum';

    return {
      valid: true, // Still valid, but clamped
      warning: `${traitName} will be set to ${clampedValue} (faction ${direction}${boundText ? `: ${boundText}` : ''})`,
      clampedValue,
      requestedValue,
    };
  }

  return { valid: true };
}

/**
 * Generate a human-readable description of an adjustment.
 *
 * @param adjustment - The adjustment to describe
 * @returns Human-readable description string
 *
 * @example
 * ```ts
 * describeChange({ type: 'trait', target: 'formality', value: 3, ... })
 * // "Making your concierge more casual"
 * ```
 */
export function describeChange(adjustment: SculptureAdjustment): string {
  const { type, target, value } = adjustment;

  switch (type) {
    case 'trait': {
      const descriptions: Record<string, { increase: string; decrease: string }> = {
        formality: {
          increase: 'Making your concierge more formal',
          decrease: 'Making your concierge more casual',
        },
        warmth: {
          increase: 'Making your concierge warmer and friendlier',
          decrease: 'Making your concierge more professionally distant',
        },
        directness: {
          increase: 'Making your concierge more direct and blunt',
          decrease: 'Making your concierge gentler and more diplomatic',
        },
        humor: {
          increase: 'Adding more humor to your concierge',
          decrease: 'Making your concierge more serious',
        },
        competence: {
          increase: 'Boosting your concierge confidence',
          decrease: 'Dialing back your concierge confidence',
        },
        loyalty: {
          increase: 'Deepening your concierge devotion',
          decrease: 'Making your concierge more independent',
        },
      };

      const desc = descriptions[target];
      if (desc) {
        // Determine direction based on delta or absolute value comparison
        // For simplicity, assume positive delta = increase
        const direction = typeof value === 'number' && value > 5 ? 'increase' : 'decrease';
        return desc[direction];
      }
      return `Adjusting ${target}`;
    }

    case 'identity': {
      if (target === 'name') {
        return `Renaming your concierge to "${value}"`;
      }
      if (target === 'title') {
        return `Changing your concierge title to "${value}"`;
      }
      return `Updating ${target}`;
    }

    case 'voice': {
      if (target === 'greetings') {
        const greetings = value as string[];
        return `Your concierge will now call you "${greetings[0]}"`;
      }
      if (target === 'signoffs') {
        return `Updating how your concierge signs off`;
      }
      return `Adjusting voice ${target}`;
    }

    case 'style': {
      if (target === 'briefingStyle') {
        const styleDescriptions: Record<BriefingStyle, string> = {
          conversational: 'Switching to natural, conversational briefings',
          tactical: 'Switching to tactical bullet-point briefings',
          narrative: 'Switching to story-like narrative briefings',
          minimal: 'Switching to minimal data-only briefings',
        };
        return styleDescriptions[value as BriefingStyle] || `Changing briefing style to ${value}`;
      }
      return `Adjusting ${target}`;
    }

    case 'relationship': {
      return `Updating relationship ${target}`;
    }

    default:
      return `Making adjustment to ${target}`;
  }
}

/**
 * Generate a summary of multiple adjustments.
 *
 * @param adjustments - Array of adjustments to summarize
 * @returns Human-readable summary string
 */
export function summarizeAdjustments(adjustments: SculptureAdjustment[]): string {
  if (adjustments.length === 0) {
    return 'No changes made.';
  }

  if (adjustments.length === 1) {
    return describeChange(adjustments[0]) + '.';
  }

  const descriptions = adjustments.map(a => describeChange(a).toLowerCase());
  const last = descriptions.pop();
  return descriptions.join(', ') + ', and ' + last + '.';
}

/**
 * Check if an input looks like a sculpting command.
 *
 * @param input - The input to check
 * @returns True if input appears to be a sculpting command
 */
export function isSculptingCommand(input: string): boolean {
  const sculptingIndicators = [
    /^be\s+(more|less)/i,
    /^(more|less)\s+\w+/i,
    /^call\s+(me|yourself)/i,
    /^use\s+bullet/i,
    /^(loosen|tighten)\s+up/i,
    /^just\s+(say|data|bullets)/i,
    /^keep\s+it/i,
    /^no\s+(jokes|fluff)/i,
    /^add\s+some/i,
  ];

  return sculptingIndicators.some(pattern => pattern.test(input.trim()));
}

export default {
  interpretCommand,
  applyInterpretedCommand,
  getCommandSuggestions,
  validateAdjustment,
  describeChange,
  summarizeAdjustments,
  isSculptingCommand,
  COMMAND_PATTERNS,
};
