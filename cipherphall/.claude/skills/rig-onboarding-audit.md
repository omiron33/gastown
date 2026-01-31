# Rig Onboarding Audit

Audit a repository for Gastown rig compliance and offer to fix gaps.

## Usage

```
/rig-onboarding-audit [path]
```

- `path` (optional): Absolute path to the repository. Defaults to current working directory.

## What This Audit Checks

### 1. Git Status
- Is this a git repository?
- What's the remote origin?
- Are there uncommitted changes?

### 2. Beads Directory (`.beads/`)
- Does `.beads/` exist?
- Does `.beads/config.yaml` exist with valid prefix (2-3 lowercase alphanumeric)?
- Does `.beads/metadata.json` exist with valid structure?
- Does `.beads/formulas/` exist?

### 3. Plans Directory (`plans/`)
- Does `plans/` exist?
- Do plan files have valid YAML frontmatter?
- Required frontmatter fields: `title`, `type`, `version`, `priority`

### 4. Formulas Directory (`formulas/`)
- Does `formulas/` exist?
- Are there `.formula.toml` files?

### 5. Claude Configuration
- Does `CLAUDE.md` exist?
- Does `AGENTS.md` exist?
- Does `.claude/` directory exist with commands/skills?

### 6. Crew Directory (`crew/`)
- Does `crew/` exist?

### 7. Town Registration
- Is this rig registered in `~/Code/gt/rigs.json`?

## Audit Procedure

Run these checks in sequence:

```bash
# 1. Git status
REPO_PATH="${1:-$(pwd)}"
cd "$REPO_PATH"

# Check if git repo
git rev-parse --git-dir 2>/dev/null || echo "NOT A GIT REPO"

# Get remote
git remote get-url origin 2>/dev/null || echo "NO REMOTE"

# Check for uncommitted changes
git status --porcelain
```

```bash
# 2. Check .beads/
ls -la "$REPO_PATH/.beads/" 2>/dev/null || echo "NO .beads/ DIRECTORY"
cat "$REPO_PATH/.beads/config.yaml" 2>/dev/null || echo "NO config.yaml"
cat "$REPO_PATH/.beads/metadata.json" 2>/dev/null || echo "NO metadata.json"
```

```bash
# 3. Check plans/
ls "$REPO_PATH/plans/"*.md 2>/dev/null || echo "NO PLANS"

# For each plan, check frontmatter
for f in "$REPO_PATH/plans/"*.md; do
  head -50 "$f" | grep -E "^(title|type|version|priority):" || echo "MISSING FRONTMATTER: $f"
done
```

```bash
# 4. Check formulas/
ls "$REPO_PATH/formulas/"*.formula.toml 2>/dev/null || echo "NO FORMULAS"
```

```bash
# 5. Check Claude files
ls "$REPO_PATH/CLAUDE.md" 2>/dev/null || echo "NO CLAUDE.md"
ls "$REPO_PATH/AGENTS.md" 2>/dev/null || echo "NO AGENTS.md"
ls -la "$REPO_PATH/.claude/" 2>/dev/null || echo "NO .claude/ DIRECTORY"
```

```bash
# 6. Check crew/
ls -la "$REPO_PATH/crew/" 2>/dev/null || echo "NO crew/ DIRECTORY"
```

```bash
# 7. Check town registration
cat ~/Code/gt/rigs.json | grep -o '"[^"]*"' | head -20
```

## Gap Analysis Report Format

After running all checks, generate a report:

```
# Rig Audit Report: <repo-name>
Path: /absolute/path/to/repo
Date: YYYY-MM-DD

## Summary
- Status: READY | NEEDS_WORK | NOT_A_RIG
- Issues Found: N
- Auto-fixable: M

## Git Status
- [x] Is git repo
- [x] Has remote: git@github.com:user/repo.git
- [ ] Uncommitted changes (N files)

## Beads Configuration
- [ ] .beads/ directory missing
- [ ] config.yaml missing or invalid
- [x] metadata.json present

## Plans & Formulas
- [x] plans/ directory present (N plans)
- [ ] formulas/ directory missing

## Claude Configuration
- [x] CLAUDE.md present
- [ ] AGENTS.md missing
- [ ] .claude/ directory missing

## Crew Directory
- [ ] crew/ directory missing

## Town Registration
- [ ] Not registered in rigs.json

## Recommended Actions
1. Run `gt rig create <name> <path> --prefix <xx>` to scaffold missing structure
2. Or manually create:
   - mkdir -p .beads crew
   - Create .beads/config.yaml with prefix
   - Create .beads/metadata.json
```

## Fixing Gaps

### Option A: Using `gt rig create` (Recommended)

If the repo is NOT already registered:

```bash
# Scaffold and register
gt rig create <rig-name> <path> --prefix <xx> --with-claude

# For minimal setup (just .beads/ and crew/)
gt rig create <rig-name> <path> --prefix <xx> --minimal
```

### Option B: Manual Scaffolding

For repos that need partial fixes:

```bash
# Create .beads/ structure
mkdir -p "$REPO_PATH/.beads"
cat > "$REPO_PATH/.beads/config.yaml" << 'EOF'
prefix: xx
EOF

cat > "$REPO_PATH/.beads/metadata.json" << 'EOF'
{
  "database": "beads.db",
  "jsonl_export": "issues.jsonl"
}
EOF

mkdir -p "$REPO_PATH/.beads/formulas"

# Create crew/
mkdir -p "$REPO_PATH/crew"

# Create optional directories
mkdir -p "$REPO_PATH/plans"
mkdir -p "$REPO_PATH/formulas"
mkdir -p "$REPO_PATH/.claude/commands"
mkdir -p "$REPO_PATH/.claude/skills"
```

### Option C: Migration to ~/Code/gt/

If the repo needs to be moved into the Gastown workspace:

```bash
# 1. Move the repo
mv /old/path/to/repo ~/Code/gt/<rig-name>

# 2. Run scaffolding
gt rig create <rig-name> ~/Code/gt/<rig-name> --prefix <xx> --with-claude

# 3. Update any hardcoded paths in the repo
# 4. Update git remotes if needed
```

## Prefix Selection Guidelines

When choosing a prefix:

1. Use 2-3 lowercase alphanumeric characters
2. Derive from repo name (e.g., `ci` for cipherphall, `gt` for gastown)
3. Check existing prefixes to avoid clashes:
   ```bash
   cat ~/Code/gt/rigs.json | jq -r '.[].beads.prefix' 2>/dev/null
   ```
4. Prefix cannot be changed after creation (breaks bead references)

## Common Prefix Conventions

| Repo | Prefix | Notes |
|------|--------|-------|
| cipherphall | ci | Primary rig |
| gastown (town) | hq | Headquarters |
| personal projects | 2-char from name | |

## On Activation

1. Parse the path argument (default to cwd)
2. Verify path exists and is accessible
3. Run all audit checks in parallel where possible
4. Generate the gap analysis report
5. Ask user which fixes they want applied
6. Execute fixes (prefer `gt rig create` for full scaffolding)
7. Re-run audit to confirm fixes

## Notes

- Always ask before making changes
- Prefer `gt rig create` over manual scaffolding for consistency
- Migration to `~/Code/gt/` is optional but recommended for full Gastown integration
- Uncommitted changes should be committed or stashed before migration
