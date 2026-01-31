/**
 * Rig Onboarding Pipeline - Type Definitions
 *
 * Types for rig validation, scaffolding, and registration.
 */

/**
 * Result of a validation check.
 */
export interface ValidationResult {
  valid: boolean;
  error?: string;
}

/**
 * Options for scaffolding a new rig.
 */
export interface ScaffoldOptions {
  /** 2-3 character prefix for bead IDs */
  prefix: string;
  /** If true, only create required directories (.beads/, crew/) */
  minimal?: boolean;
  /** If true, create .claude/ directory with commands/ and skills/ */
  withClaude?: boolean;
}

/**
 * Beads configuration for a rig (stored in .beads/config.yaml).
 */
export interface BeadsConfig {
  prefix: string;
}

/**
 * Beads metadata for a rig (stored in .beads/metadata.json).
 */
export interface BeadsMetadata {
  database: string;
  jsonl_export: string;
}

/**
 * Single rig entry in rigs.json.
 */
export interface RigEntry {
  git_url: string;
  added_at: string;
  beads: {
    repo: string;
    prefix: string;
  };
}

/**
 * Full rigs.json structure (with version wrapper).
 */
export interface RigsJson {
  version: number;
  rigs: {
    [rigName: string]: RigEntry;
  };
}

/**
 * Result of a scaffolding operation.
 */
export interface ScaffoldResult {
  success: boolean;
  created: string[];
  error?: string;
}

/**
 * Result of a registration operation.
 */
export interface RegisterResult {
  success: boolean;
  error?: string;
}
