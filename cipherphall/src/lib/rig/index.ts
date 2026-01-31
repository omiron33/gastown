/**
 * Rig Onboarding Pipeline
 *
 * Library for validating, scaffolding, and registering new Gastown rigs.
 *
 * Usage:
 * ```typescript
 * import {
 *   validateRigPath,
 *   validatePrefix,
 *   validateRigName,
 *   scaffoldRig,
 *   registerRig,
 *   loadRigsJson,
 * } from '@/lib/rig';
 *
 * // Validate a potential rig
 * const pathResult = await validateRigPath('/path/to/repo');
 * if (!pathResult.valid) {
 *   console.error(pathResult.error);
 * }
 *
 * // Load existing rigs for prefix validation
 * const existingRigs = await loadRigsJson('/path/to/town');
 *
 * // Validate prefix
 * const prefixResult = validatePrefix('mp', existingRigs);
 *
 * // Scaffold the rig
 * const scaffoldResult = await scaffoldRig('/path/to/repo', {
 *   prefix: 'mp',
 *   minimal: false,
 *   withClaude: true,
 * });
 *
 * // Register in rigs.json
 * const registerResult = await registerRig(
 *   '/path/to/town',
 *   'my-project',
 *   '/path/to/repo',
 *   'mp'
 * );
 * ```
 */

// Types
export type {
  ValidationResult,
  ScaffoldOptions,
  ScaffoldResult,
  RegisterResult,
  BeadsConfig,
  BeadsMetadata,
  RigEntry,
  RigsJson,
} from './types';

// Validation
export {
  validateRigPath,
  validatePrefix,
  validateRigName,
  getExistingPrefixes,
  suggestPrefix,
} from './validate';

// Scaffolding
export { scaffoldRig, checkExistingScaffold } from './scaffold';

// Registration
export {
  loadRigsJson,
  saveRigsJson,
  registerRig,
  unregisterRig,
  getRigPath,
  findTownPath,
} from './register';

// Templates
export { generateCLAUDEmd, generateAGENTSmd, generateBeadsGitignore } from './templates';
