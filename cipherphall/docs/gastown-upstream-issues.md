# Gastown Upstream Issues

Issues in the Gastown repo that affect cipherphall operations. Track these for fixes or PR contributions.

## Critical for Autonomous Execution

### Issue #773: Agent last_activity timestamp never updated
**Status:** OPEN
**Impact:** High - causes false "Deacon unresponsive" alerts
**Link:** https://github.com/steveyegge/gastown/issues/773

**Problem:**
- Agent beads have `last_activity` timestamp for health monitoring
- Patrol cycles don't actually update this timestamp
- Witnesses send false alerts even when agents are running
- `bd agent show` works but values are never auto-updated

**Root Cause:**
- `mol-deacon-patrol.formula.toml` claims auto-updates but doesn't call `bd agent heartbeat`
- `await-signal` resets idle counter but doesn't update `last_activity`

**Proposed Fix (Option B - Recommended):**
In `molecule_await_signal.go`, when signal received:
```go
if result.Reason == "signal" && awaitSignalAgentBead != "" {
    exec.Command("bd", "agent", "heartbeat", awaitSignalAgentBead).Run()
}
```

**Files to modify:**
- `internal/cmd/molecule_await_signal.go`
- `internal/formula/formulas/mol-deacon-patrol.formula.toml`
- `internal/formula/formulas/mol-witness-patrol.formula.toml`

---

### Issue #786: War Rig Fleet - Horizontal Scaling
**Status:** OPEN (Experimental)
**Impact:** Medium - enables parallel polecat execution across machines
**Link:** https://github.com/steveyegge/gastown/issues/786

**What it provides:**
- Remote polecats on different machines via SSH
- MirroredSessions for low-latency attach
- Horizontal scaling to 50+ polecats across fleet

**Current limitations:**
- Marked "You should not use this" - experimental
- Requires bidirectional SSH trust
- No automatic failover
- No health checking for remote machines

**Relevance to cipherphall:**
- Architecture supports parallelization
- Once stable, could run multiple plan convoys in parallel
- For now, use local parallelization with throttling

---

## Important for Operations

### Issue #705: gt mail inbox extremely slow (~32s)
**Status:** OPEN
**Impact:** Medium - affects Mayor responsiveness
**Link:** https://github.com/steveyegge/gastown/issues/705

**Problem:** Serial `bd` subprocess calls make inbox check very slow.

---

### Issue #761: gt down kills services from other towns
**Status:** OPEN
**Impact:** Medium - affects multi-town setups
**Link:** https://github.com/steveyegge/gastown/issues/761

**Problem:** Non-namespaced tmux sessions cause cross-town interference.

---

### Issue #757: Hardcoded ~/gt/ paths in formula files
**Status:** OPEN
**Impact:** Medium - breaks multi-town installations
**Link:** https://github.com/steveyegge/gastown/issues/757

---

### Issue #736: Fix orphaned Claude processes when nuking polecats
**Status:** OPEN
**Impact:** Medium - resource leak
**Link:** https://github.com/steveyegge/gastown/issues/736

---

## Feature Requests (Not Yet Filed)

### Max Parallel Convoys Config
**Status:** Not filed
**Need:** Configuration to limit concurrent active convoys

**Proposed solution:**
```toml
# In mayor/daemon.json or rig config
[throttling]
max_parallel_convoys = 3
```

**Workaround:** Implement in cipherphall via `fleet-scheduler.ts` (Option B)

---

### Plan-Level Dependency Graph
**Status:** Not filed
**Need:** Cross-plan dependencies for orchestration

**Proposed solution:**
- Add `depends_on_plans` to plan frontmatter
- Mayor reads dependency graph before spawning convoys

**Workaround:** Implement in cipherphall master-plan-planner.md with manual tracking

---

## PR Contribution Checklist

- [ ] Fork steveyegge/gastown
- [ ] Fix #773 (last_activity heartbeat)
- [ ] Test with cipherphall rig
- [ ] Submit PR with test coverage
- [ ] Monitor for merge

## Related Resources

- [Welcome to Gas Town (Medium)](https://steve-yegge.medium.com/welcome-to-gas-town-4f25ee16dd04)
- [Gastown GitHub](https://github.com/steveyegge/gastown)
- [Gastown Glossary](https://github.com/steveyegge/gastown/blob/main/docs/glossary.md)
