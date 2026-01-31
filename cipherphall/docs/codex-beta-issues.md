# Codex Concierge: Beta Issues & Troubleshooting

Codex concierge support is **beta**. This doc covers known differences, potential breaks, and workarounds.

## Known Differences from Claude

### 1. Multi-Agent Parallelization

**Claude:** Uses `Task` tool with `subagent_type` parameter. Can spawn multiple agents in a single message with explicit tool calls.

**Codex:** Uses `codex exec` CLI and shell background operators (`&`). Less structured, more shell-native.

**Potential Issues:**
- Codex may not parallelize as aggressively as Claude
- Background jobs may get orphaned if session ends unexpectedly
- `codex exec` spawns separate processes — no shared memory with parent

**Workaround:** If parallelization seems slow, explicitly ask: "Run these in parallel using background terminals"

---

### 2. Skill Loading

**Claude:** Skills load from `.claude/skills/` in the repo AND global `~/.claude/` directory. Uses `.md` files directly.

**Codex:** Skills load from `~/.codex/skills/` only (global). Uses `SKILL.md` files in subdirectories.

**Potential Issues:**
- Repo-local skills (in `.claude/skills/`) won't auto-load in Codex
- Skill trigger detection may differ
- Codex may not recognize `/skillname` commands the same way

**Workaround:** Ensure critical skills are in `~/.codex/skills/<skillname>/SKILL.md`. Reference full skill content in prompts if needed.

---

### 3. Tool Availability

**Claude Code tools:**
- Task (multi-agent spawning)
- Read, Write, Edit, Glob, Grep
- Bash (with rich context)
- WebFetch, WebSearch
- LSP integration
- MCP tools

**Codex tools:**
- Shell execution (primary)
- File read/write/patch
- Web search (if enabled)
- MCP tools (if configured)

**Potential Issues:**
- No direct `Task` tool equivalent — must use `codex exec`
- LSP features may not be available
- Some MCP servers may not be configured

**Workaround:** For complex multi-step operations, break into explicit shell commands. Use `codex exec "prompt" --cd /path &` for sub-agents.

---

### 4. Sandbox & Permissions

**Claude:** Runs with explicit permission model, shows diffs before applying.

**Codex:** Has `sandbox_mode` config. Set to `danger-full-access` for concierge use.

**Potential Issues:**
- If sandbox is restrictive, file writes may fail
- Some commands may require approval even with `approval_policy = "never"`
- Destructive commands (rm, git reset) may still prompt

**Workaround:** Ensure `~/.codex/config.toml` has:
```toml
sandbox_mode = "danger-full-access"
approval_policy = "never"
```

---

### 5. Context Window & Memory

**Claude:** Has conversation summarization, maintains context across long sessions.

**Codex:** May handle long contexts differently, context can get truncated.

**Potential Issues:**
- Very long sessions may lose early context
- File contents may get summarized/truncated in responses
- May "forget" earlier instructions in long conversations

**Workaround:**
- Use beads for persistent memory across sessions
- Create reminder beads: `bd create "REMINDER: <context>" -t chore -l reminder`
- Keep sessions focused, start fresh for new topics

---

### 6. File Editing Approach

**Claude:** Uses `Edit` tool with old_string/new_string replacement.

**Codex:** Uses patch-based editing, may apply as git-style diffs.

**Potential Issues:**
- Patches may fail if file changed since last read
- Large edits may be split differently
- Whitespace handling may differ

**Workaround:** If edit fails, ask Codex to read the file again and retry. For large changes, consider full file rewrites.

---

### 7. MCP Server Configuration

**Claude:** MCP servers in Claude Code config or project-level.

**Codex:** MCP servers in `~/.codex/config.toml` under `[mcp_servers.*]`.

**Potential Issues:**
- Different MCP servers available
- Server startup may fail silently
- Auth tokens may not be shared

**Workaround:** Check `~/.codex/config.toml` for available MCP servers. Add missing ones as needed.

---

### 8. Shell Environment

**Claude:** Inherits user shell, has access to PATH, environment variables.

**Codex:** Has `shell_snapshot` feature for faster startup, but may cache stale env.

**Potential Issues:**
- New PATH entries may not be visible
- Environment variables from `.zshrc`/`.bashrc` may not load
- Shell aliases may not work

**Workaround:** Use full paths for binaries. If env seems stale, restart Codex session.

---

### 9. Beads Command Syntax

**Claude skills docs:** May reference `--tag` flag that doesn't exist in bd CLI.

**Actual bd syntax:** Uses `-l` for labels (not `--tag`), `-t` for type.

**Correct syntax:**
```bash
# WRONG (from some old docs)
bd create "Title" --type=note --tag=reminder

# CORRECT
bd create "Title" -t chore -l reminder
```

**Workaround:** Always use `-l` for labels, `-t` for type.

---

### 10. Model Behavior Differences

**Claude (Opus 4.5):** Strong at complex reasoning, follows nuanced instructions well.

**Codex (GPT-5.2):** Different model, different strengths/weaknesses.

**Potential Issues:**
- May interpret ambiguous instructions differently
- Code style preferences may differ
- May be more or less verbose
- May handle edge cases differently

**Workaround:** Be explicit in instructions. If behavior differs from Claude, rephrase the request more specifically.

---

## Quick Diagnostics

### Check Codex Setup
```bash
~/Code/gt/cipherphall/scripts/validate-codex-concierge.sh
```

### Check Feature Flags
```bash
codex features list
```

### Check MCP Servers
```bash
codex mcp list
```

### Check Config
```bash
cat ~/.codex/config.toml
```

### Test Beads Access
```bash
cd ~/Code/gt/cipherphall && bd list --limit=3
```

### Test Gastown Access
```bash
cd ~/Code/gt && gt status
```

---

## Escalation Path

If something doesn't work:

1. **Try explicit instructions** — Be very specific about what you want
2. **Check config** — Verify `~/.codex/config.toml` settings
3. **Restart session** — Fresh context may help
4. **Create reminder bead** — Save context, switch to Claude if needed
5. **Log issue** — `bd create "CODEX_ISSUE: <description>" -t bug -l codex`

---

## Feature Flags to Enable

These experimental features may improve Codex concierge:

```toml
[features]
background_terminal = true    # Parallel command execution
shell_snapshot = true         # Faster shell startup
skills = true                 # Enable skills system
unified_exec = true           # Modern execution
apply_patch_freeform = true   # Flexible file editing
collab = true                 # Collaboration features
child_agents_md = true        # Multi-agent support
collaboration_modes = true    # Advanced collab
```

---

## When to Use Claude vs Codex

**Prefer Claude for:**
- Complex multi-step orchestration
- Nuanced code review
- Architecture decisions
- When you need Task agent parallelization

**Codex works well for:**
- Shell-heavy operations
- Quick file edits
- Status checks
- When Claude credits are exhausted

Both are interchangeable for:
- Concierge mode basics
- Gastown operations
- Beads management
- Focus/MVP tracking
