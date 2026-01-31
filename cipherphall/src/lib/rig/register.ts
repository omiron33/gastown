/**
 * Rig Onboarding Pipeline - Registration Functions
 *
 * Manages rigs.json for adding and removing rigs.
 */

import { promises as fs } from 'fs';
import * as path from 'path';
import type { RigsJson, RigEntry, RegisterResult } from './types';

/**
 * Load rigs.json from the town's mayor directory.
 *
 * @param townPath - Path to the Gastown town (e.g., ~/Code/gt)
 * @returns RigsJson data or null if file doesn't exist
 */
export async function loadRigsJson(townPath: string): Promise<RigsJson | null> {
  const rigsJsonPath = path.join(townPath, 'mayor', 'rigs.json');
  try {
    const content = await fs.readFile(rigsJsonPath, 'utf-8');
    return JSON.parse(content) as RigsJson;
  } catch {
    return null;
  }
}

/**
 * Save rigs.json to the town's mayor directory.
 *
 * @param townPath - Path to the Gastown town
 * @param data - RigsJson data to save
 */
export async function saveRigsJson(townPath: string, data: RigsJson): Promise<void> {
  const rigsJsonPath = path.join(townPath, 'mayor', 'rigs.json');
  await fs.writeFile(rigsJsonPath, JSON.stringify(data, null, 2) + '\n');
}

/**
 * Register a new rig in rigs.json.
 *
 * @param townPath - Path to the Gastown town
 * @param rigName - Name for the rig (used as key in rigs.json)
 * @param rigPath - Absolute path to the rig directory
 * @param prefix - Bead prefix for the rig
 * @returns RegisterResult with success status
 */
export async function registerRig(
  townPath: string,
  rigName: string,
  rigPath: string,
  prefix: string
): Promise<RegisterResult> {
  try {
    // Load existing or create new
    let rigsJson = await loadRigsJson(townPath);
    if (!rigsJson) {
      rigsJson = { version: 1, rigs: {} };
    }

    // Check if rig already exists
    if (rigName in rigsJson.rigs) {
      return { success: false, error: `Rig "${rigName}" already registered` };
    }

    // Create entry
    const entry: RigEntry = {
      git_url: rigPath,
      added_at: new Date().toISOString(),
      beads: {
        repo: '',
        prefix: prefix,
      },
    };

    // Add to rigs
    rigsJson.rigs[rigName] = entry;

    // Save
    await saveRigsJson(townPath, rigsJson);

    return { success: true };
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    return { success: false, error: `Registration failed: ${message}` };
  }
}

/**
 * Unregister a rig from rigs.json.
 *
 * Does NOT delete the rig's files - only removes from registration.
 *
 * @param townPath - Path to the Gastown town
 * @param rigName - Name of the rig to remove
 * @returns RegisterResult with success status
 */
export async function unregisterRig(
  townPath: string,
  rigName: string
): Promise<RegisterResult> {
  try {
    const rigsJson = await loadRigsJson(townPath);
    if (!rigsJson) {
      return { success: false, error: 'No rigs.json found' };
    }

    if (!(rigName in rigsJson.rigs)) {
      return { success: false, error: `Rig "${rigName}" not found in registry` };
    }

    delete rigsJson.rigs[rigName];
    await saveRigsJson(townPath, rigsJson);

    return { success: true };
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    return { success: false, error: `Unregistration failed: ${message}` };
  }
}

/**
 * Get the path to a registered rig.
 *
 * @param townPath - Path to the Gastown town
 * @param rigName - Name of the rig
 * @returns Absolute path to the rig or null if not found
 */
export async function getRigPath(
  townPath: string,
  rigName: string
): Promise<string | null> {
  const rigsJson = await loadRigsJson(townPath);
  if (!rigsJson || !(rigName in rigsJson.rigs)) {
    return null;
  }
  return rigsJson.rigs[rigName].git_url;
}

/**
 * Find the town path by walking up from a rig path.
 *
 * Looks for a directory containing mayor/rigs.json.
 *
 * @param startPath - Starting path (typically current working directory)
 * @returns Town path or null if not found
 */
export async function findTownPath(startPath: string): Promise<string | null> {
  let current = path.resolve(startPath);
  const root = path.parse(current).root;

  while (current !== root) {
    const rigsJsonPath = path.join(current, 'mayor', 'rigs.json');
    try {
      await fs.stat(rigsJsonPath);
      return current;
    } catch {
      // Not found, try parent
    }
    current = path.dirname(current);
  }

  return null;
}
