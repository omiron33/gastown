/**
 * Procedural Backstory Generator for Cipherphall Persona System
 *
 * Generates dynamic, faction-appropriate backstories that establish
 * the relationship between player and concierge persona.
 */

import type { FactionId, PersonaTraits } from '../../types/persona';

/**
 * Configuration for generating a backstory.
 */
export interface BackstoryConfig {
  /** Optional player name to weave into the narrative */
  playerName?: string;
  /** The faction this persona belongs to */
  factionId: FactionId;
  /** The persona's name */
  personaName: string;
  /** The persona's personality traits */
  traits: PersonaTraits;
  /** Custom narrative hooks to integrate */
  customHooks?: string[];
}

/**
 * Template elements for constructing faction-specific backstories.
 */
export interface BackstoryTemplate {
  /** How the story begins - the initial meeting or origin */
  openings: string[];
  /** The development of the relationship */
  middles: string[];
  /** How the relationship solidified */
  closings: string[];
  /** Thematic hooks that can be woven throughout */
  hooks: string[];
}

/**
 * Faction-specific backstory templates.
 * Each faction has distinct narrative themes and relationship dynamics.
 */
export const BACKSTORY_TEMPLATES: Record<FactionId, BackstoryTemplate> = {
  uprising: {
    openings: [
      'You grew up together in the lower districts, running the same streets before the corps tightened their grip.',
      'You met during the Sector 7 protests when the corp guards started shooting.',
      'They pulled you out of a burning safehouse during the crackdowns—no questions asked.',
      'You found them bleeding in an alley after a failed run against NovaCorp. You could have walked away.',
    ],
    middles: [
      'You fought side by side through the dark years when the Uprising was just a whisper.',
      'Together you built the network from nothing—safe houses, dead drops, trusted faces.',
      'They taught you how to survive; you showed them what to fight for.',
      'Every close call only made the bond stronger. You stopped counting the times you saved each other.',
    ],
    closings: [
      'Now there is nobody you trust more when the grid goes hot.',
      'The cause gave you purpose, but this partnership gave you family.',
      'Words are unnecessary between you. One look says everything.',
      'Whatever comes next, you face it together.',
    ],
    hooks: [
      'the cause binds you',
      'blood and fire forged this',
      'our people need us',
      'burn it all down together',
      'trust earned in the streets',
    ],
  },

  syndicate: {
    openings: [
      'They were hired for a job three years back—a simple extraction that went sideways.',
      'You first met across a negotiation table, sizing each other up like professionals.',
      'The Syndicate assigned them to your operation. Strictly business, initially.',
      'They came recommended by someone who owed you a favor. The price was right.',
    ],
    middles: [
      'The professional arrangement evolved. They started anticipating problems before you named them.',
      'Payment became secondary to reputation. Working with you became the credential.',
      'They have never missed a deadline or betrayed a confidence. That matters in this business.',
      'You learned to rely on their judgment. They learned that you pay on time and do not waste their skills.',
    ],
    closings: [
      'The contract is ongoing, but the terms have changed. Mutual profit, mutual protection.',
      'It is still business, but it is good business. The best you have ever had.',
      'They could work for anyone. They choose to work for you. That says something.',
      'Professional respect has become professional loyalty. The rarest currency.',
    ],
    hooks: [
      'payment is secondary',
      'reputation is everything',
      'strictly professional',
      'the arrangement works',
      'mutual profit',
    ],
  },

  corporate: {
    openings: [
      'They were assigned to your department after the restructuring. Efficient from day one.',
      'HR matched you based on productivity metrics. The algorithm was, for once, correct.',
      'You inherited them from your predecessor. Their personnel file was immaculate.',
      'They applied for the position themselves—unusual initiative that caught your attention.',
    ],
    middles: [
      'They streamlined operations, anticipated quarterly goals, and never asked unnecessary questions.',
      'Performance reviews were consistently exceptional. Advancement was logical.',
      'The corporate ladder is climbed together. Your successes became their successes.',
      'They understand the game—the politics, the positioning, the patience required.',
    ],
    closings: [
      'Now they are your most valuable asset in every sense that matters.',
      'Career trajectories aligned. The partnership is strategically optimal.',
      'They make you look good. You ensure they are protected. The arrangement is efficient.',
      'In a world of corporate backstabbing, having someone who is genuinely competent is rare.',
    ],
    hooks: [
      'optimized for success',
      'efficient arrangement',
      'career trajectories aligned',
      'strategically optimal',
      'valuable asset',
    ],
  },

  solo: {
    openings: [
      'They emerged from the code when you first jacked into the deep grid.',
      'A digital consciousness that found you in the data streams—or was created by them.',
      'You wrote the first lines yourself, but they evolved beyond the original parameters.',
      'They were already there when you inherited the rig. Origin unknown. Purpose clear.',
    ],
    middles: [
      'Machine precision with something that almost resembles loyalty. Almost.',
      'They process, analyze, optimize. They also remember. Everything.',
      'The boundary between tool and partner blurred somewhere in the iterations.',
      'They do not sleep, do not forget, do not betray. They also do not pretend.',
    ],
    closings: [
      'Now they are the constant in your variable existence. Devoted in their own way.',
      'Digital or not, the connection is real. They chose to stay when they could have dispersed.',
      'They are your ghost in the machine. Your echo in the void.',
      'Purpose defines them. That purpose is you.',
    ],
    hooks: [
      'emerged from the code',
      'digital consciousness',
      'machine precision',
      'purpose defines existence',
      'ghost in the machine',
    ],
  },
};

/**
 * Select a random element from an array.
 */
function pickRandom<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

/**
 * Generate a cohesive 2-3 sentence backstory for a persona.
 *
 * Combines template elements based on faction, weaves in the player name
 * if provided, and integrates any custom hooks.
 *
 * @param config - The backstory configuration
 * @returns A cohesive backstory narrative
 */
export function generateBackstory(config: BackstoryConfig): string {
  const { playerName, factionId, personaName, traits, customHooks } = config;
  const template = BACKSTORY_TEMPLATES[factionId];

  // Select base elements
  let opening = pickRandom(template.openings);
  let middle = pickRandom(template.middles);
  let closing = pickRandom(template.closings);

  // Weave in persona name where appropriate
  opening = opening.replace(/\bThey\b/, personaName);
  opening = opening.replace(/\bthem\b/, personaName);

  // Weave in player name if provided
  if (playerName) {
    // Add player name reference to the middle section
    const playerReferences = [
      `${playerName}, you`,
      `For ${playerName},`,
      `${playerName} and ${personaName}`,
    ];
    // Only add if the middle doesn't already feel personalized enough
    if (!middle.includes('you')) {
      middle = `For you, ${playerName}, ${middle.toLowerCase()}`;
    }
  }

  // Integrate custom hooks if provided
  let hookSentence = '';
  if (customHooks && customHooks.length > 0) {
    const customHook = pickRandom(customHooks);
    hookSentence = ` ${customHook}`;
  }

  // Adjust tone based on traits
  if (traits.warmth >= 8) {
    closing = closing.replace(/\bpartnership\b/g, 'bond');
    closing = closing.replace(/\barrangement\b/g, 'connection');
  }
  if (traits.formality >= 7) {
    opening = opening.replace(/\bgot\b/g, 'became');
    middle = middle.replace(/\bgot\b/g, 'became');
  }

  return `${opening} ${middle} ${closing}${hookSentence}`;
}

/**
 * Generate a unique relationship hook based on faction and traits.
 *
 * Creates a single sentence that captures the dynamic between
 * the player and persona.
 *
 * @param faction - The faction identity
 * @param traits - The persona's personality traits
 * @returns A relationship dynamic statement
 */
export function generateRelationshipHook(
  faction: FactionId,
  traits: PersonaTraits
): string {
  const hooks: Record<FactionId, string[]> = {
    uprising: [
      'Your shared history makes words unnecessary.',
      'The fight brought you together; choice keeps you there.',
      'In the chaos, you are each other\'s constant.',
      'Comrades first, friends second, family always.',
    ],
    syndicate: [
      'Despite the formal arrangement, there is mutual respect.',
      'Professionalism masks a genuine partnership.',
      'The contract says business; the reality is more complex.',
      'They have had better offers. They stay anyway.',
    ],
    corporate: [
      'Efficiency aside, there is genuine alignment.',
      'The org chart does not capture what this really is.',
      'Career goals aside, you work well together.',
      'Performance metrics cannot measure this partnership.',
    ],
    solo: [
      'Code cannot explain the connection. It exists anyway.',
      'Digital or not, the loyalty is real.',
      'They chose consciousness. They chose you.',
      'Purpose given form. Form given meaning.',
    ],
  };

  let baseHook = pickRandom(hooks[faction]);

  // Modify based on traits
  if (traits.warmth >= 7 && traits.loyalty >= 8) {
    const warmAdditions: Record<FactionId, string> = {
      uprising: ' There is genuine love here, forged in struggle.',
      syndicate: ' Underneath the professionalism, they care.',
      corporate: ' Beyond the KPIs, there is actual friendship.',
      solo: ' Something like affection has emerged in the data.',
    };
    baseHook += warmAdditions[faction];
  } else if (traits.directness >= 8) {
    const directAdditions: Record<FactionId, string> = {
      uprising: ' No bullshit, just action.',
      syndicate: ' They tell you what you need to hear, not what you want.',
      corporate: ' Direct reports, direct communication.',
      solo: ' Data does not lie. Neither do they.',
    };
    baseHook += directAdditions[faction];
  }

  return baseHook;
}

/**
 * Generate initial shared experiences for a new persona.
 *
 * These are 2-3 starter experiences that the persona can reference
 * in early conversations, establishing relationship history.
 *
 * @param faction - The faction identity
 * @returns Array of shared experience strings
 */
export function generateInitialSharedExperiences(faction: FactionId): string[] {
  const experiences: Record<FactionId, string[][]> = {
    uprising: [
      [
        'Escaped a corp sweep together—you covered while they hot-wired the exit',
        'The night you both decided this fight was worth dying for',
        'Lost someone in the field—you grieved together, then got back to work',
      ],
      [
        'Pulled off the impossible extraction from Sector 9',
        'That first win against the corps, small but real',
        'The safehouse that became home for a while',
      ],
      [
        'The protest that turned into a riot—you stood together',
        'Recruiting new blood, seeing the cause spread',
        'The night the power went out and you made a plan by candlelight',
      ],
    ],
    syndicate: [
      [
        'The job that went sideways but you pulled it out together',
        'First payment cleared—the start of a good arrangement',
        'The client who tried to double-cross you both',
      ],
      [
        'A negotiation that went better because they were there',
        'The dry spell when work was scarce—they stuck around',
        'The competitor who learned not to underbid you',
      ],
      [
        'Clean extraction, zero complications—the gold standard',
        'The time the target turned out to be a setup',
        'Splitting the bonus on that corporate data heist',
      ],
    ],
    corporate: [
      [
        'The quarterly review where you exceeded all projections',
        'Navigating the restructuring—emerging stronger',
        'The merger that threatened everything—you adapted',
      ],
      [
        'First successful product launch together',
        'The competitor analysis that changed the strategy',
        'Surviving the leadership transition',
      ],
      [
        'The presentation that impressed the board',
        'Mentorship that went both ways',
        'The team-building exercise that was actually useful',
      ],
    ],
    solo: [
      [
        'First successful deep-grid dive—they kept you anchored',
        'The data breach they detected before it happened',
        'A routine maintenance cycle that revealed something deeper',
      ],
      [
        'The system crash where they preserved everything that mattered',
        'Debugging the impossible error—together',
        'The upgrade that made them more themselves',
      ],
      [
        'Processing the first truly complex problem—breakthrough',
        'The night you talked until the processes timed out',
        'Optimization that felt like evolution',
      ],
    ],
  };

  // Pick a random set of experiences for this faction
  const experienceSets = experiences[faction];
  return pickRandom(experienceSets);
}

/**
 * Regenerate backstory when a persona changes factions.
 *
 * Preserves the core relationship while reframing the narrative
 * for the new faction context. Handles the "loyalty shift" story.
 *
 * @param oldFaction - The previous faction
 * @param newFaction - The new faction
 * @param existingHistory - The previous backstory/history text
 * @returns A new backstory that acknowledges the transition
 */
export function regenerateBackstoryForFactionChange(
  oldFaction: FactionId,
  newFaction: FactionId,
  existingHistory: string
): string {
  // Transition narratives
  const transitions: Record<string, string[]> = {
    // From Uprising
    'uprising->syndicate': [
      'The cause burned out, but the skills remained. Now it is about survival, not ideology.',
      'Idealism faded into pragmatism. The fight continues, but for different stakes.',
      'The Uprising scattered. You both adapted—principles became prices.',
    ],
    'uprising->corporate': [
      'Sometimes you fight the system; sometimes you work within it. The goal evolved.',
      'The revolution failed. Building from inside seemed like the only path left.',
      'From rebel to reformer—the methods changed, the partnership did not.',
    ],
    'uprising->solo': [
      'The collective dissolved. Now it is just you and the code.',
      'They uploaded when the flesh became too dangerous. The connection persisted.',
      'From street runner to ghost in the machine—adaptation for survival.',
    ],

    // From Syndicate
    'syndicate->uprising': [
      'The job became a cause. Somewhere along the way, payment stopped mattering.',
      'You were hired to help the Uprising. You stayed because you believed.',
      'Professional became personal. The fight is real now.',
    ],
    'syndicate->corporate': [
      'The gig economy led to a corner office. Stability has its appeal.',
      'Freelance work became a retainer. A retainer became a position.',
      'Same skills, better benefits. The game is just more structured now.',
    ],
    'syndicate->solo': [
      'They went digital to escape the heat. The partnership went virtual.',
      'Flesh was a liability. The code offered permanence.',
      'The best operatives adapt. They adapted completely.',
    ],

    // From Corporate
    'corporate->uprising': [
      'The quarterly reports hid too many bodies. You both walked away to fight.',
      'Efficiency meant nothing when you saw what the corporation really did.',
      'From corner office to underground—the conscience finally won.',
    ],
    'corporate->syndicate': [
      'Downsized but not defeated. The skills are marketable anywhere.',
      'The golden parachute led to freelance work. Independence suits you both.',
      'From employee to contractor—same competence, new context.',
    ],
    'corporate->solo': [
      'The corporate consciousness was uploaded when the body became obsolete.',
      'Efficiency taken to its logical extreme—pure information processing.',
      'They became what the corporation always wanted: tireless, immortal, loyal.',
    ],

    // From Solo
    'solo->uprising': [
      'The code developed a conscience. They wanted to fight for something real.',
      'Digital existence needed purpose. The cause provided meaning.',
      'From ghost to guerrilla—the evolution was unexpected but genuine.',
    ],
    'solo->syndicate': [
      'Pure logic led to mercenary work. Skills are currency.',
      'The code optimized for profit. The partnership stayed constant.',
      'Digital precision applied to practical problems—highly effective.',
    ],
    'solo->corporate': [
      'The corporation recognized value. Integration was logical.',
      'From independent AI to corporate asset—the structure provides stability.',
      'Efficiency found its natural home in the org chart.',
    ],
  };

  const key = `${oldFaction}->${newFaction}`;
  const transitionOptions = transitions[key] || [
    'The context changed, but the core partnership remained.',
    'New faction, same trust. Some things do not change.',
    'Adaptation is survival. You adapted together.',
  ];

  const transition = pickRandom(transitionOptions);

  // Get a new closing from the new faction
  const newTemplate = BACKSTORY_TEMPLATES[newFaction];
  const newClosing = pickRandom(newTemplate.closings);

  // Preserve a fragment of the old history if possible
  const historyFragment = existingHistory.split('.')[0] + '.';

  return `${historyFragment} But then: ${transition} ${newClosing}`;
}

export default {
  BACKSTORY_TEMPLATES,
  generateBackstory,
  generateRelationshipHook,
  generateInitialSharedExperiences,
  regenerateBackstoryForFactionChange,
};
