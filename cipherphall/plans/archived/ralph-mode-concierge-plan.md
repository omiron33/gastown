# Plan: Ralph Mode for Concierge

> **Status:** Superseded
> **Superseded by:** clawdbot cron job gastown-queue-sweep (ID: 58dafba2). Runs every 30m with codex thinking=high in isolated session.
> **Priority:** P2
> **Rig:** cipherphall
> **Created:** 2026-01-24

## Summary

Integrate Ralph Wiggum pattern into concierge for autonomous continuous operation. Two modes: explicit ralph mode and auto-interspersed ralph cycles when work is detected.

## Motivation

- GUPP compliance: "If there is work on your hook, YOU RUN IT"
- Unattended operation for overnight/long sessions
- Reduce human prompting overhead when work is queued
- Bridge between interactive concierge and fully autonomous daemon

## Prior Art

- RepoSeed ralph-loop skill (`~/.codex/skills/reposeed-ralph-loop/`)
- Codex prompt (`~/.codex/prompts/ralph.md`)
- Witness cycle pattern (rig-scoped continuous operation)

## Phase 1: Research & Design ✓

- [x] Study RepoSeed ralph-loop implementation
- [x] Document cycle actions and exit conditions
- [x] Design integration with concierge skill
- [x] Decide: single-threaded vs sub-agent spawning (single-threaded for v1)
- [x] Design TUI indicators for ralph mode

**Deliverables:**
- [x] `plans/backlog/ralph-mode-concierge/design.md`

## Phase 2: Core Implementation ✓

- [x] Add `/ralph` trigger to concierge skill
- [x] Implement cycle loop (check hooks → mail → convoys → agents)
- [x] Implement exit conditions (empty queue, cancel, error threshold)
- [x] Add `RALPH_DONE` / `RALPH_CYCLE` markers
- [x] Test manual ralph mode activation

**Deliverables:**
- [x] Updated `.claude/skills/concierge.md`
- [ ] Updated `~/.codex/skills/concierge/concierge.md` (deferred - Codex parity later)

**Notes:**
- 2026-01-28: Phase 2 completed. Added Ralph Mode section to concierge skill with:
  - `/ralph` trigger documentation
  - 6-step cycle loop (hooks → mail → convoys → agents → beads → sleep)
  - Exit conditions table (clean, cancelled, error threshold, timeout)
  - Marker format for tracking cycles
  - Single-threaded implementation (v1 pattern)
  - Codex parity deferred to later phase

## Phase 3: Auto-Intersperse Mode

- [ ] Detect work on hook without human prompt
- [ ] Auto-enter mini-ralph cycle
- [ ] Return to interactive after queue empty
- [ ] Add timeout/cooldown between auto-ralph bursts
- [ ] Test GUPP auto-enforcement

**Deliverables:**
- Auto-ralph trigger logic
- Configuration for thresholds

## Phase 4: TUI Integration

- [ ] Add ralph mode indicator to status bar
- [ ] Show cycle count and work processed
- [ ] Add cancel keybind (e.g., `Ctrl+R` to stop ralph)
- [ ] Update telemetry with ralph metrics

**Deliverables:**
- TUI ralph status display
- Telemetry schema update

## Phase 5: Testing & Polish

- [ ] Test overnight unattended operation
- [ ] Test error handling and recovery
- [ ] Test cancel behavior
- [ ] Document ralph mode in concierge skill
- [ ] Update AGENTS.md with ralph behaviors

**Deliverables:**
- Test results documentation
- Updated skill docs

## Notes

- Should work for both Claude and Codex
- May need different implementation per platform (Task tool vs codex exec)
- Consider "dry run" mode that reports but doesn't act

## References

- PRD: `plans/backlog/ralph-mode-concierge/PRD.md`
- RepoSeed ralph pattern
- GUPP principle (CLAUDE.md)
