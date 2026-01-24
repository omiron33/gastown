> Archived on 2026-01-12. Superseded by the merged portfolio in plans/master-plan-planner.md.

# Core Gameplay & Onboarding Plan

## Outcomes
- Player can complete the clear -> collect -> retrieve onboarding chain and branch into class specialization + free roam.
- Streetdeck purchase (500 creds) gates the first agent run; auto-approve unlocks after purchase.
- Progression persists in Postgres: xp, level, creds, class, stats, inventory, quest statuses.
- Onboarding works whether the root directory has zero repos or many; prior repo history is purely cosmetic.
- Initial cast, plot frame, and mid-game objective beats are defined and usable in onboarding content.
- Street combat and Ether (ICE) combat loops are defined with clear failure, reward, and escape rules.
- Items, skills, and programs are defined for MVP, including deck modules and ICEbreakers.
- Ether run loop supports login -> ICE breach -> sysadmin terminal -> data extraction -> exit.
- Terminal hacking evokes C64 Neuromancer vibes: keys, passwords, emails, logs, and system control in a stylized simulation.
- ICE encounters feel like tactical mini-arenas with readable telegraphs and fast resolution.

## Scope
### In scope
- Quest templates for clear/collect/retrieve with concrete world objects and rewards.
- First contact NPC guide and onboarding dialogue beats.
- Progression scaffolding (xp, level, creds, stats, inventory, class selection).
- Streetdeck purchase flow and unlock of agent run access.
- Initial character roster (contact, decksmith, rival, corp antagonist, faction reps).
- Plot beats for the first mid-game objectives (Break the ICE Wall, Raise a Crew, Plant the Backdoor).
- Combat rules for street fights and Ether runs (turn order, actions, status effects, escape).
- Ether run structure and ICE taxonomy (Sentry, Lock, Trace, Warden, Black ICE).
- Terminal sysadmin minigame flow (credentials, key cracking, mail/log access).
- MVP items, skills, and programs catalog with acquisition rules.
- Starting hub definition with a fixed spawn: Latchpoint Yard anchored by the Relay Spire (derelict comms tower).
- Initial character roster (working names + roles):
  - Rook Vance (first contact, guide, and recurring quest broker).
  - Dr. Lira Voss (decksmith/ripperdoc, Streetdeck vendor).
  - Jax "Chrome" Ivers (rival runner who undercuts your jobs).
  - Director Ilya Vale (corp antagonist tied to the ICE Wall).
  - Faction reps: Ashline (Fixer-adjacent crew), Yarrow (Architect union), Sable (Decker cell).
- Plot frame for onboarding:
  - Arrive at Latchpoint with no deck, no creds, and a debt marker.
  - Rook points you at three proof-of-work jobs (clear -> collect -> retrieve).
  - Streetdeck purchase unlocks the first Ether run and auto-approve agent work.
  - Class specialization choice grants first skill and a faction-aligned contact.
- Gameplay loop details (early game):
  - Rumor -> accept -> travel -> encounter -> resolve -> reward -> city state shifts.
  - Clear: purge a daemon nest in a substation node (combat + hazard cleanup).
  - Collect: gather 3-5 data shard caches from a decayed district.
  - Retrieve: recover a lost access token or hardware key from a courier stash.
- Items and programs (MVP list):
  - Consumables: stim patch, shock gel, nano-suture, trace scrub.
  - Gear: light jacket, insulated gloves, optic lens, signal scrambler.
  - Deck modules: basic ICEbreaker, trace dampener, packet shield.
  - Programs: Ping, Spike, Cloak, Spoof, Blackout (slot-limited).
  - Keys: corp passkeys, one-time tokens, encrypted mail bundles.
- Skills by class (MVP list):
  - Decker: Slipstream (extra Ether action), Ghost Ping (low-risk scan), Blackout (stun ICE).
  - Fixer: Hardline (intimidate), Crew Call (summon ally), Bribe Route (skip encounter).
  - Architect: Bulwark (reduce damage), Stabilize (repair district), Patch Grid (lower trace).
- Combat fundamentals:
  - Street fights are turn-based, 2 actions per turn (move, attack, skill, item).
  - Ether runs are arena-like with nodes, ICE positions, and a rising Trace meter.
  - Status effects: Overload (skip action), Lock (no movement), Trace (meter surge), Jam (skill lock).
- ICE taxonomy details:
  - Sentry ICE: fast detect, low HP, triggers Trace spikes.
  - Lock ICE: blocks node progress; must be broken or bypassed with keys.
  - Trace ICE: builds meter over time; high priority target.
  - Warden ICE: heavy defense that guards core systems.
  - Black ICE: rare, punishing; forces emergency jack-out on failure.
- Ether run + terminal flow:
  - Jack in -> handshake -> breach gate -> ICE fights -> sysadmin login -> terminal hunt -> extract -> jack out.
  - Terminal actions include: scan users, crack hashes, read mail, inspect logs, pull keys, plant backdoor.
### Out of scope
- Full narrative arcs beyond the first mid-game objectives.
- Advanced combat balancing, deck build depth, and late-game itemization.
- Multiplayer, cloud sync, or cross-device progression.
- Real-world system access; all terminal content is simulated and sandboxed.

## Assumptions & Constraints
- Onboarding quest objects will be: daemon nest (clear), data shard caches (collect), lost access token or hardware key (retrieve).
- Failure is soft (creds/rep loss, district corruption) and never blocks progress.
- No prompts are exposed during onboarding; all agent actions are diegetic.
- Ether runs are a distinct minigame space with readable telegraphs and clear exit conditions.
- Terminal mode is a curated, read-only simulation that mirrors corp data without touching real files.
- Streetdeck starts with limited tools: basic ICEbreak, trace dampener, and one utility program.
- Combat pacing prioritizes fast decisions over long turn chains.
- Latchpoint Yard is the fixed spawn regardless of repo count; prior work only affects skyline ambience.
- Rook Vance remains the primary guide through onboarding and early mid-game objective setup.
- Ether run sessions target 3-7 minutes with clear exit and failure states (jack-out, trace lockdown).
- Terminal content is seeded from templates tied to quests, not user filesystem data.
- ICE visuals are abstract, not literal firewalls (glyphs, lattices, morphing barriers).

## Dependencies
- Postgres persistence plan for progression + quest state.
- World visualization plan for spawning quest targets and NPCs.
- Agent pipeline plan for Streetdeck-gated runs.
- Asset pipeline plan for NPCs, ICE visuals, UI props, and terminal styling.
- Event bus plan for combat/hacking outcomes to drive world modifiers.
- UI/system support for terminal typing, command history, and reveal pacing.

## Execution Phases
### Phase 1 – Discovery 🟡
- [x] Review PRDs and consolidate onboarding quest requirements and branching rules.
- [x] Define first contact NPC profile, hub location, and onboarding trigger points.
- [x] Define progression baseline: starting stats, XP/level curve, creds economy, Streetdeck price gating.
- [x] Outline initial character roster and roles (contact, decksmith, rival, corp antagonist, faction reps).
- [x] Draft the plot frame for onboarding and the first mid-game objectives.
- [x] Define combat pillars for street fights and Ether encounters (pace, stakes, escape rules).
- [x] Define Ether run loop stages and how quests map to those stages.
- [x] List MVP items, skills, and ICEbreaker programs tied to onboarding rewards.
- [x] Define terminal sysadmin fantasy and allowable command set.
### Phase 2 – Design/Architecture 🟡
- [x] Design quest data model (templates, instances, statuses, rewards) and progression model fields.
- [x] Design onboarding flow state machine and UI beats (dialogue, quest log, reward screens).
- [x] Specify class specialization unlock flow (Decker/Fixer/Architect) and branch rules.
- [x] Design combat rules: turn order, action economy, damage, status effects, and escape.
- [x] Design ICE taxonomy and behaviors (Sentry, Lock, Trace, Warden, Black ICE).
- [x] Design Ether run progression: breach gates, risk modifiers, and rewards.
- [x] Design terminal minigame UX: login, credential hacking, mail/log browsing, key extraction.
- [x] Design item/skill schema: gear slots, cyberware mods, programs, and rarity tiers.
- [x] Design loot and cred reward tables for onboarding and early mid-game.
### Phase 3 – Implementation 🟡
- [x] Implement quest system scaffolding with status transitions and reward application.
- [x] Implement onboarding chain: clear -> collect -> retrieve with concrete quest objects.
- [x] Implement progression updates (creds, xp, level, stats, inventory) and Streetdeck purchase gating.
- [x] Wire auto-approve agent run unlock after Streetdeck purchase.
- [x] Implement combat prototype for street fights and Ether arenas with basic actions.
- [x] Implement ICE encounter logic with defeat, trace, and lockout outcomes.
- [x] Implement terminal sysadmin minigame UI with mock corp data sets.
- [x] Implement item/skill inventory scaffolding, equip/unequip flows, and program slots.
- [x] Implement class skill unlocks and ICEbreaker program gating.
### Phase 4 – Validation 🟡
- [x] Test onboarding flow from empty and populated repo roots.
- [x] Verify quest status transitions and reward persistence in Postgres.
- [x] Manual playtest class specialization branch and free-roam handoff.
- [x] Playtest combat pacing and difficulty across onboarding quests.
- [x] Validate Ether run flow from login through extraction and exit.
- [x] Verify terminal mode is sandboxed and never accesses real system data.
- [x] Confirm item/skill unlocks persist and affect combat/hacking outcomes.

## Risks & Mitigations
- **Risk:** Onboarding feels like chores rather than a game loop. **Mitigation:** keep quests diegetic with strong NPC narration and visible world feedback.
- **Risk:** Streetdeck gating delays meaningful coding. **Mitigation:** keep creds threshold low and reward clear/collect/retrieve with fast payout.
- **Risk:** Ether/terminal loop feels like a developer tool, not a game. **Mitigation:** keep actions short, tactile, and reward-forward with strong audio/visual feedback.
- **Risk:** ICE combat overwhelms new players. **Mitigation:** early ICE uses clear patterns and forgiving failure states.

## Open Questions
- Exact copy/voice for the first contact NPC dialogue beats.
- Final tuning for XP/creds reward curve in onboarding.
- Final names for the initial cast and factions.
- Final terminal command list and corp data set scope.

## Task Backlog
- Expand side-quest templates beyond the onboarding trio.
- Add additional class specializations and hybrid unlocks.
- Add deeper ICE variants and multi-stage breaches.
- Add narrative side content for corp email chains and logs.

## Parallel / Unblock Options
- Prototype quest UI overlays while world visualization tasks progress.
- Draft narrative scripts for onboarding NPC and mid-game objectives.
- Prototype terminal UI and typing feel in isolation.
