/**
 * Rig Onboarding Pipeline - Template Generation
 *
 * Templates for CLAUDE.md, AGENTS.md, and other generated files.
 */

import type { ScaffoldOptions } from './types';

/**
 * Generate CLAUDE.md content for a new rig.
 *
 * @param rigName - Name of the rig
 * @param options - Scaffold options
 * @returns CLAUDE.md content
 */
export function generateCLAUDEmd(rigName: string, options: ScaffoldOptions): string {
  const title = rigName
    .split('-')
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ');

  return `# CLAUDE.md - ${title}

This file provides guidance to Claude Code when working in this repository.

## Overview

${title} is a Gastown-managed rig with prefix \`${options.prefix}\`.

## Project Structure

\`\`\`
${rigName}/
├── .beads/           # Gastown beads configuration
│   ├── config.yaml   # Rig config (prefix: ${options.prefix})
│   └── metadata.json # Database settings
├── .claude/          # Claude Code configuration
│   ├── commands/     # Custom slash commands
│   └── skills/       # Custom skills
├── crew/             # Human workspaces
${options.minimal ? '' : '├── formulas/         # Gastown formulas\n├── plans/            # Implementation plans\n'}├── CLAUDE.md         # This file
└── AGENTS.md         # Agent configuration
\`\`\`

## Gastown Integration

This rig is part of a Gastown town. Key concepts:

- **Beads**: Git-backed issue tracking (prefix: \`${options.prefix}-\`)
- **Formulas**: Workflow definitions
- **Convoys**: Multi-step operations
- **GUPP**: "If there is work on your Hook, YOU MUST RUN IT"

## Development Commands

\`\`\`bash
# Check rig status
gt status

# View beads
gt bead list

# Check for work
gt hook
gt mail inbox
\`\`\`

## Planning

- Plans go in \`plans/\` directory
- Use Gastown convoys for orchestration
- Follow the planning-runbook skill
`;
}

/**
 * Generate AGENTS.md content for a new rig.
 *
 * @param rigName - Name of the rig
 * @returns AGENTS.md content
 */
export function generateAGENTSmd(rigName: string): string {
  const title = rigName
    .split('-')
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ');

  return `# AGENTS.md - ${title}

This file describes the agent configuration for this rig.

## Roles

### Mayor
The primary orchestrator. Processes hooks, manages convoys, coordinates work.

### Polecat
Ephemeral worker agents spawned for specific tasks. Stateless.

### Human (Crew)
Human operators with persistent workspaces in \`crew/\`.

## Agent Guidelines

1. **Check hooks first** - \`gt hook\` shows pending work
2. **Check mail** - \`gt mail inbox\` for messages
3. **GUPP** - If there's hooked work, run it
4. **Parallelize** - Spawn multiple agents for independent work
5. **Use formulas** - Follow established workflows

## Communication

- Agents communicate via mail (\`gt mail\`)
- Work is assigned via hooks (\`gt hook\`)
- Status via convoys (\`gt convoy\`)

## Recovery

Run \`gt prime\` after context reset to restore state.
`;
}

/**
 * Generate a basic .gitignore for .beads directory.
 *
 * @returns .gitignore content
 */
export function generateBeadsGitignore(): string {
  return `# Beads runtime files
beads.db
beads.db-shm
beads.db-wal
daemon.lock
daemon.log
daemon.pid
bd.sock
last-touched

# Keep config and exported issues
!config.yaml
!metadata.json
!issues.jsonl
`;
}
