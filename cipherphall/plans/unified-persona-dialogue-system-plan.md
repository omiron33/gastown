---
name: unified-persona-dialogue-system
status: planned
owner: mayor
origin: boss-directed
priority: 2
merge_policy: merge-ok
depends_on: []
supersedes:
  - dialog-system (plans/dialog-system-plan.md)
  - agent-chatter-water-cooler (plans/backlog/agent-chatter-water-cooler-plan.md)
  - agent-council-consensus (plans/backlog/agent-council-consensus-plan.md)
  - agent-persona-system (plans/backlog/agent-persona-system-plan.md)
---

# Unified Persona & Dialogue System

## Summary

Unify all persona, dialogue, and agent communication systems into one coherent architecture. Six separate systems (concierge personas, in-game dialog, agent personas, agent chatter, council consensus, and the NPC character roster) share overlapping concerns: personality definition, voice patterns, memory/persistence, and relationship tracking.

This plan merges them into a single persona format, completes the partially-built dialog system, implements agent chatter with hierarchy awareness, and establishes the council consensus pattern.

**Key insight:** Gastown infrastructure agents ARE characters in the game world. Their real operational conversations become hackable in-game content.

## Architecture

```
                      UNIFIED PERSONA SCHEMA (JSON)
                              |
              +---------------+---------------+
              |                               |
      GAME NPC PERSONAS              AGENT PERSONAS
      (Rook Vance, Lira,            (Mayor, Witness,
       Jax, Ashline, etc.)           Deacon, Polecats)
              |                               |
              v                               v
    +---------+----------+         +----------+---------+
    | Dialog System (TS) |         | Chatter Engine     |
    | - Branching trees   |         | - Idle-time gen    |
    | - Skill checks      |         | - Hierarchy rules  |
    | - Quest hooks       |         | - Cheap model      |
    +--------+-----------+         +----------+---------+
             |                                |
             v                                v
    +--------+----------+          +----------+---------+
    | Dialog UI (R3F)   |          | Storage Layer      |
    | - Overlay/Terminal |          | - Mail #chatter    |
    | - Bubble/Hologram  |          | - JSONL archive    |
    +--------+----------+          | - Beads for learns  |
             |                     +----------+---------+
             |                                |
             +--------+---------+-------------+
                      |
              DIEGETIC BRIDGE
              Agent Intercepts terminal
              reads chatter as game content
                      |
              COUNCIL CONSENSUS
              Advisory warnings bubble up
              Casual override always available
```

## Phase 1: Unified Persona Schema (Foundation)

**Goal:** One persona JSON format for both Gastown agents AND in-game NPCs. Same schema, same trait system, same voice patterns, same loader.

- [ ] Extend `ConciergePersona` to `UnifiedPersona` in `src/types/persona.ts`
  - NPC fields: portraitPath, defaultEmotion, voiceType, greetingBark, dialogTrees
  - Agent fields: agentRole, hierarchyLevel, canChatterWith
  - HierarchyLevel enum: polecat(1) < witness(2) < mayor(3) < deacon(4) < concierge(5)
- [ ] Create agent persona JSON files in `assets/personas/agents/`
  - mayor.json, deacon.json, witness-cipherphall.json, polecat-template.json
- [ ] Create game NPC persona JSON files in `assets/personas/npcs/`
  - rook-vance.json (DUAL ROLE: concierge + in-game NPC), lira-voss.json, jax-chrome.json, director-vale.json, ashline.json, yarrow.json, sable.json
- [ ] Migrate existing concierge personas to new schema (backward compatible)
- [ ] Update `personaLoader.ts` — loadAgentPersona(), loadNpcPersona(), getAvailablePersonas()
- [ ] Bridge NpcData to UnifiedPersona — adapter function in dialog system

## Phase 2: Complete the Dialog System

**Goal:** Finish the partially-built TypeScript dialog system. Types, context, and component shells are done. Missing: content, styling, quest integration, persistence, NPC routing.

**Dependencies:** Phase 1

- [ ] Author dialog trees in `assets/dialogs/` — at least 5 NPCs with branching content
- [ ] Create persona-driven dialog generation utility (voice patterns drive speech style)
- [ ] Complete dialog UI styling — cyberpunk theme, emotion-driven colors, scanline overlay
- [ ] Implement NPC dialog routing (`dialogRouter.ts`) — priority-based tree selection, conditions
- [ ] Quest integration — DialogEffect routes to quest/reputation/inventory stores
- [ ] Persistence — save dialog history via Tauri to omi-db
- [ ] Wire NPC interaction in world — StandeeEntity POI triggers dialog via context

## Phase 3: Agent Chatter Engine

**Goal:** Autonomous idle-time dialogue between Gastown agents. Cheap models, hierarchy-aware, mail-stored, Discord-posted, diegetically hackable.

**Dependencies:** Phase 1 (can run parallel with Phase 2)

- [ ] Core engine: `~/clawd/scripts/agent_chatter/chatter_engine.py`
  - Idle-time check (no stream/beast mode, no blocking work)
  - Select 2 agents, enforce hierarchy rules
  - Rook exception: anyone can talk to Rook
  - Run on gpt-4.1-mini or local ollama, 2-4 message exchanges, ~500 tokens each
- [ ] Topic seeding: `~/clawd/scripts/agent_chatter/topic_seeds.py`
  - Recent events from gt convoy/mail/beads
  - Mundane pool: weather, quiet shifts, existential musings
  - Personality-driven: mayor grumbles about cleanup, witness notes messy worktrees
- [ ] Storage + routing: `~/clawd/scripts/agent_chatter/chatter_store.py`
  - Mail threads tagged #chatter
  - Archive to `.beads/chatter.jsonl`
  - Post to Discord #the-bar with embed builder
- [ ] Cron: `agent-chatter-idle` — every 3h during 8am-11pm CT, daily cap 5-10 exchanges
- [ ] Rook as social hub — appears in 40-60% of exchanges naturally

**Token budget:** ~4000 tokens/day = ~$0.006/day = ~$0.18/month

## Phase 4: Diegetic Bridge — Agent Intercepts Terminal

**Goal:** Make agent chatter readable in-game as hacked communications.

**Dependencies:** Phases 2 + 3

- [ ] Add "Agent Intercepts" terminal app (`TerminalAppId: "agent_intercepts"`)
- [ ] Create `AgentInterceptsScreen.tsx` — intercepted comm transcripts
  - Scanline/static visual treatment (hacked feed aesthetic)
  - Filter by agent, topic, date
  - Redacted sections for higher-level convos (unlockable with hack skill)
- [ ] Rust backend: `load_chatter_archive` command reads chatter.jsonl
- [ ] Quest integration: "overheard intel" quest type from specific chatter exchanges
- [ ] Unlock progression: basic access -> full chatter -> encrypted exchanges -> real-time monitoring

## Phase 5: Council Consensus System

**Goal:** Replace permission-seeking with intelligent advisory consensus. Agents bubble up concerns as warnings, never blocks.

**Dependencies:** Phases 1 + 3

- [ ] Define concern schema (severity: info/caution/warning, summary, recommendation)
- [ ] Concern raising: structured output in agent CLAUDE.md files
  - `CONCERN: {severity} | {summary} | {recommendation}` — then proceed with work anyway
- [ ] Concern routing through Rook/concierge — aggregate, present inline as "heads up"
- [ ] Discord integration: concerns to #signal-wire as advisory embeds
- [ ] Casual override: any affirmative = acknowledged. No confirmation theater.
- [ ] Diegetic bridge: overridden concerns show in Agent Intercepts

**Anti-patterns enforced:** No "Are you sure?" dialogs. No blocking workflows. No vote counting. Agents err on the side of doing the work.

## Phase 6: Memory Unification & Evolution

**Goal:** One persistence layer for all persona memory, chatter history, dialog state, and concern logs.

**Dependencies:** Phases 1-5

- [ ] Extend memoryTracker.ts with types: chatter, concern, dialog_choice
- [ ] Beads integration for agent learnings (persona:mayor:learning, persona:witness:observation)
- [ ] Persona evolution — existing evolutionAgent.ts extended to all personas
- [ ] Cross-system memory sharing:
  - Dialog choices feed chatter topics
  - Council concerns feed NPC dialog
  - Chatter history feeds dialog options (unlock choices by reading intercepts)

## Phase 7: Integration Testing & Polish

**Dependencies:** All prior phases

- [ ] Walk-through test: dialog -> intercepts -> council concern in NPC dialog
- [ ] Hierarchy test: verify polecat never complains upward, Rook receives from all
- [ ] Token budget test: 7-day chatter run, verify <$0.01/day
- [ ] Persistence test: restart, verify all state intact
- [ ] Performance test: 100+ dialog history, 500+ chatter exchanges, no lag

## Dependency Graph

```
Phase 1 (Unified Schema)
   |
   +---> Phase 2 (Dialog Completion) ----+
   |                                      |
   +---> Phase 3 (Chatter Engine) -------+---> Phase 4 (Agent Intercepts)
   |        |                             |
   |        +---> Phase 5 (Council) ------+
   |                                      |
   +---> Phase 6 (Memory Unification) ---+
                                          |
                                   Phase 7 (Integration)
```

Phases 2 and 3 run PARALLEL after Phase 1. Phase 4 needs both. Phase 5 needs 1+3. Phase 6 needs all. Phase 7 is final.

## Scripts & Crons

| Script | Location | Purpose |
|--------|----------|---------|
| chatter_engine.py | ~/clawd/scripts/agent_chatter/ | Core chatter generation |
| topic_seeds.py | ~/clawd/scripts/agent_chatter/ | Topic selection from events |
| chatter_store.py | ~/clawd/scripts/agent_chatter/ | Storage to mail, JSONL, Discord |
| concern_parser.py | ~/clawd/scripts/agent_council/ | Parse CONCERN output from agents |
| concern_router.py | ~/clawd/scripts/agent_council/ | Route concerns to concierge + Discord |
| persona_boot.sh | scripts/ | Load agent personas on rig boot |
| validate_personas.sh | scripts/ | Validate all persona JSON files |

| Cron | Schedule | Purpose |
|------|----------|---------|
| agent-chatter-idle | Every 3h, 8am-11pm CT | Generate chatter exchanges |
| chatter-discord-drain | Every 30m | Post pending chatter to Discord #the-bar |
| concern-digest | Daily 9am CT | Summary of yesterday's concerns |
| persona-memory-sync | Every 6h | Sync bead-backed memories |

## Integration Points

| System | Integration |
|--------|-------------|
| Discord Ops Surface | Chatter to #the-bar, concerns to #signal-wire |
| Quest System | Dialog effects start/advance/complete quests; intercept-discovered quests |
| Standees | NPC standees trigger dialog via POI interaction |
| Beads | Agent learnings as persona-tagged beads; chatter as JSONL |
| OpenClaw | Chatter cron runs on OpenClaw; concern parsing in daemon |
| Gastown Mail | Chatter stored as #chatter-tagged mail threads |
| Rook (dual role) | Same persona drives concierge mode AND in-game NPC |

## Superseded Plans

- plans/dialog-system-plan.md — remaining phases absorbed into Phase 2
- plans/backlog/agent-chatter-water-cooler-plan.md — absorbed into Phase 3
- plans/backlog/agent-council-consensus-plan.md — absorbed into Phase 5
- plans/backlog/agent-persona-system-plan.md — absorbed into Phase 1

## Critical Files

| File | Role |
|------|------|
| src/types/persona.ts | Core types — extend with UnifiedPersona |
| src/lib/persona/personaLoader.ts | Must load agents + NPCs, not just concierge |
| src/app/dialog/DialogContext.tsx | Dialog state — needs persona integration + persistence |
| src/app/dialog/types.ts | NpcData becomes view over UnifiedPersona |
| assets/personas/personal-concierge.json | Rook dual-role pattern for all personas |
