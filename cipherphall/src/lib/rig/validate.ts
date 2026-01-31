/**
 * Rig Onboarding Pipeline - Validation Functions
 *
 * Validates paths, prefixes, and rig names for onboarding.
 */

import { promises as fs } from 'fs';
import * as path from 'path';
import type { ValidationResult, RigsJson } from './types';

/**
 * Validate that a path is suitable for rig onboarding.
 */
export async function validateRigPath(rigPath: string): Promise<ValidationResult> {
  try {
    const stat = await fs.stat(rigPath);
    if (!stat.isDirectory()) {
      return { valid: false, error: `Path is not a directory: ${rigPath}` };
    }
  } catch {
    return { valid: false, error: `Path does not exist: ${rigPath}` };
  }

  const gitPath = path.join(rigPath, '.git');
  try {
    const gitStat = await fs.stat(gitPath);
    if (!gitStat.isDirectory()) {
      return { valid: false, error: 'Path is not a git repository (no .git directory)' };
    }
  } catch {
    return { valid: false, error: 'Path is not a git repository (no .git directory)' };
  }

  const beadsPath = path.join(rigPath, '.beads');
  try {
    await fs.stat(beadsPath);
    return { valid: false, error: 'Path is already a rig (.beads/ directory exists)' };
  } catch {
    // Good - .beads doesn't exist
  }

  return { valid: true };
}

/**
 * Validate a rig prefix (2-3 lowercase alphanumeric, unique).
 */
export function validatePrefix(
  prefix: string,
  existingRigs: RigsJson | null
): ValidationResult {
  if (!/^[a-z0-9]{2,3}$/.test(prefix)) {
    return {
      valid: false,
      error: 'Prefix must be 2-3 lowercase alphanumeric characters (e.g., "ci", "mp")',
    };
  }

  if (existingRigs) {
    for (const [rigName, entry] of Object.entries(existingRigs.rigs)) {
      if (entry.beads.prefix === prefix) {
        return {
          valid: false,
          error: `Prefix "${prefix}" is already in use by rig "${rigName}"`,
        };
      }
    }
  }

  return { valid: true };
}

/**
 * Validate a rig name (lowercase, hyphens, unique).
 */
export function validateRigName(
  name: string,
  existingRigs: RigsJson | null
): ValidationResult {
  if (!name || name.length === 0) {
    return { valid: false, error: 'Rig name cannot be empty' };
  }

  if (!/^[a-z0-9-]+$/.test(name)) {
    return {
      valid: false,
      error: 'Rig name must contain only lowercase letters, numbers, and hyphens',
    };
  }

  if (existingRigs && name in existingRigs.rigs) {
    return { valid: false, error: `Rig "${name}" already exists` };
  }

  return { valid: true };
}

/**
 * Get all existing prefixes from rigs.json.
 */
export function getExistingPrefixes(existingRigs: RigsJson | null): string[] {
  if (!existingRigs) return [];
  return Object.values(existingRigs.rigs).map((entry) => entry.beads.prefix);
}

/**
 * Suggest a prefix based on rig name.
 */
export function suggestPrefix(rigName: string, existingPrefixes: string[]): string {
  const twoChar = rigName.slice(0, 2).toLowerCase().replace(/[^a-z0-9]/g, '');
  if (twoChar.length === 2 && !existingPrefixes.includes(twoChar)) {
    return twoChar;
  }

  const threeChar = rigName.slice(0, 3).toLowerCase().replace(/[^a-z0-9]/g, '');
  if (threeChar.length >= 2 && !existingPrefixes.includes(threeChar)) {
    return threeChar.slice(0, 3);
  }

  const parts = rigName.split('-');
  const initials = parts
    .map((p) => p[0])
    .join('')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');
  if (initials.length >= 2) {
    const prefix = initials.slice(0, 3);
    if (!existingPrefixes.includes(prefix)) {
      return prefix;
    }
  }

  for (let i = 1; i < 100; i++) {
    const numbered = (twoChar.slice(0, 2) + i).slice(0, 3);
    if (!existingPrefixes.includes(numbered)) {
      return numbered;
    }
  }

  return twoChar;
}
