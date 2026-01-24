#!/usr/bin/env node
/**
 * Quest Template Validation Script
 * Validates all quest JSON templates against the Zod schema
 */

import { readFileSync, readdirSync, statSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const QUESTS_DIR = join(__dirname, '../assets/quests');

// Simple validation without Zod (since we can't import TS directly)
// This validates JSON structure and required fields

const REQUIRED_FIELDS = [
  'id',
  'slug',
  'title',
  'category',
  'archetype',
  'description',
  'objectives',
  'reward_bundle',
];

const VALID_CATEGORIES = ['onboarding', 'vibework', 'midgame', 'act2', 'side', 'faction'];
const VALID_ARCHETYPES = ['clear', 'collect', 'retrieve', 'escort', 'hack', 'stabilize', 'sabotage', 'decode', 'favor', 'contract', 'verify', 'choose', 'scout', 'defend', 'talk'];
const VALID_RISK_TIERS = ['low', 'medium', 'high'];

let errors = 0;
let validated = 0;

function validateQuest(filePath) {
  const content = readFileSync(filePath, 'utf-8');
  let quest;

  try {
    quest = JSON.parse(content);
  } catch (e) {
    console.error(`  INVALID JSON: ${filePath}`);
    console.error(`    ${e.message}`);
    errors++;
    return;
  }

  const questErrors = [];

  // Check required fields
  for (const field of REQUIRED_FIELDS) {
    if (!(field in quest)) {
      questErrors.push(`Missing required field: ${field}`);
    }
  }

  // Validate slug format
  if (quest.slug && !/^[a-z0-9-]+$/.test(quest.slug)) {
    questErrors.push(`Invalid slug format: ${quest.slug} (must be lowercase alphanumeric with hyphens)`);
  }

  // Validate category
  if (quest.category && !VALID_CATEGORIES.includes(quest.category)) {
    questErrors.push(`Invalid category: ${quest.category}`);
  }

  // Validate archetype
  if (quest.archetype && !VALID_ARCHETYPES.includes(quest.archetype)) {
    questErrors.push(`Invalid archetype: ${quest.archetype}`);
  }

  // Validate objectives
  if (quest.objectives && Array.isArray(quest.objectives)) {
    for (let i = 0; i < quest.objectives.length; i++) {
      const obj = quest.objectives[i];
      if (!obj.id) questErrors.push(`Objective ${i}: missing id`);
      if (!obj.type) questErrors.push(`Objective ${i}: missing type`);
      if (!obj.diegetic_text) questErrors.push(`Objective ${i}: missing diegetic_text`);
      if (typeof obj.ordered_index !== 'number') questErrors.push(`Objective ${i}: missing ordered_index`);
    }
  }

  // Validate reward_bundle
  if (quest.reward_bundle) {
    if (typeof quest.reward_bundle.base_xp !== 'number') {
      questErrors.push('reward_bundle: missing base_xp');
    }
    if (typeof quest.reward_bundle.base_creds !== 'number') {
      questErrors.push('reward_bundle: missing base_creds');
    }
    if (quest.reward_bundle.risk_multipliers) {
      for (const tier of VALID_RISK_TIERS) {
        if (typeof quest.reward_bundle.risk_multipliers[tier] !== 'number') {
          questErrors.push(`reward_bundle: missing risk_multipliers.${tier}`);
        }
      }
    }
  }

  // Validate risk_tiers_allowed
  if (quest.risk_tiers_allowed && Array.isArray(quest.risk_tiers_allowed)) {
    for (const tier of quest.risk_tiers_allowed) {
      if (!VALID_RISK_TIERS.includes(tier)) {
        questErrors.push(`Invalid risk tier: ${tier}`);
      }
    }
  }

  if (questErrors.length > 0) {
    console.error(`  INVALID: ${quest.slug || filePath}`);
    for (const err of questErrors) {
      console.error(`    - ${err}`);
    }
    errors++;
  } else {
    validated++;
  }
}

function scanDirectory(dir) {
  const entries = readdirSync(dir);

  for (const entry of entries) {
    const fullPath = join(dir, entry);
    const stat = statSync(fullPath);

    if (stat.isDirectory()) {
      scanDirectory(fullPath);
    } else if (entry.endsWith('.json') && entry !== 'index.json') {
      validateQuest(fullPath);
    }
  }
}

console.log('Validating quest templates...\n');

// Validate index.json
const indexPath = join(QUESTS_DIR, 'index.json');
try {
  const indexContent = readFileSync(indexPath, 'utf-8');
  const index = JSON.parse(indexContent);

  if (!index.templates || !Array.isArray(index.templates)) {
    console.error('  INVALID: index.json missing templates array');
    errors++;
  } else {
    console.log(`Found ${index.templates.length} templates in index.json`);
  }

  if (index.chains) {
    console.log(`Found ${Object.keys(index.chains).length} quest chains`);
  }
} catch (e) {
  console.error(`  INVALID: index.json - ${e.message}`);
  errors++;
}

console.log('');

// Validate all quest templates
scanDirectory(QUESTS_DIR);

console.log('');
console.log(`Validated: ${validated} templates`);
if (errors > 0) {
  console.error(`Errors: ${errors}`);
  process.exit(1);
} else {
  console.log('All templates valid!');
}
