# Rig Onboarding Guide

## What is a Rig?

A **rig** is Gastown's term for a project container - a git repository that's been enhanced with agent management, issue tracking, and workflow automation.

When you onboard a repo as a rig, you get:

- **Agent workspace**: Mayor and Witness agents can work autonomously in the repo
- **Issue tracking**: Git-backed beads system (stored as JSONL)
- **Workflow automation**: Gastown formulas and planning system
- **Human collaboration**: Crew directories for parallel human work
- **Persistent work queues**: Hooks that survive restarts (GUPP principle)

## When Should You Add a Rig?

Add a rig when:

- **You want agents to work autonomously** on a project
- **You need persistent issue tracking** that lives in the repo
- **You want to coordinate** human and agent work with formulas
- **You're prototyping** and want Gastown to manage the work

Don't bother if:

- It's a one-off script or throwaway experiment
- The repo is archived or read-only
- You just need to track it without agent involvement (use `gt rig add` for simple tracking)

## How to Onboard a Rig

### Option 1: CLI (Power Users)

The `gt rig create` command onboards an existing local git repository.

**Basic usage:**
```bash
# Interactive mode - prompts for all inputs
gt rig create

# Current directory as rig
gt rig create my-project .

# Specific path
gt rig create my-project /path/to/repo

# With explicit prefix
gt rig create my-project . --prefix mp

# Preview changes without making them
gt rig create my-project . --dry-run
```

**Options:**

| Flag | Description |
|------|-------------|
| `--prefix` | Beads issue prefix (2-3 lowercase chars, default: derived from name) |
| `--minimal` | Create only required directories (.beads, crew) |
| `--with-claude` | Generate CLAUDE.md and .claude/ directory structure |
| `--dry-run` | Preview what would be created without making changes |

**Examples:**

```bash
# Minimal rig (just .beads and crew)
gt rig create my-lib /code/my-lib --prefix ml --minimal

# Full rig with Claude integration
gt rig create cipherphall . --prefix ci --with-claude

# Preview before committing
gt rig create test-rig . --dry-run
```

### Option 2: TUI Wizard (In-Game)

From the cipherphall-engine TUI:

1. Press `n` from the Grid view
2. **Step 1**: Select folder (browse or paste path)
3. **Step 2**: Enter rig name (auto-suggested from folder name)
4. **Step 3**: Enter prefix (shows existing prefixes, validates uniqueness)
5. **Step 4**: Select options (minimal vs full, with-claude)
6. **Step 5**: Review and confirm

The wizard validates each step before proceeding and shows real-time feedback.

## What Gets Created

### Minimal Setup (`--minimal`)

```
my-rig/
├── .git/                    # Already exists
├── .beads/
│   ├── config.yaml          # Rig configuration (prefix)
│   └── metadata.json        # Database settings
└── crew/                    # Human workspaces
    └── .gitkeep
```

### Full Setup (default)

```
my-rig/
├── .git/
├── .beads/
│   ├── config.yaml
│   ├── metadata.json
│   └── formulas/           # Gastown formulas
├── crew/
├── formulas/               # Rig-specific formulas
└── plans/                  # Implementation plans
```

### With Claude Integration (`--with-claude`)

Adds:
```
├── .claude/
│   ├── commands/           # Custom slash commands
│   └── skills/             # Custom skills
├── CLAUDE.md               # Claude Code guidance
└── AGENTS.md               # Agent configuration
```

## Understanding Prefixes

Prefixes are **critical** - they namespace your beads (issues) across all rigs in the town.

**Rules:**
- 2-3 lowercase alphanumeric characters
- Must be unique across all rigs
- Cannot be changed after creation (would break bead references)
- Used in bead IDs: `ci-abc123` (cipherphall), `mp-xyz789` (my-project)

**Choosing a prefix:**
- Auto-suggested from rig name (first 2-3 chars or initials)
- Use project initials for multi-word names: `my-great-app` → `mga`
- Short repos: just use first 2 chars: `docs` → `do`
- Be consistent with existing naming in your org

**View existing prefixes:**
```bash
gt rig list
```

## Validation & Error Handling

The onboarding process validates:

1. **Path exists** and is a directory
2. **Is a git repository** (.git directory exists)
3. **Not already a rig** (.beads directory doesn't exist)
4. **Prefix is valid** (2-3 chars, not in use)
5. **Rig name is unique** (not already registered)
6. **Write permission** to create files

**Common errors:**

| Error | Fix |
|-------|-----|
| "Path is not a git repository" | Run `git init` first |
| "Path is already a rig" | Use existing rig or delete `.beads/` |
| "Prefix already in use" | Choose a different prefix with `--prefix` |
| "Rig name already exists" | Use a different name or remove old rig |
| "No write permission" | Check file permissions or run with appropriate access |

## After Onboarding

Once your rig is created:

1. **Verify registration:**
   ```bash
   gt rig list
   gt rig status my-project
   ```

2. **Start agents:**
   ```bash
   gt rig boot my-project
   ```

3. **Check rig health:**
   ```bash
   gt rig status my-project
   ```

4. **View beads:**
   ```bash
   cd /path/to/rig
   gt bead list
   ```

5. **Commit the scaffolding:**
   ```bash
   git add .beads/ crew/ formulas/ plans/ CLAUDE.md AGENTS.md .claude/
   git commit -m "feat: Onboard as Gastown rig (prefix: xx)"
   ```

## Rig Structure Reference

### .beads/config.yaml
```yaml
prefix: mp
```

### .beads/metadata.json
```json
{
  "database": "beads.db",
  "jsonl_export": "issues.jsonl"
}
```

### Registration Format (rigs.json)

Your rig is registered in the town's `rigs.json`:

```json
{
  "my-project": {
    "git_url": "/absolute/path/to/repo",
    "added_at": "2026-01-24T12:00:00.000000-06:00",
    "beads": {
      "repo": "",
      "prefix": "mp"
    }
  }
}
```

## Troubleshooting

### "Path is already a rig"

The directory has `.beads/` already. Options:

1. If it's actually a rig you want to keep:
   ```bash
   gt rig list  # Check if it's registered
   ```

2. If it's leftover from failed onboarding:
   ```bash
   rm -rf .beads crew formulas plans  # Remove scaffolding
   gt rig create my-project .         # Try again
   ```

### "Prefix already in use"

Check existing prefixes:
```bash
gt rig list | grep prefix
```

Choose a different one:
```bash
gt rig create my-project . --prefix mp2
```

### "No write permission"

Directory is read-only. Fix permissions:
```bash
chmod u+w /path/to/repo
```

Or run from a location where you have write access.

### Rig not showing in `gt rig list`

The registration might have failed. Check:
```bash
cat ~/.config/gastown/rigs.json
```

Manually register if needed:
```bash
gt rig add my-project /path/to/repo
```

### Agents won't start

Check rig status:
```bash
gt rig status my-project
```

Common issues:
- Rig is parked: `gt rig unpark my-project`
- Rig is docked: `gt rig undock my-project`
- Daemon not running: `gt daemon restart`

### Beads not tracking

Check `.beads/` structure:
```bash
ls -la /path/to/rig/.beads/
```

Should have:
- `config.yaml` with valid prefix
- `metadata.json` with database settings

Re-scaffold if needed:
```bash
# Remove broken scaffolding
rm -rf .beads

# Re-run create (it will detect partial state)
gt rig create my-project . --prefix mp
```

## Advanced: Repairing Broken Rigs

If your rig structure gets corrupted:

1. **Validate structure:**
   ```bash
   gt rig validate my-project
   ```

2. **Repair automatically:**
   ```bash
   gt rig repair my-project
   ```

3. **Manual repair:**
   ```bash
   cd /path/to/rig

   # Re-create missing directories
   mkdir -p .beads crew formulas plans

   # Fix config if corrupt
   echo "prefix: mp" > .beads/config.yaml

   # Fix metadata
   echo '{"database":"beads.db","jsonl_export":"issues.jsonl"}' > .beads/metadata.json
   ```

## See Also

- `gt rig --help` - Full CLI reference
- `gt rig list` - View all rigs
- `gt rig status <name>` - Detailed rig status
- `gt bead --help` - Issue tracking commands
- [Gastown Glossary](https://github.com/steveyegge/gastown/blob/main/docs/glossary.md)
- [Welcome to Gas Town](https://steve-yegge.medium.com/welcome-to-gas-town-4f25ee16dd04)
