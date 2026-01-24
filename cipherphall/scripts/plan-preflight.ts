#!/usr/bin/env npx ts-node

/**
 * Plan Preflight Validation
 *
 * Pre-execution validation that catches issues before committing resources.
 * Scores plans on structure, dependencies, clarity, and risk.
 *
 * Usage:
 *   npx ts-node scripts/plan-preflight.ts <plan-file-or-slug>
 *   npx ts-node scripts/plan-preflight.ts --all
 *   npx ts-node scripts/plan-preflight.ts --eligible
 *   npx ts-node scripts/plan-preflight.ts --json combat-system-plan
 */

import * as fs from 'fs';
import * as path from 'path';
import * as yaml from 'yaml';

// ============================================================================
// Types
// ============================================================================

interface PlanFrontmatter {
  title?: string;
  formula?: string;
  type?: string;
  version?: number;
  priority?: number;
  fleet_mode?: 'auto' | 'manual_only' | 'skip';
  depends_on_plans?: string[];
  convoy?: {
    name?: string;
    threat_level?: string;
  };
  gates?: Array<{
    after: string;
    type: string;
    command?: string;
  }>;
  phases?: Array<{
    id: string;
    needs?: string[];
    parallel?: boolean;
  }>;
}

interface ValidationIssue {
  severity: 'error' | 'warning' | 'info';
  category: 'structure' | 'dependencies' | 'clarity' | 'risk';
  message: string;
  line?: number;
}

interface PhaseInfo {
  id: string;
  name: string;
  line: number;
  tasks: string[];
  hasAnchor: boolean;
  isComplete: boolean;
}

interface ValidationResult {
  file: string;
  title: string;
  formula: string;
  fleetMode: string;
  issues: ValidationIssue[];
  scores: {
    structure: number;
    dependencies: number;
    clarity: number;
    risk: number;
    total: number;
  };
  rating: 'excellent' | 'good' | 'fair' | 'poor';
  recommendation: string;
  phases: PhaseInfo[];
}

// ============================================================================
// Validation Weights
// ============================================================================

const WEIGHTS = {
  structure: 0.30,
  dependencies: 0.20,
  clarity: 0.25,
  risk: 0.25,
};

// ============================================================================
// Plan Parsing
// ============================================================================

function parsePlan(filePath: string): { frontmatter: PlanFrontmatter | null; content: string; lines: string[] } {
  const content = fs.readFileSync(filePath, 'utf-8');
  const lines = content.split('\n');

  const frontmatterMatch = content.match(/^---\n([\s\S]*?)\n---/);
  let frontmatter: PlanFrontmatter | null = null;

  if (frontmatterMatch) {
    try {
      frontmatter = yaml.parse(frontmatterMatch[1]) as PlanFrontmatter;
    } catch (e) {
      // Invalid YAML
    }
  }

  return { frontmatter, content, lines };
}

function extractPhases(content: string, lines: string[]): PhaseInfo[] {
  const phases: PhaseInfo[] = [];
  let currentPhase: PhaseInfo | null = null;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];

    // Match phase headers: ## Phase 1, ### Phase 1 – Name, etc.
    const phaseMatch = line.match(/^#{2,3}\s+Phase\s+(\d+)[^{]*(?:\{#([\w-]+)\})?/i);
    if (phaseMatch) {
      if (currentPhase) {
        phases.push(currentPhase);
      }

      const phaseNum = phaseMatch[1];
      const anchor = phaseMatch[2];
      const isComplete = line.includes('✅') || line.includes('✓');

      currentPhase = {
        id: anchor || `phase-${phaseNum}`,
        name: line.replace(/^#+\s+/, '').replace(/\{#[\w-]+\}/, '').trim(),
        line: i + 1,
        tasks: [],
        hasAnchor: !!anchor,
        isComplete,
      };
      continue;
    }

    // Match tasks: - [ ] or - [x]
    if (currentPhase) {
      const taskMatch = line.match(/^\s*-\s+\[[ x]\]\s+(.+)/i);
      if (taskMatch) {
        currentPhase.tasks.push(taskMatch[1]);
      }
    }
  }

  if (currentPhase) {
    phases.push(currentPhase);
  }

  return phases;
}

// ============================================================================
// Validation Functions
// ============================================================================

function validateStructure(
  frontmatter: PlanFrontmatter | null,
  content: string,
  phases: PhaseInfo[],
  filePath: string
): { score: number; issues: ValidationIssue[] } {
  const issues: ValidationIssue[] = [];
  let score = 100;

  // Check frontmatter exists
  if (!frontmatter) {
    issues.push({
      severity: 'error',
      category: 'structure',
      message: 'Missing YAML frontmatter',
    });
    score -= 40;
  } else {
    // Required fields
    if (!frontmatter.title) {
      issues.push({ severity: 'error', category: 'structure', message: 'Missing title field' });
      score -= 10;
    }
    if (!frontmatter.formula) {
      issues.push({ severity: 'error', category: 'structure', message: 'Missing formula field' });
      score -= 15;
    }
    if (!frontmatter.type) {
      issues.push({ severity: 'warning', category: 'structure', message: 'Missing type field' });
      score -= 5;
    }
    if (!frontmatter.convoy?.name) {
      issues.push({ severity: 'warning', category: 'structure', message: 'Missing convoy.name field' });
      score -= 5;
    }
    if (!frontmatter.phases || frontmatter.phases.length === 0) {
      issues.push({ severity: 'error', category: 'structure', message: 'Missing phases array in frontmatter' });
      score -= 15;
    }
    if (frontmatter.priority === undefined) {
      issues.push({ severity: 'info', category: 'structure', message: 'Missing priority field (defaulting to 50)' });
      score -= 2;
    }
    if (!frontmatter.fleet_mode) {
      issues.push({ severity: 'info', category: 'structure', message: 'Missing fleet_mode field (defaulting to auto)' });
      score -= 2;
    }
  }

  // Check formula file exists
  if (frontmatter?.formula) {
    const formulaPath = path.join('formulas', `${frontmatter.formula}.formula.toml`);
    if (!fs.existsSync(formulaPath)) {
      issues.push({
        severity: 'warning',
        category: 'structure',
        message: `Formula file not found: ${formulaPath}`,
      });
      score -= 10;
    }
  }

  // Check phase anchors match frontmatter
  if (frontmatter?.phases && phases.length > 0) {
    const fmPhaseIds = new Set(frontmatter.phases.map(p => p.id));
    const contentPhaseIds = new Set(phases.map(p => p.id));

    for (const phase of phases) {
      if (!phase.hasAnchor) {
        issues.push({
          severity: 'warning',
          category: 'structure',
          message: `Phase "${phase.name}" missing anchor {#${phase.id}}`,
          line: phase.line,
        });
        score -= 3;
      }
      if (!fmPhaseIds.has(phase.id)) {
        issues.push({
          severity: 'warning',
          category: 'structure',
          message: `Phase "${phase.id}" in content but not in frontmatter phases`,
          line: phase.line,
        });
        score -= 5;
      }
    }

    for (const fmPhase of frontmatter.phases) {
      if (!contentPhaseIds.has(fmPhase.id)) {
        issues.push({
          severity: 'warning',
          category: 'structure',
          message: `Phase "${fmPhase.id}" in frontmatter but not found in content`,
        });
        score -= 5;
      }
    }
  }

  // Check for status line
  if (!content.match(/>\s*\*?\*?Status:/i)) {
    issues.push({ severity: 'info', category: 'structure', message: 'Missing Status line' });
    score -= 2;
  }

  return { score: Math.max(0, score), issues };
}

function validateDependencies(
  frontmatter: PlanFrontmatter | null,
  allPlanSlugs: Set<string>
): { score: number; issues: ValidationIssue[] } {
  const issues: ValidationIssue[] = [];
  let score = 100;

  if (!frontmatter?.depends_on_plans || frontmatter.depends_on_plans.length === 0) {
    // No dependencies is fine
    return { score, issues };
  }

  for (const dep of frontmatter.depends_on_plans) {
    const depSlug = dep.replace(/-plan$/, '');
    if (!allPlanSlugs.has(depSlug) && !allPlanSlugs.has(dep)) {
      issues.push({
        severity: 'error',
        category: 'dependencies',
        message: `Dependency "${dep}" not found in plans/`,
      });
      score -= 20;
    }
  }

  // Check for circular dependencies (basic check)
  if (frontmatter.phases) {
    const phaseIds = new Set(frontmatter.phases.map(p => p.id));
    for (const phase of frontmatter.phases) {
      if (phase.needs) {
        for (const need of phase.needs) {
          if (!phaseIds.has(need)) {
            issues.push({
              severity: 'warning',
              category: 'dependencies',
              message: `Phase "${phase.id}" depends on unknown phase "${need}"`,
            });
            score -= 10;
          }
        }
      }
    }
  }

  return { score: Math.max(0, score), issues };
}

function validateClarity(
  content: string,
  phases: PhaseInfo[],
  lines: string[]
): { score: number; issues: ValidationIssue[] } {
  const issues: ValidationIssue[] = [];
  let score = 100;

  // Check for unclear markers
  const unclearPatterns = [
    { pattern: /\bTBD\b/gi, name: 'TBD' },
    { pattern: /\bTODO\b/gi, name: 'TODO' },
    { pattern: /\?\?\?/g, name: '???' },
    { pattern: /\bfigure out\b/gi, name: '"figure out"' },
    { pattern: /\bsomehow\b/gi, name: '"somehow"' },
    { pattern: /\bmaybe\b/gi, name: '"maybe"' },
  ];

  for (const { pattern, name } of unclearPatterns) {
    const matches = content.match(pattern);
    if (matches && matches.length > 0) {
      issues.push({
        severity: 'warning',
        category: 'clarity',
        message: `Found ${matches.length} unclear marker(s): ${name}`,
      });
      score -= Math.min(15, matches.length * 3);
    }
  }

  // Check task specificity
  const vagueTaskPatterns = [
    /^implement\s+\w+$/i,
    /^add\s+\w+$/i,
    /^create\s+\w+$/i,
    /^fix\s+\w+$/i,
    /^update\s+\w+$/i,
  ];

  let vagueTaskCount = 0;
  for (const phase of phases) {
    for (const task of phase.tasks) {
      for (const pattern of vagueTaskPatterns) {
        if (pattern.test(task) && task.split(' ').length <= 3) {
          vagueTaskCount++;
          break;
        }
      }
    }
  }

  if (vagueTaskCount > 0) {
    issues.push({
      severity: 'warning',
      category: 'clarity',
      message: `Found ${vagueTaskCount} potentially vague task(s) (single-word actions)`,
    });
    score -= Math.min(20, vagueTaskCount * 4);
  }

  // Check for outcomes section
  if (!content.match(/^##\s+Outcomes?/im)) {
    issues.push({
      severity: 'info',
      category: 'clarity',
      message: 'Missing Outcomes section',
    });
    score -= 5;
  }

  // Check for scope section
  if (!content.match(/^##\s+Scope/im)) {
    issues.push({
      severity: 'info',
      category: 'clarity',
      message: 'Missing Scope section',
    });
    score -= 5;
  }

  // Check file path references
  const filePathPattern = /`([^`]*\.(ts|tsx|rs|py|md|json|toml))`/g;
  let match;
  let missingFiles = 0;
  const checkedPaths = new Set<string>();

  while ((match = filePathPattern.exec(content)) !== null) {
    const filePath = match[1];
    if (checkedPaths.has(filePath)) continue;
    checkedPaths.add(filePath);

    // Skip paths that look like examples or patterns
    if (filePath.includes('{') || filePath.includes('*') || filePath.includes('<')) continue;

    // Only check paths that look like they should exist
    if (filePath.startsWith('src/') || filePath.startsWith('src-tauri/') || filePath.startsWith('scripts/')) {
      if (!fs.existsSync(filePath)) {
        missingFiles++;
        if (missingFiles <= 3) {
          issues.push({
            severity: 'info',
            category: 'clarity',
            message: `Referenced file may not exist: ${filePath}`,
          });
        }
      }
    }
  }

  if (missingFiles > 3) {
    issues.push({
      severity: 'info',
      category: 'clarity',
      message: `... and ${missingFiles - 3} more potentially missing files`,
    });
  }

  if (missingFiles > 0) {
    score -= Math.min(15, missingFiles * 2);
  }

  return { score: Math.max(0, score), issues };
}

function validateRisk(
  frontmatter: PlanFrontmatter | null,
  phases: PhaseInfo[],
  content: string
): { score: number; issues: ValidationIssue[] } {
  const issues: ValidationIssue[] = [];
  let score = 100;

  // Check fleet_mode appropriateness
  const fleetMode = frontmatter?.fleet_mode || 'auto';

  // Look for external API/cost indicators
  const externalIndicators = [
    { pattern: /openai|tripo|anthropic|api[_\s]?key/gi, name: 'External API' },
    { pattern: /blender|\.blend\b/gi, name: 'Blender' },
    { pattern: /manual\s+review|human\s+review/gi, name: 'Manual review' },
    { pattern: /production|deploy|release/gi, name: 'Production deployment' },
  ];

  for (const { pattern, name } of externalIndicators) {
    if (pattern.test(content) && fleetMode === 'auto') {
      issues.push({
        severity: 'warning',
        category: 'risk',
        message: `Plan references ${name} but fleet_mode is "auto" - consider "manual_only"`,
      });
      score -= 10;
    }
  }

  // Check phase sizes
  const largePhases = phases.filter(p => p.tasks.length > 6 && !p.isComplete);
  if (largePhases.length > 0) {
    for (const phase of largePhases) {
      issues.push({
        severity: 'warning',
        category: 'risk',
        message: `Phase "${phase.name}" has ${phase.tasks.length} tasks (consider splitting)`,
        line: phase.line,
      });
    }
    score -= Math.min(20, largePhases.length * 5);
  }

  // Check for gates between large implementation phases
  if (frontmatter?.phases && frontmatter.phases.length > 3) {
    const gates = frontmatter.gates || [];
    const gateAfters = new Set(gates.map(g => g.after));

    // Find implementation phases (usually phase-2, phase-3, etc.)
    const implPhases = frontmatter.phases.filter((_, i) => i > 0 && i < frontmatter.phases!.length - 1);

    if (implPhases.length > 2) {
      let hasGate = false;
      for (const phase of implPhases) {
        if (gateAfters.has(phase.id)) {
          hasGate = true;
          break;
        }
      }

      if (!hasGate) {
        issues.push({
          severity: 'info',
          category: 'risk',
          message: 'No gates between implementation phases - consider adding build/test checkpoints',
        });
        score -= 10;
      }
    }
  }

  // Check threat level
  if (!frontmatter?.convoy?.threat_level) {
    issues.push({
      severity: 'info',
      category: 'risk',
      message: 'Missing convoy.threat_level (defaulting to standard)',
    });
    score -= 3;
  }

  // Check for risks section
  if (!content.match(/^##\s+Risks?/im)) {
    issues.push({
      severity: 'info',
      category: 'risk',
      message: 'Missing Risks section',
    });
    score -= 5;
  }

  return { score: Math.max(0, score), issues };
}

// ============================================================================
// Main Validation
// ============================================================================

function validatePlan(filePath: string, allPlanSlugs: Set<string>): ValidationResult {
  const { frontmatter, content, lines } = parsePlan(filePath);
  const phases = extractPhases(content, lines);

  const structure = validateStructure(frontmatter, content, phases, filePath);
  const dependencies = validateDependencies(frontmatter, allPlanSlugs);
  const clarity = validateClarity(content, phases, lines);
  const risk = validateRisk(frontmatter, phases, content);

  const scores = {
    structure: structure.score,
    dependencies: dependencies.score,
    clarity: clarity.score,
    risk: risk.score,
    total: Math.round(
      structure.score * WEIGHTS.structure +
      dependencies.score * WEIGHTS.dependencies +
      clarity.score * WEIGHTS.clarity +
      risk.score * WEIGHTS.risk
    ),
  };

  const issues = [
    ...structure.issues,
    ...dependencies.issues,
    ...clarity.issues,
    ...risk.issues,
  ];

  let rating: ValidationResult['rating'];
  let recommendation: string;

  if (scores.total >= 90) {
    rating = 'excellent';
    recommendation = 'Ready for fleet execution';
  } else if (scores.total >= 70) {
    rating = 'good';
    recommendation = 'Minor issues - likely to succeed';
  } else if (scores.total >= 50) {
    rating = 'fair';
    recommendation = 'Review recommended before execution';
  } else {
    rating = 'poor';
    recommendation = 'Significant issues - manual review required';
  }

  return {
    file: filePath,
    title: frontmatter?.title || path.basename(filePath, '.md'),
    formula: frontmatter?.formula || 'unknown',
    fleetMode: frontmatter?.fleet_mode || 'auto',
    issues,
    scores,
    rating,
    recommendation,
    phases,
  };
}

function getAllPlanSlugs(): Set<string> {
  const slugs = new Set<string>();
  const plansDir = 'plans';

  if (!fs.existsSync(plansDir)) return slugs;

  const files = fs.readdirSync(plansDir);
  for (const file of files) {
    if (file.endsWith('.md') && !file.startsWith('.')) {
      slugs.add(file.replace('-plan.md', '').replace('.md', ''));
    }
  }

  return slugs;
}

// ============================================================================
// Output Formatting
// ============================================================================

const COLORS = {
  reset: '\x1b[0m',
  red: '\x1b[31m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  cyan: '\x1b[36m',
  gray: '\x1b[90m',
  bold: '\x1b[1m',
};

function formatResult(result: ValidationResult, verbose: boolean = true): string {
  const lines: string[] = [];

  const scoreColor = result.scores.total >= 90 ? COLORS.green :
    result.scores.total >= 70 ? COLORS.cyan :
    result.scores.total >= 50 ? COLORS.yellow : COLORS.red;

  lines.push('');
  lines.push(`${COLORS.bold}${result.title}${COLORS.reset}`);
  lines.push(`${COLORS.gray}${result.file}${COLORS.reset}`);
  lines.push('');

  // Score breakdown
  lines.push(`${COLORS.bold}Scores:${COLORS.reset}`);
  lines.push(`  Structure:    ${formatScore(result.scores.structure)}`);
  lines.push(`  Dependencies: ${formatScore(result.scores.dependencies)}`);
  lines.push(`  Clarity:      ${formatScore(result.scores.clarity)}`);
  lines.push(`  Risk:         ${formatScore(result.scores.risk)}`);
  lines.push(`  ${COLORS.bold}Total:        ${scoreColor}${result.scores.total}/100${COLORS.reset} (${result.rating.toUpperCase()})`);
  lines.push('');

  // Issues
  if (result.issues.length > 0) {
    const errors = result.issues.filter(i => i.severity === 'error');
    const warnings = result.issues.filter(i => i.severity === 'warning');
    const infos = result.issues.filter(i => i.severity === 'info');

    if (errors.length > 0) {
      lines.push(`${COLORS.red}✗ Errors (${errors.length}):${COLORS.reset}`);
      for (const issue of errors) {
        const loc = issue.line ? ` (line ${issue.line})` : '';
        lines.push(`  ${issue.message}${loc}`);
      }
    }

    if (warnings.length > 0) {
      lines.push(`${COLORS.yellow}⚠ Warnings (${warnings.length}):${COLORS.reset}`);
      for (const issue of warnings) {
        const loc = issue.line ? ` (line ${issue.line})` : '';
        lines.push(`  ${issue.message}${loc}`);
      }
    }

    if (verbose && infos.length > 0) {
      lines.push(`${COLORS.blue}ℹ Info (${infos.length}):${COLORS.reset}`);
      for (const issue of infos) {
        lines.push(`  ${issue.message}`);
      }
    }
  } else {
    lines.push(`${COLORS.green}✓ No issues found${COLORS.reset}`);
  }

  lines.push('');
  lines.push(`${COLORS.bold}Recommendation:${COLORS.reset} ${result.recommendation}`);

  return lines.join('\n');
}

function formatScore(score: number): string {
  const color = score >= 90 ? COLORS.green :
    score >= 70 ? COLORS.cyan :
    score >= 50 ? COLORS.yellow : COLORS.red;
  return `${color}${score}${COLORS.reset}`;
}

function formatSummary(results: ValidationResult[]): string {
  const lines: string[] = [];

  lines.push('');
  lines.push('═'.repeat(70));
  lines.push(`${COLORS.bold}PREFLIGHT SUMMARY${COLORS.reset}`);
  lines.push('═'.repeat(70));

  const excellent = results.filter(r => r.rating === 'excellent');
  const good = results.filter(r => r.rating === 'good');
  const fair = results.filter(r => r.rating === 'fair');
  const poor = results.filter(r => r.rating === 'poor');

  lines.push('');
  lines.push(`Plans Analyzed: ${results.length}`);
  lines.push(`  ${COLORS.green}Excellent:${COLORS.reset} ${excellent.length}`);
  lines.push(`  ${COLORS.cyan}Good:${COLORS.reset}      ${good.length}`);
  lines.push(`  ${COLORS.yellow}Fair:${COLORS.reset}      ${fair.length}`);
  lines.push(`  ${COLORS.red}Poor:${COLORS.reset}      ${poor.length}`);

  if (poor.length > 0) {
    lines.push('');
    lines.push(`${COLORS.red}Plans requiring attention:${COLORS.reset}`);
    for (const result of poor) {
      lines.push(`  ✗ ${result.title} (${result.scores.total}/100)`);
    }
  }

  if (fair.length > 0) {
    lines.push('');
    lines.push(`${COLORS.yellow}Plans to review:${COLORS.reset}`);
    for (const result of fair) {
      lines.push(`  ⚠ ${result.title} (${result.scores.total}/100)`);
    }
  }

  const avgScore = Math.round(results.reduce((sum, r) => sum + r.scores.total, 0) / results.length);
  lines.push('');
  lines.push(`${COLORS.bold}Average Score: ${avgScore}/100${COLORS.reset}`);
  lines.push('═'.repeat(70));

  return lines.join('\n');
}

// ============================================================================
// CLI
// ============================================================================

function parseArgs(): { files: string[]; all: boolean; eligible: boolean; json: boolean; verbose: boolean } {
  const args = process.argv.slice(2);
  const result = { files: [] as string[], all: false, eligible: false, json: false, verbose: true };

  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    if (arg === '--all' || arg === '-a') {
      result.all = true;
    } else if (arg === '--eligible' || arg === '-e') {
      result.eligible = true;
    } else if (arg === '--json' || arg === '-j') {
      result.json = true;
    } else if (arg === '--quiet' || arg === '-q') {
      result.verbose = false;
    } else if (arg === '--help' || arg === '-h') {
      console.log(`
Plan Preflight Validation

Usage:
  npx ts-node scripts/plan-preflight.ts <plan-file-or-slug>
  npx ts-node scripts/plan-preflight.ts --all
  npx ts-node scripts/plan-preflight.ts --eligible

Options:
  <file>         Validate specific plan file or slug
  --all, -a      Validate all plans in plans/
  --eligible, -e Validate only fleet-eligible plans (auto mode, not complete)
  --json, -j     Output as JSON
  --quiet, -q    Less verbose output
  --help, -h     Show this help

Scoring:
  90-100: Excellent - ready for fleet execution
  70-89:  Good - minor issues, likely to succeed
  50-69:  Fair - review recommended before execution
  0-49:   Poor - significant issues, manual review required
`);
      process.exit(0);
    } else if (!arg.startsWith('-')) {
      result.files.push(arg);
    }
  }

  return result;
}

function resolveFilePath(input: string): string | null {
  // Direct file path
  if (fs.existsSync(input)) {
    return input;
  }

  // Try plans/ directory
  const planPath = path.join('plans', input);
  if (fs.existsSync(planPath)) {
    return planPath;
  }

  // Try with -plan.md suffix
  const withSuffix = path.join('plans', `${input}-plan.md`);
  if (fs.existsSync(withSuffix)) {
    return withSuffix;
  }

  // Try with just .md suffix
  const withMd = path.join('plans', `${input}.md`);
  if (fs.existsSync(withMd)) {
    return withMd;
  }

  return null;
}

function getEligiblePlans(): string[] {
  const plansDir = 'plans';
  const eligible: string[] = [];

  if (!fs.existsSync(plansDir)) return eligible;

  const files = fs.readdirSync(plansDir);
  for (const file of files) {
    if (!file.endsWith('.md')) continue;

    const filePath = path.join(plansDir, file);
    const stat = fs.statSync(filePath);
    if (stat.isDirectory()) continue;

    const { frontmatter, content } = parsePlan(filePath);

    // Skip non-plan types
    if (frontmatter?.type && !['plan'].includes(frontmatter.type)) continue;

    // Skip skip mode
    if (frontmatter?.fleet_mode === 'skip') continue;

    // Skip complete plans
    if (content.match(/>\s*\*?\*?Status:\s*Complete/i)) continue;

    eligible.push(filePath);
  }

  return eligible;
}

function getAllPlans(): string[] {
  const plansDir = 'plans';
  const plans: string[] = [];

  if (!fs.existsSync(plansDir)) return plans;

  const files = fs.readdirSync(plansDir);
  for (const file of files) {
    if (!file.endsWith('.md')) continue;

    const filePath = path.join(plansDir, file);
    const stat = fs.statSync(filePath);
    if (stat.isDirectory()) continue;

    plans.push(filePath);
  }

  return plans;
}

// ============================================================================
// Main
// ============================================================================

async function main() {
  const opts = parseArgs();
  const allPlanSlugs = getAllPlanSlugs();

  let files: string[] = [];

  if (opts.all) {
    files = getAllPlans();
  } else if (opts.eligible) {
    files = getEligiblePlans();
  } else if (opts.files.length > 0) {
    for (const input of opts.files) {
      const resolved = resolveFilePath(input);
      if (resolved) {
        files.push(resolved);
      } else {
        console.error(`Could not find plan: ${input}`);
        process.exit(1);
      }
    }
  } else {
    console.error('Usage: plan-preflight.ts <plan-file> | --all | --eligible');
    process.exit(1);
  }

  const results: ValidationResult[] = [];
  for (const file of files) {
    results.push(validatePlan(file, allPlanSlugs));
  }

  if (opts.json) {
    console.log(JSON.stringify(results, null, 2));
  } else {
    if (results.length === 1) {
      console.log(formatResult(results[0], opts.verbose));
    } else {
      for (const result of results) {
        console.log(formatResult(result, false));
      }
      console.log(formatSummary(results));
    }
  }

  // Exit with error if any plan is poor
  const hasPoor = results.some(r => r.rating === 'poor');
  process.exit(hasPoor ? 1 : 0);
}

main().catch(e => {
  console.error('Error:', e);
  process.exit(1);
});
