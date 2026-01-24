#!/usr/bin/env npx ts-node

/**
 * Plan-to-Formula Generator
 *
 * Converts Gastown-native plan.md files into formula.toml files.
 *
 * Usage:
 *   npx ts-node scripts/plan-to-formula.ts plans/feature-plan.md
 *   npx ts-node scripts/plan-to-formula.ts --all  # Convert all plans with frontmatter
 */

import * as fs from 'fs';
import * as path from 'path';
import * as yaml from 'yaml';

interface PlanFrontmatter {
  title: string;
  formula: string;
  type: string;
  version: number;
  convoy?: {
    name: string;
    threat_level?: string;
  };
  gates?: Array<{
    after: string;
    type: string;
    command: string;
  }>;
  phases: Array<{
    id: string;
    needs?: string[];
    parallel?: boolean;
  }>;
}

interface Phase {
  id: string;
  title: string;
  tasks: string[];
  needs?: string[];
  parallel?: boolean;
}

function parsePlanFile(filePath: string): { frontmatter: PlanFrontmatter | null; phases: Phase[] } {
  const content = fs.readFileSync(filePath, 'utf-8');

  // Extract YAML frontmatter
  const frontmatterMatch = content.match(/^---\n([\s\S]*?)\n---/);
  let frontmatter: PlanFrontmatter | null = null;

  if (frontmatterMatch) {
    try {
      frontmatter = yaml.parse(frontmatterMatch[1]) as PlanFrontmatter;
    } catch (e) {
      console.warn(`Warning: Could not parse frontmatter in ${filePath}`);
    }
  }

  // Extract phases from markdown
  const phases: Phase[] = [];
  const phaseRegex = /^##\s+Phase\s+(\d+)[:\s]+([^\n{]+)(?:\s*\{#([^}]+)\})?/gm;
  const taskRegex = /^-\s+\[[ x]\]\s+(.+)$/gm;

  let match;
  const lines = content.split('\n');
  let currentPhase: Phase | null = null;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];

    // Check for phase header (## or ### Phase N: Title {#phase-n})
    const phaseMatch = line.match(/^#{2,3}\s+Phase\s+(\d+)[:\s–-]+([^\n{]+?)(?:\s*\{#([^}]+)\})?(?:\s*[✓🟡🟥✅])?$/);
    if (phaseMatch) {
      if (currentPhase) {
        phases.push(currentPhase);
      }
      const phaseNum = phaseMatch[1];
      const phaseTitle = phaseMatch[2].trim().replace(/[✓🟡🟥✅]/g, '').trim();
      const phaseId = phaseMatch[3] || `phase-${phaseNum}`;

      // Find phase config from frontmatter
      const phaseConfig = frontmatter?.phases?.find(p => p.id === phaseId);

      currentPhase = {
        id: phaseId,
        title: `Phase ${phaseNum}: ${phaseTitle}`,
        tasks: [],
        needs: phaseConfig?.needs,
        parallel: phaseConfig?.parallel,
      };
      continue;
    }

    // Check for task checkbox
    if (currentPhase) {
      const taskMatch = line.match(/^-\s+\[[ x]\]\s+(.+)$/);
      if (taskMatch) {
        currentPhase.tasks.push(taskMatch[1]);
      }

      // End phase on next section or end of file
      if (line.match(/^##\s+(?!Phase)/) || line.match(/^#\s+/)) {
        phases.push(currentPhase);
        currentPhase = null;
      }
    }
  }

  // Don't forget the last phase
  if (currentPhase) {
    phases.push(currentPhase);
  }

  return { frontmatter, phases };
}

function generateFormula(frontmatter: PlanFrontmatter, phases: Phase[], sourcePlan: string): string {
  const lines: string[] = [];

  // Header
  lines.push(`description = """
${frontmatter.title} - Auto-generated from ${sourcePlan}
"""
formula = "${frontmatter.formula}"
type = "workflow"
version = ${frontmatter.version}
source_plan = "${sourcePlan}"
`);

  // Convoy config
  if (frontmatter.convoy) {
    lines.push(`[convoy]
name = "${frontmatter.convoy.name}"
threat_level = "${frontmatter.convoy.threat_level || 'standard'}"
`);
  }

  // Generate steps for each phase
  let lastStepId = '';
  const gatesByPhase = new Map<string, typeof frontmatter.gates[0]>();

  // Index gates by their "after" phase
  if (frontmatter.gates) {
    for (const gate of frontmatter.gates) {
      gatesByPhase.set(gate.after, gate);
    }
  }

  for (let i = 0; i < phases.length; i++) {
    const phase = phases[i];

    // Phase step
    const needs = phase.needs || (lastStepId ? [lastStepId] : []);
    const needsStr = needs.length > 0 ? `\nneeds = [${needs.map(n => `"${n}"`).join(', ')}]` : '';
    const parallelStr = phase.parallel ? '\nparallel = true' : '';

    const taskList = phase.tasks.map(t => `- [ ] ${t}`).join('\n');

    lines.push(`[[steps]]
id = "${phase.id}"
title = "${phase.title}"${needsStr}${parallelStr}
description = """
Execute all tasks in ${phase.title}:
${taskList}

Acceptance Criteria:
- All checkboxes marked complete in plan file
- Phase header updated with checkmark
"""
`);

    lastStepId = phase.id;

    // Check for gate after this phase
    const gate = gatesByPhase.get(phase.id);
    if (gate) {
      const gateId = `gate-${gate.type}`;
      lines.push(`[[steps]]
id = "${gateId}"
title = "Gate: ${gate.type.charAt(0).toUpperCase() + gate.type.slice(1)} Check"
needs = ["${phase.id}"]
description = "Verify ${gate.type} passes before continuing"

[steps.gate]
type = "${gate.type}"
command = "${gate.command}"
`);
      lastStepId = gateId;
    }
  }

  // Plan hygiene step
  lines.push(`[[steps]]
id = "plan-hygiene"
title = "Update Plan Status"
needs = ["${lastStepId}"]
description = """
- Update plan status to Complete
- Add archive note
- Move to plans/archived/
- Update master-plan-planner.md
"""
`);

  return lines.join('');
}

function processFile(planPath: string): void {
  console.log(`Processing: ${planPath}`);

  const { frontmatter, phases } = parsePlanFile(planPath);

  if (!frontmatter || !frontmatter.formula) {
    console.log(`  Skipping: No Gastown frontmatter (missing formula field)`);
    return;
  }

  if (phases.length === 0) {
    console.log(`  Skipping: No phases found`);
    return;
  }

  const formulaContent = generateFormula(frontmatter, phases, planPath);
  const formulaPath = path.join('formulas', `${frontmatter.formula}.formula.toml`);

  // Ensure formulas directory exists
  if (!fs.existsSync('formulas')) {
    fs.mkdirSync('formulas', { recursive: true });
  }

  fs.writeFileSync(formulaPath, formulaContent);
  console.log(`  Generated: ${formulaPath}`);
  console.log(`  Phases: ${phases.length}`);
  console.log(`  Gates: ${frontmatter.gates?.length || 0}`);
}

function findPlansWithFrontmatter(): string[] {
  const plansDir = 'plans';
  if (!fs.existsSync(plansDir)) {
    return [];
  }

  const plans: string[] = [];
  const files = fs.readdirSync(plansDir);

  for (const file of files) {
    if (!file.endsWith('.md')) continue;
    if (file === 'master-plan-planner.md') continue;

    const filePath = path.join(plansDir, file);
    const stat = fs.statSync(filePath);
    if (stat.isDirectory()) continue;

    const content = fs.readFileSync(filePath, 'utf-8');

    // Check for Gastown frontmatter
    if (content.match(/^---\n[\s\S]*formula:/m)) {
      plans.push(filePath);
    }
  }

  return plans;
}

// Main
const args = process.argv.slice(2);

if (args.length === 0) {
  console.log('Usage:');
  console.log('  npx ts-node scripts/plan-to-formula.ts <plan-file.md>');
  console.log('  npx ts-node scripts/plan-to-formula.ts --all');
  process.exit(1);
}

if (args[0] === '--all') {
  const plans = findPlansWithFrontmatter();
  if (plans.length === 0) {
    console.log('No plans with Gastown frontmatter found.');
    process.exit(0);
  }

  console.log(`Found ${plans.length} plans with Gastown frontmatter:\n`);
  for (const plan of plans) {
    processFile(plan);
    console.log('');
  }
} else {
  const planPath = args[0];
  if (!fs.existsSync(planPath)) {
    console.error(`Error: File not found: ${planPath}`);
    process.exit(1);
  }
  processFile(planPath);
}
