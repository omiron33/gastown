---
title: Concierge System - AI Vibe Coding Interface
formula: concierge-system
type: plan
version: 1
priority: 10
status: planned
convoy:
  name: "Concierge System"
  threat_level: standard
phases:
  - id: phase-1
  - id: phase-2
    needs: [phase-1]
  - id: phase-3
    needs: [phase-2]
  - id: phase-4
    needs: [phase-3]
---

# Concierge System - AI Vibe Coding Interface

> **Status:** Planned
> **Goal:** Create an interactive AI concierge that monitors Gastown, provides work summaries, and turns system maintenance into gameplay.

## Overview

The Concierge is the player's AI assistant that:
1. Connects to their Claude/Codex CLI account
2. Monitors Gastown fleet health (stalls, zombies, orphaned work)
3. Provides digestible work summaries on demand
4. Turns system degradation into in-game narrative ("Your agents are tired...")

This transforms the gap between "fully autonomous" and "requires babysitting" into a **game feature** rather than a flaw.

---

## Phase 1: TUI Summary Command

### 1.1 Implement `/summary` Command
- [x] Add `/summary [timeframe]` command to TUI (default: 24h)
- [x] Query closed beads, merged work, completed convoy phases
- [x] Filter to ONLY Gastown-tracked work (has bead trail)
- [x] Format as end-user digestible summary (not terminal output)

### 1.2 Standardized Summary Format
```
📊 Work Summary (Last 24h)

COMPLETED:
• [Feature Name] - "Go to [Tab], click [Button] to see this"
• [Feature Name] - "Open [Screen], the new [Widget] shows..."

IN PROGRESS:
• [Feature] - Phase 2/4 (assigned to polecat-alpha)

BLOCKED:
• [Feature] - Waiting on [dependency]

Fleet Health: 🟢 3 agents active, 0 stalled
```

### 1.3 Mail Response System
- [x] Summary returned via `gt mail` to overseer
- [ ] TUI displays mail notification
- [ ] User can read full summary in TUI mail view

---

## Phase 2: Concierge Account Connection

### 2.1 Account Configuration
- [ ] Add concierge config to `~/.config/cipherphall/concierge.toml`
- [ ] Support Claude CLI auth (`claude` command)
- [ ] Support Codex CLI auth (`codex` command)
- [ ] Support API key fallback

### 2.2 Character Selection
- [ ] "Mr. Codex" - Codex-backed concierge personality
- [ ] "Ms. Claude" - Claude-backed concierge personality
- [ ] Character appears in TUI with personality-appropriate responses

### 2.3 Session Spawning
- [ ] Concierge spawns CLI session on interaction
- [ ] Session has read access to Gastown state
- [ ] Can send nudges, check status, request summaries
- [ ] Session context managed (not infinite)

---

## Phase 3: Automated Health Monitoring

### 3.1 Proactive Checks
- [ ] Concierge periodically checks fleet health
- [ ] Detects stalled convoys (no progress > threshold)
- [ ] Detects zombie polecats (session dead, work orphaned)
- [ ] Detects context exhaustion (agent at 0%)

### 3.2 Nudge System
- [ ] Auto-nudge idle agents with context
- [ ] Escalate persistent stalls to player
- [ ] Suggest actions ("Polecat alpha seems stuck, want me to restart them?")

### 3.3 Recovery Actions
- [ ] Restart exhausted agents
- [ ] Re-sling orphaned work
- [ ] Close completed beads that weren't auto-closed

---

## Phase 4: In-Game Integration & Degradation Narrative

### 4.1 Diegetic Concierge
- [ ] Concierge appears as NPC in game world
- [ ] Player interacts via in-world terminal
- [ ] Concierge responses styled as in-universe communication

### 4.2 Degradation as Narrative
- [ ] System issues become story events:
  - "Your agents are exhausted from the long run..."
  - "The grid is unstable, some workers went dark..."
  - "Merge conflicts detected in sector 7..."
- [ ] Player "helps" by interacting (which triggers real recovery)

### 4.3 Gamification
- [ ] Uptime streaks ("Fleet running smooth for 3 days!")
- [ ] Recovery achievements ("Saved 5 orphaned polecats")
- [ ] Narrative progression tied to real work completion

---

## Deliverables

- [ ] `/summary` TUI command with mail response
- [ ] Concierge config system
- [ ] Claude/Codex CLI integration
- [ ] Health monitoring daemon
- [ ] In-game concierge NPC
- [ ] Degradation narrative system

---

## Notes

This feature transforms the reality that autonomous agent systems need oversight into a game mechanic. Instead of hiding the need for human intervention, we make it part of the experience - the player IS the overseer, and their "gameplay" is real work.
