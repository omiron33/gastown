# Player Documentation Index

Welcome to the Cipherphall documentation hub. This index organizes all player-facing documentation for easy reference.

## Getting Started

Start here if you're new to Cipherphall:

1. **[Quick Start Guide](QUICK_START.md)** - Launch the game and complete your first steps (5-10 min read)
2. **[Controls Reference](CONTROLS.md)** - Complete keyboard and mouse controls
3. **[Terminal Commands](TERMINAL_COMMANDS.md)** - All available commands organized by terminal type

## Core Game Systems

### World & Navigation
- **[3D World Interaction Design](3d-world-interaction-design.md)** - How interaction works in the 3D world
- **[World Camera Navigation](world-camera-rig-navigation.md)** - Camera controls and modes
- **[POI Map](poi-map.md)** - Points of Interest in Latchpoint Yard and districts

### Progression & Classes
- **[Progression Baseline](progression-baseline.md)** - XP, levels, and advancement
- **[Class Specialization Flow](class-specialization-flow.md)** - Decker, Fixer, Architect progression
- **[Gear System](gear-system-verbose.md)** - Items, skills, and loadouts

### Quests & Narrative
- **[Onboarding Quest Chain](quest-script-vibework-onboarding-chain.md)** - Your first quests
- **[Quest Data Model](quest-data-model.md)** - How quests work
- **[Onboarding Quest Branching Rules](onboarding-quest-branching-rules.md)** - Decision points and consequences
- **[Onboarding Character Roster](onboarding-character-roster.md)** - NPCs you'll meet
- **[Onboarding Reward Catalog](onboarding-mvp-reward-catalog.md)** - Rewards for completing quests

### Combat & Danger
- **[Combat Rules](combat-rules.md)** - How combat works
- **[Combat Pillars](combat-pillars.md)** - Design philosophy
- **[ICE Taxonomy & Behaviors](ice-taxonomy-behaviors.md)** - Enemy types and tactics

### Economy & Rewards
- **[Loot & Cred Reward Tables](loot-cred-reward-tables.md)** - What you can earn
- **[Item & Skill Schema](item-skill-schema.md)** - Technical details on gear

## Walkthroughs

Step-by-step gameplay guides:

- **[Walkthrough: First Contact Hub Loop](walkthrough-first-contact-hub-loop.md)** - Your first hour in Latchpoint Yard
- **[Walkthrough: Streetdeck Purchase](walkthrough-streetdeck-purchase.md)** - How to buy and equip your cyberdeck
- **[Playthrough Transcript: Onboarding Chain](playthrough-transcript-onboarding-chain.md)** - Annotated playthrough

## Game Design & Lore

Understand the world and design philosophy:

- **[Cipherphall PRD](Cipherphall_PRD.md)** - High-level product overview
- **[Systems PRD](Cipherphall_Systems_PRD.md)** - Core systems design
- **[Technical PRD](Cipherphall_Technical_PRD.md)** - Architecture overview
- **[Terminal Sysadmin Fantasy](terminal-sysadmin-fantasy.md)** - Design vision for terminal UX
- **[The Complete Saga](the-complete-saga.md)** - Full narrative arc
- **[Faction Narratives](faction-narratives.md)** - Factions and their stories

## Advanced Topics

### Agent Runs
- **[Agent Pipeline Design](agent-pipeline-design.md)** - How agent runs work
- **[Agent Safety Rules](agent-safety-rules.md)** - Constraints and sandboxing
- **[Codex CLI Invocation](codex-cli-invocation.md)** - How the game calls Codex

### World Generation
- **[Repo City Mapping Rules](repo-city-mapping-rules.md)** - How repos become districts
- **[Repo Activity Visual Signals](repo-activity-visual-signals.md)** - Activity visualization
- **[World State Schema](world-state-schema.md)** - World data model

### UI & Overlays
- **[HUD Tier Matrix](hud-tier-matrix.md)** - Streetdeck AR unlock progression
- **[Input, Navigation, Overlays](input-navigation-overlays.md)** - UI architecture

## Asset & Art Style

For modders and curious players:

- **[Asset Style Guide MVP](asset-style-guide-mvp.md)** - Visual style guide
- **[Asset Standards](asset-standards.md)** - Technical standards for 3D assets
- **[Asset Naming Conventions](asset-naming-conventions.md)** - File naming rules

## Technical References

For developers and contributors:

- **[Persistence Schema](postgres-schema-mvp.md)** - Database schema
- **[Persistence Entity Relationships](persistence-entity-relationships.md)** - Data model
- **[R3F Rendering Architecture](r3f-rendering-architecture.md)** - 3D rendering pipeline
- **[App Shell Tauri Command API](app-shell-tauri-command-api.md)** - Rust backend API

## Quest Scripts

All available quest scripts (spoiler warning):

### Onboarding
- [Onboard: Retrieve Token](quest-script-onboard-retrieve-token.md)
- [Onboard: Collect Caches](quest-script-onboard-collect-caches.md)
- [Onboard: Clear Daemon](quest-script-onboard-clear-daemon.md)

### Act 2
- [Act 2-001: Sabotage Telemetry Ward](quest-script-act2-001-sabotage-telemetry-ward.md)
- [Act 2-002: Extract Containment Shard](quest-script-act2-002-extract-containment-shard.md)
- [Act 2-003: Recover Backdoor Seed](quest-script-act2-003-recover-backdoor-seed.md)

### Midgame Clusters
- [Break Icewall Cluster](quest-script-midgame-cluster-break-icewall.md)
- [Plant Backdoor Cluster](quest-script-midgame-cluster-plant-backdoor.md)
- [Raise Crew Cluster](quest-script-midgame-cluster-raise-crew.md)

## Need Help?

- Check the [Quick Start Guide](QUICK_START.md) for common issues
- Review [Terminal Commands](TERMINAL_COMMANDS.md) if stuck on command syntax
- Read [Controls](CONTROLS.md) if you can't figure out how to do something
- Browse quest scripts for hints on objectives

---

**Note:** This documentation reflects the current MVP build. Some features may be in development or subject to change.
