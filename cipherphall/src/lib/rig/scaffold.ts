/**
 * Rig Onboarding Pipeline - Scaffolding Functions
 *
 * Creates the directory structure and config files for new rigs.
 */

import { promises as fs } from 'fs';
import * as path from 'path';
import * as yaml from 'yaml';
import type { ScaffoldOptions, ScaffoldResult, BeadsConfig, BeadsMetadata } from './types';
import { generateCLAUDEmd, generateAGENTSmd } from './templates';

/**
 * Scaffold a new rig with required directories and config files.
 *
 * Creates:
 * - .beads/config.yaml (with prefix)
 * - .beads/metadata.json (with db config)
 * - crew/ directory
 *
 * If not minimal:
 * - .beads/formulas/ directory
 * - formulas/ directory
 * - plans/ directory
 *
 * If withClaude:
 * - .claude/commands/ directory
 * - .claude/skills/ directory
 * - CLAUDE.md file
 * - AGENTS.md file
 *
 * @param rigPath - Absolute path to the rig
 * @param options - Scaffolding options (prefix, minimal, withClaude)
 * @returns ScaffoldResult with list of created paths
 */
export async function scaffoldRig(
  rigPath: string,
  options: ScaffoldOptions
): Promise<ScaffoldResult> {
  const created: string[] = [];

  try {
    // Ensure we have write permission
    try {
      await fs.access(rigPath, fs.constants.W_OK);
    } catch {
      return { success: false, created: [], error: `No write permission to ${rigPath}` };
    }

    // Create .beads directory
    const beadsDir = path.join(rigPath, '.beads');
    await fs.mkdir(beadsDir, { recursive: true });
    created.push('.beads/');

    // Create config.yaml with prefix
    const config: BeadsConfig = { prefix: options.prefix };
    const configPath = path.join(beadsDir, 'config.yaml');
    await fs.writeFile(configPath, yaml.stringify(config));
    created.push('.beads/config.yaml');

    // Create metadata.json
    const metadata: BeadsMetadata = {
      database: 'beads.db',
      jsonl_export: 'issues.jsonl',
    };
    const metadataPath = path.join(beadsDir, 'metadata.json');
    await fs.writeFile(metadataPath, JSON.stringify(metadata, null, 2));
    created.push('.beads/metadata.json');

    // Create crew directory
    const crewDir = path.join(rigPath, 'crew');
    await fs.mkdir(crewDir, { recursive: true });
    created.push('crew/');

    // Create .gitkeep in crew to ensure it's tracked
    await fs.writeFile(path.join(crewDir, '.gitkeep'), '');
    created.push('crew/.gitkeep');

    // Optional directories (when not minimal)
    if (!options.minimal) {
      // .beads/formulas/
      const beadsFormulasDir = path.join(beadsDir, 'formulas');
      await fs.mkdir(beadsFormulasDir, { recursive: true });
      created.push('.beads/formulas/');

      // formulas/
      const formulasDir = path.join(rigPath, 'formulas');
      await fs.mkdir(formulasDir, { recursive: true });
      await fs.writeFile(path.join(formulasDir, '.gitkeep'), '');
      created.push('formulas/');

      // plans/
      const plansDir = path.join(rigPath, 'plans');
      await fs.mkdir(plansDir, { recursive: true });
      await fs.writeFile(path.join(plansDir, '.gitkeep'), '');
      created.push('plans/');
    }

    // Claude integration (when withClaude)
    if (options.withClaude) {
      // .claude/commands/
      const claudeDir = path.join(rigPath, '.claude');
      const commandsDir = path.join(claudeDir, 'commands');
      const skillsDir = path.join(claudeDir, 'skills');

      await fs.mkdir(commandsDir, { recursive: true });
      await fs.mkdir(skillsDir, { recursive: true });
      created.push('.claude/commands/');
      created.push('.claude/skills/');

      // CLAUDE.md
      const rigName = path.basename(rigPath);
      const claudeMd = generateCLAUDEmd(rigName, options);
      await fs.writeFile(path.join(rigPath, 'CLAUDE.md'), claudeMd);
      created.push('CLAUDE.md');

      // AGENTS.md
      const agentsMd = generateAGENTSmd(rigName);
      await fs.writeFile(path.join(rigPath, 'AGENTS.md'), agentsMd);
      created.push('AGENTS.md');
    }

    return { success: true, created };
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    return { success: false, created, error: `Scaffolding failed: ${message}` };
  }
}

/**
 * Check if a path already has partial rig scaffolding.
 *
 * @param rigPath - Path to check
 * @returns Object indicating which components exist
 */
export async function checkExistingScaffold(rigPath: string): Promise<{
  hasBeads: boolean;
  hasCrew: boolean;
  hasFormulas: boolean;
  hasPlans: boolean;
  hasClaude: boolean;
}> {
  const check = async (subpath: string): Promise<boolean> => {
    try {
      await fs.stat(path.join(rigPath, subpath));
      return true;
    } catch {
      return false;
    }
  };

  return {
    hasBeads: await check('.beads'),
    hasCrew: await check('crew'),
    hasFormulas: await check('formulas'),
    hasPlans: await check('plans'),
    hasClaude: await check('.claude'),
  };
}
