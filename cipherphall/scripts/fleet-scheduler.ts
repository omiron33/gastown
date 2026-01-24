#!/usr/bin/env npx ts-node

/**
 * Fleet Scheduler - Parallel Convoy Orchestration for Gastown
 *
 * Manages convoy spawning with configurable concurrency limits.
 * Respects plan dependencies and priorities from master-plan-planner.md.
 *
 * Usage:
 *   npx ts-node scripts/fleet-scheduler.ts --max-parallel 3
 *   npx ts-node scripts/fleet-scheduler.ts --max-parallel 3 --dry-run
 *   npx ts-node scripts/fleet-scheduler.ts --status
 *   npx ts-node scripts/fleet-scheduler.ts --once --max-parallel 3
 */

import * as fs from 'fs';
import * as path from 'path';
import * as yaml from 'yaml';
import { execSync } from 'child_process';

// ============================================================================
// Paths + Environment
// ============================================================================

const MAIN_REPO_PATH = process.env.CIPHERPHALL_REPO_ROOT || process.cwd();
const DEFAULT_TOWN_ROOT = process.env.HOME
  ? path.join(process.env.HOME, 'Code', 'gt')
  : path.resolve(MAIN_REPO_PATH, '..', 'gt');
const GT_TOWN_ROOT = process.env.CIPHERPHALL_GASTOWN_TOWN_ROOT || process.env.GT_TOWN_ROOT || DEFAULT_TOWN_ROOT;
const GT_ENV = { ...process.env, GT_TOWN_ROOT, GT_ROOT: GT_TOWN_ROOT };

// ============================================================================
// Types
// ============================================================================

interface PlanFrontmatter {
  title: string;
  formula: string;
  type?: string;
  version?: number;
  status?: string;
  priority?: number;
  depends_on_plans?: string[];
  convoy?: {
    name: string;
    threat_level?: string;
  };
  phases?: Array<{
    id: string;
    needs?: string[];
  }>;
}

interface PlanInfo {
  file: string;
  slug: string;
  frontmatter: PlanFrontmatter;
  status: 'planned' | 'in_progress' | 'complete' | 'blocked';
  priority: number;
  dependsOn: string[];
}

interface ActiveConvoy {
  id: string;
  name: string;
  status: string;
  progress?: string;
}

interface SchedulerConfig {
  maxParallel: number;
  dryRun: boolean;
  once: boolean;
  pollInterval: number; // seconds
  statusOnly: boolean;
}

// ============================================================================
// Polecat Spawning for True Parallel Execution
// ============================================================================

// Polecat names pool - Gastown auto-allocates from this list
// When slinging to cipherphall/polecats/<name> --create, it spawns a new worker
const POLECAT_NAMES = [
  'alpha', 'bravo', 'charlie', 'delta', 'echo',
  'foxtrot', 'golf', 'hotel', 'india', 'juliet',
];

let currentPolecatIndex = 0;

function getNextPolecatTarget(): string {
  // Use rig-based polecat spawning for true parallelization
  // This creates isolated worktrees and proper agent lifecycle
  const name = POLECAT_NAMES[currentPolecatIndex];
  currentPolecatIndex = (currentPolecatIndex + 1) % POLECAT_NAMES.length;
  return `cipherphall/polecats/${name}`;
}

// Fallback to mayor if polecat spawning fails
function getFallbackTarget(): string {
  return 'mayor';
}

// ============================================================================
// Utilities
// ============================================================================

function extractJsonBlob(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (trimmed.startsWith('{') || trimmed.startsWith('[')) {
    return trimmed;
  }
  const startIdx = trimmed.search(/[\[{]/);
  if (startIdx === -1) return null;
  const startChar = trimmed[startIdx];
  const endChar = startChar === '{' ? '}' : ']';
  let depth = 0;
  for (let i = startIdx; i < trimmed.length; i++) {
    const ch = trimmed[i];
    if (ch === startChar) depth++;
    if (ch === endChar) {
      depth--;
      if (depth === 0) {
        return trimmed.slice(startIdx, i + 1);
      }
    }
  }
  return null;
}

function safeJsonParse<T>(raw: string): T | null {
  const blob = extractJsonBlob(raw);
  if (!blob) return null;
  try {
    return JSON.parse(blob) as T;
  } catch {
    return null;
  }
}

function uniqStrings(values: string[]): string[] {
  return Array.from(new Set(values.filter(Boolean)));
}

function loadBeadsPrefix(): string | null {
  const configPath = path.join(MAIN_REPO_PATH, '.beads', 'config.yaml');
  if (!fs.existsSync(configPath)) return null;
  try {
    const raw = fs.readFileSync(configPath, 'utf-8');
    const config = yaml.parse(raw) as { prefix?: string };
    if (typeof config?.prefix === 'string' && config.prefix.trim()) {
      return config.prefix.trim();
    }
  } catch (e) {
    console.warn('Warning: Failed to read .beads/config.yaml for prefix:', e);
  }
  return null;
}

const BEADS_PREFIX = loadBeadsPrefix();
const ISSUE_PREFIX = BEADS_PREFIX
  ? BEADS_PREFIX.endsWith('-')
    ? BEADS_PREFIX
    : `${BEADS_PREFIX}-`
  : '';

// ============================================================================
// Plan Parsing
// ============================================================================

function parsePlanFrontmatter(filePath: string): PlanFrontmatter | null {
  try {
    const content = fs.readFileSync(filePath, 'utf-8');
    const frontmatterMatch = content.match(/^---\n([\s\S]*?)\n---/);

    if (!frontmatterMatch) {
      return null;
    }

    return yaml.parse(frontmatterMatch[1]) as PlanFrontmatter;
  } catch (e) {
    console.error(`  Error parsing ${filePath}:`, e);
    return null;
  }
}

function extractPlanStatus(filePath: string): 'planned' | 'in_progress' | 'complete' | 'blocked' {
  const content = fs.readFileSync(filePath, 'utf-8');

  // Check status line
  const statusMatch = content.match(/>\s*Status:\s*(\w+)/i);
  if (statusMatch) {
    const status = statusMatch[1].toLowerCase();
    if (status === 'complete' || status === 'completed') return 'complete';
    if (status === 'in_progress' || status === 'in-progress' || status === 'active') return 'in_progress';
    if (status === 'blocked') return 'blocked';
  }

  // Check if all phases have checkmarks
  const phaseHeaders = content.match(/^#{2,3}\s+Phase\s+\d+[^✓✅]*/gm) || [];
  const completedPhases = content.match(/^#{2,3}\s+Phase\s+\d+.*[✓✅]/gm) || [];

  if (phaseHeaders.length > 0 && completedPhases.length === phaseHeaders.length) {
    return 'complete';
  }

  if (completedPhases.length > 0) {
    return 'in_progress';
  }

  return 'planned';
}

function loadAllPlans(): PlanInfo[] {
  const plansDir = path.join(MAIN_REPO_PATH, 'plans');
  const plans: PlanInfo[] = [];

  if (!fs.existsSync(plansDir)) {
    console.error('No plans directory found');
    return [];
  }

  const files = fs.readdirSync(plansDir);

  for (const file of files) {
    if (!file.endsWith('-plan.md')) continue;
    if (file === 'master-plan-planner.md') continue;

    const filePath = path.join(plansDir, file);
    const stat = fs.statSync(filePath);
    if (stat.isDirectory()) continue;

    const frontmatter = parsePlanFrontmatter(filePath);
    if (!frontmatter || !frontmatter.formula) {
      continue; // Skip plans without Gastown frontmatter
    }

    const slug = file.replace('-plan.md', '');
    const status = extractPlanStatus(filePath);

    plans.push({
      file: filePath,
      slug,
      frontmatter,
      status,
      priority: frontmatter.priority || 50, // Default middle priority
      dependsOn: frontmatter.depends_on_plans || [],
    });
  }

  // Sort by priority (lower = higher priority)
  plans.sort((a, b) => a.priority - b.priority);

  return plans;
}

// ============================================================================
// Gastown Integration
// ============================================================================

function getActiveConvoys(): ActiveConvoy[] {
  try {
    const output = execSync('gt convoy list --json', {
      encoding: 'utf-8',
      timeout: 30000,
      cwd: GT_TOWN_ROOT,
      env: GT_ENV,
    });

    const parsed = safeJsonParse<Array<{ id: string; title?: string; name?: string; status?: string }>>(output);
    if (parsed && Array.isArray(parsed)) {
      return parsed.map(entry => ({
        id: entry.id,
        name: entry.title || entry.name || 'unknown',
        status: entry.status || 'open',
      }));
    }

    // Fallback to text parsing if JSON parsing fails
    const convoys: ActiveConvoy[] = [];
    const lines = output.trim().split('\n').filter(l => l.trim());

    for (const line of lines) {
      if (line.includes('No active') || line.startsWith('─') || line.startsWith('│')) {
        continue;
      }

      const parts = line.split(/\s{2,}|\t/).filter(p => p.trim());
      if (parts.length >= 2) {
        convoys.push({
          id: parts[0].trim(),
          name: parts[1]?.trim() || 'unknown',
          status: parts[2]?.trim() || 'active',
          progress: parts[3]?.trim(),
        });
      }
    }

    return convoys;
  } catch (e) {
    console.error('Error getting active convoys:', e);
    return [];
  }
}

function isConvoyRunningForPlan(planSlug: string, convoys: ActiveConvoy[]): boolean {
  const formulaName = planSlug.replace(/-plan$/, '');
  const normalize = (value: string) => value.toLowerCase().replace(/[^a-z0-9]+/g, '');
  const needle = normalize(formulaName);
  return convoys.some(c => normalize(c.name).includes(needle) || normalize(c.id).includes(needle));
}

function parseRootIdFromPour(output: string, fallback: string): string {
  const parsed = safeJsonParse<any>(output);
  if (!parsed) return fallback;

  if (Array.isArray(parsed)) {
    const first = parsed.find(item => item && typeof item.id === 'string');
    return first?.id || fallback;
  }

  if (typeof parsed === 'object') {
    const direct =
      parsed.new_epic_id ||
      parsed.root?.id ||
      parsed.root_id ||
      parsed.mol?.id ||
      parsed.id ||
      parsed.issue?.id;
    if (typeof direct === 'string') return direct;

    if (parsed.id_mapping && typeof parsed.id_mapping === 'object') {
      const mapped = parsed.id_mapping[fallback];
      if (typeof mapped === 'string') return mapped;
    }

    const nested = Object.values(parsed).find(
      value => value && typeof value === 'object' && typeof (value as any).id === 'string'
    ) as { id?: string } | undefined;
    if (nested?.id) return nested.id;
  }

  return fallback;
}

function parseChildrenFromShow(
  output: string,
  rootId: string
): Array<{ id?: string; title?: string; status?: string }> {
  const parsed = safeJsonParse<any>(output);
  if (!parsed) return [];

  if (Array.isArray(parsed)) {
    return parsed;
  }

  if (typeof parsed === 'object') {
    const direct = parsed[rootId];
    if (Array.isArray(direct)) {
      return direct;
    }
    const firstArray = Object.values(parsed).find(value => Array.isArray(value)) as Array<{
      id?: string;
      title?: string;
      status?: string;
    }> | undefined;
    if (firstArray) return firstArray;
  }

  return [];
}

function spawnConvoy(plan: PlanInfo, dryRun: boolean): boolean {
  const formulaName = plan.frontmatter.formula;
  const protoId = ISSUE_PREFIX ? `${ISSUE_PREFIX}${formulaName}` : formulaName;
  const prefixFlag = ISSUE_PREFIX ? `--prefix ${ISSUE_PREFIX}` : '';
  const convoyName = plan.frontmatter.convoy?.name || plan.frontmatter.title;

  console.log(`\n  Spawning convoy for: ${plan.frontmatter.title}`);
  console.log(`    Formula: ${formulaName}`);
  if (ISSUE_PREFIX) {
    console.log(`    Issue prefix: ${ISSUE_PREFIX}`);
  }
  console.log(`    Convoy: ${convoyName}`);

  if (dryRun) {
    const nextPolecat = POLECAT_NAMES[currentPolecatIndex];
    console.log(`    [DRY RUN] Would execute:`);
    console.log(`      1. bd --no-daemon cook ${formulaName} --persist --force${prefixFlag ? ` ${prefixFlag}` : ''}`);
    console.log(`      2. bd --no-daemon mol pour ${protoId} --json`);
    console.log(`      3. bd --no-daemon show --children --json <root-issue-id>`);
    console.log(`      4. gt convoy create "${convoyName}" <root-issue-id> <child-issue-ids...>`);
    console.log(`      5. gt sling <first-phase-issue> cipherphall/polecats/${nextPolecat} --create`);
    console.log(`         (from GT_TOWN_ROOT, spawns isolated polecat worktree)`);
    console.log(`         Polecat rotation: ${POLECAT_NAMES.slice(0, 5).join(' → ')} → ...`);
    currentPolecatIndex = (currentPolecatIndex + 1) % POLECAT_NAMES.length;
    return true;
  }

  try {
    const cookCmd = `bd --no-daemon cook ${formulaName} --persist --force${prefixFlag ? ` ${prefixFlag}` : ''}`;
    const pourCmd = `bd --no-daemon mol pour ${protoId} --json`;

    console.log(`    1/5 Cook: ${cookCmd}`);
    execSync(cookCmd, {
      encoding: 'utf-8',
      timeout: 60000,
      cwd: MAIN_REPO_PATH,
    });

    console.log(`    2/5 Pour: ${pourCmd}`);
    const pourOutput = execSync(pourCmd, {
      encoding: 'utf-8',
      timeout: 60000,
      cwd: MAIN_REPO_PATH,
    });

    const rootId = parseRootIdFromPour(pourOutput, protoId);
    console.log(`    Root issue: ${rootId}`);

    const showCmd = `bd --no-daemon show --children --json ${rootId}`;
    console.log(`    3/5 Children: ${showCmd}`);
    const childrenOutput = execSync(showCmd, {
      encoding: 'utf-8',
      timeout: 60000,
      cwd: MAIN_REPO_PATH,
    });
    const children = parseChildrenFromShow(childrenOutput, rootId);
    const childIds = children.map(child => child.id || '').filter(Boolean);

    if (childIds.length === 0) {
      console.warn(`    Warning: No child issues found for ${rootId}. Convoy will track only root.`);
    }

    const convoyIssues = uniqStrings([rootId, ...childIds]);
    const convoyCmd = `gt convoy create "${convoyName}" ${convoyIssues.join(' ')}`;

    console.log(`    4/5 Convoy: ${convoyCmd}`);
    try {
      execSync(convoyCmd, {
        encoding: 'utf-8',
        timeout: 180000,
        cwd: GT_TOWN_ROOT,
        env: GT_ENV,
        stdio: 'inherit',
      });
    } catch (error: any) {
      if (error?.code === 'ETIMEDOUT' || error?.errno === -60) {
        console.warn('    Warning: gt convoy create timed out; continuing to sling.');
      } else {
        throw error;
      }
    }

    const openChildren = children.filter(child => child.status !== 'closed');
    const candidates = openChildren.length > 0 ? openChildren : children;
    const candidateIds = candidates.map(child => child.id || '').filter(Boolean);

    const firstPhaseId =
      candidateIds.find(id => id.endsWith('.phase-1')) ||
      candidates.find(child => child.title?.toLowerCase().startsWith('phase 1'))?.id ||
      candidateIds[0];

    if (!firstPhaseId) {
      throw new Error(`No phase issue found to sling for ${rootId}`);
    }

    // Try spawning a polecat for true parallel execution
    const polecatTarget = getNextPolecatTarget();
    const slingCmd = `gt sling ${firstPhaseId} ${polecatTarget} --create --no-convoy`;
    console.log(`    5/5 Sling: ${slingCmd}`);
    console.log(`        (spawning polecat from GT_TOWN_ROOT for proper worktree isolation)`);

    try {
      execSync(slingCmd, {
        encoding: 'utf-8',
        timeout: 120000, // Longer timeout for polecat spawn
        cwd: GT_TOWN_ROOT, // CRITICAL: Must run from gt town, not repo
        env: GT_ENV,
        stdio: 'inherit',
      });
      console.log(`    Convoy spawned with polecat successfully`);
    } catch (slingError: any) {
      // Fallback to mayor if polecat spawning fails
      console.warn(`    Polecat spawn failed, falling back to mayor...`);
      const fallbackCmd = `gt sling ${firstPhaseId} ${getFallbackTarget()} --no-convoy`;
      console.log(`    5/5 Fallback: ${fallbackCmd}`);
      execSync(fallbackCmd, {
        encoding: 'utf-8',
        timeout: 60000,
        cwd: GT_TOWN_ROOT,
        env: GT_ENV,
        stdio: 'inherit',
      });
      console.log(`    Convoy spawned with mayor fallback`);
    }

    return true;
  } catch (e) {
    console.error(`    Error spawning convoy:`, e);
    return false;
  }
}

// ============================================================================
// Dependency Resolution
// ============================================================================

function areDependenciesSatisfied(plan: PlanInfo, allPlans: PlanInfo[]): boolean {
  if (plan.dependsOn.length === 0) {
    return true;
  }

  for (const depSlug of plan.dependsOn) {
    const depPlan = allPlans.find(p =>
      p.slug === depSlug ||
      p.slug === depSlug.replace(/-plan$/, '') ||
      p.frontmatter.formula === depSlug
    );

    if (!depPlan) {
      console.warn(`    Warning: Dependency ${depSlug} not found for ${plan.slug}`);
      continue;
    }

    if (depPlan.status !== 'complete') {
      return false;
    }
  }

  return true;
}

function getEligiblePlans(plans: PlanInfo[], activeConvoys: ActiveConvoy[]): PlanInfo[] {
  return plans.filter(plan => {
    // Skip completed plans
    if (plan.status === 'complete') {
      return false;
    }

    // Skip blocked plans
    if (plan.status === 'blocked') {
      return false;
    }

    // Skip plans already running
    if (isConvoyRunningForPlan(plan.slug, activeConvoys)) {
      return false;
    }

    // Check dependencies
    if (!areDependenciesSatisfied(plan, plans)) {
      return false;
    }

    return true;
  });
}

// ============================================================================
// Status Display
// ============================================================================

function displayStatus(plans: PlanInfo[], activeConvoys: ActiveConvoy[]): void {
  console.log('\n' + '='.repeat(70));
  console.log('FLEET STATUS');
  console.log('='.repeat(70));

  console.log(`\nActive Convoys: ${activeConvoys.length}`);
  if (activeConvoys.length > 0) {
    for (const convoy of activeConvoys) {
      console.log(`  - ${convoy.name} (${convoy.id}) [${convoy.status}] ${convoy.progress || ''}`);
    }
  }

  const complete = plans.filter(p => p.status === 'complete');
  const inProgress = plans.filter(p => p.status === 'in_progress');
  const planned = plans.filter(p => p.status === 'planned');
  const blocked = plans.filter(p => p.status === 'blocked');

  console.log(`\nPlan Status Summary:`);
  console.log(`  Complete:    ${complete.length}`);
  console.log(`  In Progress: ${inProgress.length}`);
  console.log(`  Planned:     ${planned.length}`);
  console.log(`  Blocked:     ${blocked.length}`);

  const eligible = getEligiblePlans(plans, activeConvoys);
  console.log(`\nEligible for Execution: ${eligible.length}`);
  for (const plan of eligible.slice(0, 10)) {
    const deps = plan.dependsOn.length > 0 ? ` (needs: ${plan.dependsOn.join(', ')})` : '';
    console.log(`  [P${plan.priority}] ${plan.frontmatter.title}${deps}`);
  }
  if (eligible.length > 10) {
    console.log(`  ... and ${eligible.length - 10} more`);
  }

  console.log('\n' + '='.repeat(70));
}

// ============================================================================
// Resilience: Stale Convoy and Orphan Recovery
// ============================================================================

function cleanupStaleHooks(): void {
  try {
    console.log(`  Running stale hooks cleanup...`);
    execSync('gt deacon stale-hooks', {
      encoding: 'utf-8',
      timeout: 30000,
      cwd: GT_TOWN_ROOT,
      env: GT_ENV,
      stdio: 'pipe',
    });
  } catch (e) {
    // Ignore errors - stale-hooks is best-effort
  }
}

function checkStrandedConvoys(): void {
  try {
    const output = execSync('gt convoy stranded 2>/dev/null || true', {
      encoding: 'utf-8',
      timeout: 30000,
      cwd: GT_TOWN_ROOT,
      env: GT_ENV,
    });
    if (output.includes('stranded')) {
      console.log(`  ⚠️  Stranded convoys detected - may need manual intervention`);
    }
  } catch (e) {
    // Ignore errors
  }
}

function cleanupStalePolecat(): void {
  try {
    const output = execSync('gt polecat stale cipherphall 2>/dev/null || true', {
      encoding: 'utf-8',
      timeout: 30000,
      cwd: GT_TOWN_ROOT,
      env: GT_ENV,
    });
    if (output.trim()) {
      console.log(`  ⚠️  Stale polecats detected:`);
      console.log(output.trim().split('\n').map(l => `      ${l}`).join('\n'));
    }
  } catch (e) {
    // Ignore errors
  }
}

function runResilienceChecks(): void {
  cleanupStaleHooks();
  checkStrandedConvoys();
  cleanupStalePolecat();
}

// ============================================================================
// Main Scheduler Loop
// ============================================================================

async function runSchedulerOnce(config: SchedulerConfig): Promise<void> {
  console.log(`\n[${new Date().toISOString()}] Scheduler tick`);

  // Run resilience checks every tick
  if (!config.dryRun && !config.statusOnly) {
    runResilienceChecks();
  }

  const plans = loadAllPlans();
  console.log(`  Loaded ${plans.length} plans with Gastown frontmatter`);

  const activeConvoys = getActiveConvoys();
  console.log(`  Active convoys: ${activeConvoys.length}`);

  if (config.statusOnly) {
    displayStatus(plans, activeConvoys);
    return;
  }

  // Check if we can spawn more convoys
  const slotsAvailable = config.maxParallel - activeConvoys.length;

  if (slotsAvailable <= 0) {
    console.log(`  At capacity (${config.maxParallel} convoys). Waiting...`);
    return;
  }

  console.log(`  Slots available: ${slotsAvailable}`);

  // Get eligible plans (not complete, not running, deps satisfied)
  const eligible = getEligiblePlans(plans, activeConvoys);
  console.log(`  Eligible plans: ${eligible.length}`);

  if (eligible.length === 0) {
    const incomplete = plans.filter(p => p.status !== 'complete');
    if (incomplete.length === 0) {
      console.log('\n  ALL PLANS COMPLETE! Fleet execution finished.');
    } else {
      console.log(`  No eligible plans (${incomplete.length} incomplete, waiting on deps or blocked)`);
    }
    return;
  }

  // Spawn convoys up to available slots
  const toSpawn = eligible.slice(0, slotsAvailable);

  for (const plan of toSpawn) {
    spawnConvoy(plan, config.dryRun);
  }
}

async function runSchedulerLoop(config: SchedulerConfig): Promise<void> {
  console.log('='.repeat(70));
  console.log('FLEET SCHEDULER');
  console.log('='.repeat(70));
  console.log(`  Max parallel convoys: ${config.maxParallel}`);
  console.log(`  Poll interval: ${config.pollInterval}s`);
  console.log(`  Dry run: ${config.dryRun}`);
  console.log('='.repeat(70));

  if (config.once) {
    await runSchedulerOnce(config);
    return;
  }

  // Run initial tick
  await runSchedulerOnce(config);

  // Set up polling loop
  const intervalMs = config.pollInterval * 1000;

  console.log(`\nScheduler running. Press Ctrl+C to stop.`);
  console.log(`Polling every ${config.pollInterval} seconds...`);

  setInterval(async () => {
    await runSchedulerOnce(config);
  }, intervalMs);
}

// ============================================================================
// CLI
// ============================================================================

function parseArgs(): SchedulerConfig {
  const args = process.argv.slice(2);

  const config: SchedulerConfig = {
    maxParallel: 3,
    dryRun: false,
    once: false,
    pollInterval: 60,
    statusOnly: false,
  };

  for (let i = 0; i < args.length; i++) {
    const arg = args[i];

    if (arg === '--max-parallel' || arg === '-p') {
      config.maxParallel = parseInt(args[++i], 10) || 3;
    } else if (arg === '--mode' || arg === '-m') {
      const mode = args[++i]?.toLowerCase();
      if (mode === 'sloth') {
        config.maxParallel = 1;
      } else if (mode === 'normal') {
        config.maxParallel = 3;
      } else if (mode === 'beast') {
        config.maxParallel = 5;
      } else {
        console.error(`Unknown mode: ${mode}. Use sloth, normal, or beast.`);
        process.exit(1);
      }
    } else if (arg === '--dry-run' || arg === '-n') {
      config.dryRun = true;
    } else if (arg === '--once' || arg === '-1') {
      config.once = true;
    } else if (arg === '--interval' || arg === '-i') {
      config.pollInterval = parseInt(args[++i], 10) || 60;
    } else if (arg === '--status' || arg === '-s') {
      config.statusOnly = true;
      config.once = true;
    } else if (arg === '--help' || arg === '-h') {
      console.log(`
Fleet Scheduler - Parallel Convoy Orchestration

Usage:
  npx ts-node scripts/fleet-scheduler.ts [options]

Options:
  --max-parallel, -p <n>   Max concurrent convoys (default: 3)
  --mode, -m <mode>        Execution mode: sloth (1), normal (3), beast (5)
  --dry-run, -n            Show what would be spawned without executing
  --once, -1               Run once and exit (don't loop)
  --interval, -i <s>       Poll interval in seconds (default: 60)
  --status, -s             Show status and exit
  --help, -h               Show this help

Modes:
  sloth   - 1 convoy at a time (careful, sequential)
  normal  - 3 convoys in parallel (balanced)
  beast   - 5 convoys in parallel (maximum throughput)

Examples:
  # Run in normal mode (3 parallel convoys)
  npx ts-node scripts/fleet-scheduler.ts --mode normal

  # Run in beast mode with dry-run
  npx ts-node scripts/fleet-scheduler.ts --mode beast --dry-run

  # Just show current status
  npx ts-node scripts/fleet-scheduler.ts --status

  # Run once (for cron or external scheduler)
  npx ts-node scripts/fleet-scheduler.ts --once --mode normal
`);
      process.exit(0);
    }
  }

  return config;
}

// Main
const config = parseArgs();
runSchedulerLoop(config).catch(e => {
  console.error('Scheduler error:', e);
  process.exit(1);
});
