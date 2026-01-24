# CLAUDE.md - Gastown CLI Fork

This is the **omiron33/gastown** fork of [steveyegge/gastown](https://github.com/steveyegge/gastown).

## Purpose

This repo contains the Go source code for the `gt` CLI binary. You only work here when:
- Adding new gt commands
- Fixing bugs in the gt CLI
- Contributing features back to upstream

**For normal cipherphall work, use `~/Code/gt/cipherphall/` instead.**

## Repository Structure

```
gt-cli-source/
├── cmd/              # CLI command definitions
├── internal/         # Core implementation
├── docs/             # Gastown documentation
├── templates/        # Agent templates
├── plans/            # OUR fork-specific plans (not in upstream)
└── .github/workflows/ # CI + fork automation
```

## Git Remotes

| Remote | URL | Purpose |
|--------|-----|---------|
| `origin` | github.com/omiron33/gastown | Our fork - push here |
| `upstream` | github.com/steveyegge/gastown | Steve's original - pull updates |

## Workflow

### Syncing with upstream

```bash
git fetch upstream
git merge upstream/main
# Resolve conflicts if any
git push origin main
```

### Adding a feature to our fork

1. Create a plan in `plans/` describing the feature
2. Create a branch: `git checkout -b feature/my-feature`
3. Implement the feature
4. Test: `make test`
5. Build: `make install` (installs to ~/.local/bin/gt)
6. Push: `git push origin feature/my-feature`
7. Create PR to `origin/main` (our fork)

### Contributing back to upstream

1. Ensure feature is stable in our fork
2. Create PR from `omiron33/gastown` to `steveyegge/gastown`
3. Follow upstream contribution guidelines

## Building

```bash
# Build and install gt binary
make install

# Run tests
make test

# Build only (no install)
make build
```

## Planning Convention

All fork-specific modifications should have a plan in `plans/`:

```markdown
# plans/feature-name.md

## Summary
What this feature does

## Motivation
Why we need it for cipherphall

## Implementation
- [ ] Task 1
- [ ] Task 2

## Upstream Contribution
- [ ] Ready for upstream PR? Y/N
- [ ] PR link (if submitted)
```

## Related Repositories

| Repo | Location | Purpose |
|------|----------|---------|
| Gastown workspace | `~/Code/gt/` | Where gt commands run |
| Cipherphall | `~/Code/gt/cipherphall/` | The game/engine code |
| This repo | `~/Code/gt-cli-source/` | gt CLI source (rarely touched) |
