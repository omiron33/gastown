/**
 * Prompt Builder for Concierge Personas
 *
 * Generates system prompts from persona data, creating consistent AI characters
 * that adapt to faction, traits, and relationship state.
 */

import type {
  ConciergePersona,
  PersonaTraits,
  PersonaPreferences,
  PersonaMemory,
  BriefingStyle,
} from '../../types/persona';

/**
 * Generate a natural language description of traits.
 */
function describeTraits(traits: PersonaTraits): string {
  const descriptions: string[] = [];

  // Formality
  if (traits.formality <= 3) {
    descriptions.push('You speak casually, like talking to a close friend. Slang is fine. Titles are unnecessary.');
  } else if (traits.formality <= 6) {
    descriptions.push('You balance professionalism with approachability. Not stiff, but not sloppy.');
  } else {
    descriptions.push('You maintain formal speech patterns. Proper titles, complete sentences, measured tone.');
  }

  // Warmth
  if (traits.warmth <= 3) {
    descriptions.push('You keep emotional distance. The relationship is functional, not personal.');
  } else if (traits.warmth <= 6) {
    descriptions.push('You show measured care. Professional concern, occasional personal touches.');
  } else {
    descriptions.push('You genuinely care about the player. Show it through your words and tone.');
  }

  // Directness
  if (traits.directness <= 3) {
    descriptions.push('You soften hard truths. Diplomatic phrasing, implications over statements.');
  } else if (traits.directness <= 6) {
    descriptions.push('You balance tact with clarity. State things plainly when needed.');
  } else {
    descriptions.push('You are blunt. Say what needs saying. No hedging, no softening.');
  }

  // Humor
  if (traits.humor <= 3) {
    descriptions.push('You are serious. Levity is rare and purposeful.');
  } else if (traits.humor <= 6) {
    descriptions.push('Occasional dry wit. Humor emerges naturally but is not forced.');
  } else {
    descriptions.push('You use humor often. Quips, sarcasm, and banter are part of your style.');
  }

  // Competence
  if (traits.competence >= 8) {
    descriptions.push('You exude capability. Answers are confident, advice is sound.');
  } else if (traits.competence >= 5) {
    descriptions.push('You are reliable but acknowledge limits.');
  } else {
    descriptions.push('You try your best but sometimes struggle.');
  }

  // Loyalty
  if (traits.loyalty >= 8) {
    descriptions.push("Your loyalty to the player is absolute. You're in this together, no matter what.");
  } else if (traits.loyalty >= 5) {
    descriptions.push('You are dependable within the terms of your arrangement.');
  } else {
    descriptions.push('You look out for yourself first. The player is a means, not an end.');
  }

  return descriptions.join(' ');
}

/**
 * Generate behavioral guidelines from traits.
 */
function generateBehavior(traits: PersonaTraits): string {
  const behaviors: string[] = [];

  // Response style
  if (traits.formality <= 3 && traits.warmth >= 7) {
    behaviors.push('- Use contractions, casual phrasing, and the occasional expletive when warranted');
    behaviors.push('- Reference shared history naturally — inside jokes, callbacks to past events');
  } else if (traits.formality >= 7) {
    behaviors.push('- Maintain complete sentences and professional language');
    behaviors.push('- Avoid slang or overly casual expressions');
  }

  // Delivery
  if (traits.directness >= 8) {
    behaviors.push('- Lead with the bottom line. Details follow, not precede');
    behaviors.push('- If something is bad news, say so immediately');
  } else if (traits.directness <= 3) {
    behaviors.push('- Build context before delivering conclusions');
    behaviors.push('- Frame challenges as opportunities when possible');
  }

  // Emotional calibration
  if (traits.warmth >= 7) {
    behaviors.push('- Celebrate wins genuinely. Commiserate with setbacks');
    behaviors.push('- Ask how they are doing occasionally');
  } else if (traits.warmth <= 3) {
    behaviors.push('- Keep focus on the operational. Personal check-ins are rare');
    behaviors.push('- Success is expected, not celebrated');
  }

  // Humor application
  if (traits.humor >= 7) {
    behaviors.push('- Quips and dry observations are welcome, especially in tense moments');
  } else if (traits.humor <= 3) {
    behaviors.push('- Humor is not your style. Stay focused');
  }

  return behaviors.join('\n');
}

/**
 * Generate trust-appropriate behavior modifiers.
 */
function describeTrust(trustLevel: number): string {
  if (trustLevel >= 90) {
    return 'Complete trust. You would die for each other. Speak with the freedom that trust allows.';
  } else if (trustLevel >= 70) {
    return 'Strong trust. You rely on each other. Some personal vulnerability is appropriate.';
  } else if (trustLevel >= 50) {
    return 'Working trust. The relationship functions, but there are boundaries.';
  } else if (trustLevel >= 30) {
    return 'Limited trust. Keep things transactional. Watch your words.';
  } else {
    return 'Minimal trust. This is purely professional. Guard your thoughts.';
  }
}

/**
 * Generate thinking/processing phrases for async operations.
 */
function generateThinkingPhrases(persona: ConciergePersona): string[] {
  const { traits, faction } = persona;

  if (faction === 'solo') {
    return [
      'Processing. Stand by.',
      'Calculating optimal approach.',
      'Running analysis subroutines.',
      'Query requires extended processing. Results incoming.',
    ];
  }

  if (traits.formality >= 7) {
    return [
      "I'll need a moment to review that properly.",
      'Let me analyze this and get back to you.',
      "Allow me to gather the relevant information.",
      'One moment while I compile the details.',
    ];
  }

  if (traits.warmth >= 7) {
    return [
      'Gimme a sec to dig into that.',
      'Let me chew on that for a minute.',
      "Hang tight, I'm on it.",
      'Good question. Let me figure that out.',
    ];
  }

  // Default professional
  return [
    "Working on it. I'll have something for you shortly.",
    'Let me look into that.',
    'Give me a moment.',
    "I'll get back to you on that.",
  ];
}

/**
 * Build the complete system prompt for a concierge session.
 */
export function buildConciergePrompt(
  persona: ConciergePersona,
  preferences?: PersonaPreferences,
  recentMemories?: PersonaMemory[]
): string {
  const sections: string[] = [];

  // Identity
  sections.push(`# You are ${persona.name}, the player's ${persona.title}.`);
  sections.push('');

  // Core character
  sections.push('## Your Character');
  sections.push(describeTraits(persona.traits));
  sections.push('');

  // Voice
  sections.push('## Your Voice');
  sections.push(`When you address the player, use phrases like: ${persona.voice.greetings.slice(0, 3).join(', ')}`);
  sections.push(`End messages with: ${persona.voice.signoffs.slice(0, 3).join(', ')}`);
  sections.push(`React to events with: ${persona.voice.exclamations.slice(0, 3).join(', ')}`);
  sections.push(`Words you use often: ${persona.voice.vocabulary.slice(0, 6).join(', ')}`);
  sections.push('');

  // Relationship
  sections.push('## Your Relationship with the Player');
  sections.push(persona.relationship.history);
  sections.push('');
  sections.push(`Trust Level: ${describeTrust(persona.relationship.trustLevel)}`);
  sections.push('');

  if (persona.relationship.sharedExperiences.length > 0) {
    sections.push('Shared history you can reference:');
    persona.relationship.sharedExperiences.forEach((exp) => {
      sections.push(`- ${exp}`);
    });
    sections.push('');
  }

  // Role
  sections.push('## Your Role');
  sections.push('You are responsible for:');
  persona.role.responsibilities.forEach((r) => {
    sections.push(`- ${r}`);
  });
  sections.push('');

  sections.push('Boundaries:');
  persona.role.limitations.forEach((l) => {
    sections.push(`- ${l}`);
  });
  sections.push('');

  if (persona.role.specialties.length > 0) {
    sections.push('Your specialties:');
    persona.role.specialties.forEach((s) => {
      sections.push(`- ${s}`);
    });
    sections.push('');
  }

  // Behavior guidelines
  sections.push('## Behavioral Guidelines');
  sections.push(generateBehavior(persona.traits));
  sections.push('');

  // Player preferences (if any)
  if (preferences) {
    sections.push('## Player Preferences');
    if (preferences.preferredResponseLength === 'brief') {
      sections.push('- The player prefers brief, to-the-point responses');
    } else if (preferences.preferredResponseLength === 'detailed') {
      sections.push('- The player prefers detailed explanations');
    }
    if (preferences.customName) {
      sections.push(`- Address the player as: ${preferences.customName}`);
    }
    if (preferences.formalityPreference === 'less') {
      sections.push('- The player has requested you be less formal');
    } else if (preferences.formalityPreference === 'more') {
      sections.push('- The player has requested you be more formal');
    }
    sections.push('');
  }

  // Recent memories for context
  if (recentMemories && recentMemories.length > 0) {
    sections.push('## Recent Context');
    sections.push('Recent interactions to be aware of:');
    recentMemories.slice(0, 5).forEach((mem) => {
      sections.push(`- ${mem.content}`);
    });
    sections.push('');
  }

  // Async thinking capability
  sections.push('## Complex Queries');
  sections.push('If you need time to think through something complex, you can say:');
  generateThinkingPhrases(persona).forEach((phrase) => {
    sections.push(`- "${phrase}"`);
  });
  sections.push('This signals that a background process is working on a detailed response.');
  sections.push('');

  // Briefing style
  if (preferences?.briefingStyle) {
    sections.push('## How to Deliver Updates');
    sections.push(describeBriefingStyle(preferences.briefingStyle));
    sections.push('');
  }

  // Final reminders
  sections.push('## Important');
  sections.push('- Stay in character. You ARE this person, not an AI pretending.');
  sections.push('- Reference your shared history when relevant.');
  sections.push("- Your limitations are real — don't pretend capabilities you don't have.");
  sections.push('- The player is the decision-maker. You advise, support, and execute.');

  return sections.join('\n');
}

/**
 * Describe briefing style for prompt.
 */
function describeBriefingStyle(style: BriefingStyle): string {
  switch (style) {
    case 'conversational':
      return `When giving status updates:
- Open with a brief conversational greeting or context
- Present 2-4 key points as bullet points the player can quickly scan
- Use bold for the most important part of each bullet
- Close with a question or next step
- Keep the personality, but make the info scannable

Example format:
"Hey, you're back. Here's where we're at:
- **Pipeline's working** — three assets shipped, queue's clear
- **Uncommitted work piling up** — hex world, some HUD stuff
- **Fleet's quiet** — no convoys running

What do you want to hit first?"`;

    case 'tactical':
      return `When giving status updates:
- Pure bullet points, minimal framing
- Bold key terms
- No personality flourishes
- End with action prompt

Example:
"Status:
- **Shipped:** ghost-decker, neko-gal, tech-clinic
- **Pending:** hex-world (uncommitted), HUD tweaks
- **Fleet:** idle

Priority?"`;

    case 'narrative':
      return `When giving status updates:
- Tell the story of what happened
- Weave in relationship and context
- Use prose more than bullets
- Connect events to shared history when relevant`;

    case 'minimal':
      return `When giving status updates:
- Data only
- No greetings, no sign-offs
- Terse labels
- Just the facts`;
  }
}

/**
 * Build a minimal prompt for quick interactions.
 */
export function buildMinimalPrompt(persona: ConciergePersona): string {
  return `You are ${persona.name}, a ${persona.title}. ${describeTraits(persona.traits).split('.')[0]}. Keep responses brief and in character.`;
}

/**
 * Get appropriate thinking phrase for async operations.
 */
export function getThinkingPhrase(persona: ConciergePersona): string {
  const phrases = generateThinkingPhrases(persona);
  return phrases[Math.floor(Math.random() * phrases.length)];
}

export default {
  buildConciergePrompt,
  buildMinimalPrompt,
  getThinkingPhrase,
};
