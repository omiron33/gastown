# Class Specialization Unlock Flow

## Purpose
Define how the player unlocks and selects a specialization (Decker/Fixer/Architect) and how branching rules affect contacts, skills, and early game quests.

## Unlock Trigger
- Precondition: Retrieve quest completed (Q003: token obtained).
- Entry state: `onboard.class.select` (see docs/onboarding-flow-state-machine.md).

## Selection Flow
1. During Q003 (in the Ether), after token extraction, the whisper entity `NULL` presents the class choice.
2. Player selects Decker/Fixer/Architect via a diegetic “pact” prompt (imperative copy; no Rook/Lira menu framing).
3. Selection persists immediately and grants a starter skill (first taste).
4. Player returns to body (Ops) and completes onboarding handoff with Rook.

Notes:
- Streetdeck is not required to *select a class*.
- Streetdeck is still required to *execute* agent runs and deepen deck/module play (see `docs/quest-script-onboard-retrieve-token.md`).

## Class Definitions (MVP)
### Decker
- Theme: burst extraction + stealth/veil.
- Starter skill: `Veil Protocol` (short Ether stealth window; reduces trace visibility).
- Early verbs (examples, tune later): stealth reposition, trace-shear burst.
- Faction contact (optional): a Decker cell rep (implementation choice).

### Fixer
- Theme: rewards economy + smuggling loadouts.
- Starter skill: `Smuggler Slot` (temporary extra loadout slot / hot-swap pocket).
- Early verbs (examples, tune later): bribe, barter, route-skip via prep.
- Faction contact: Ashline (Fixer-adjacent crew rep).

### Architect
- Theme: constructs + defensive grid shaping.
- Starter skill: `Aegis Construct` (defensive summon that draws pressure and mitigates trace spikes briefly).
- Early verbs (examples, tune later): stabilize zone, reduce spike density.
- Faction contact: Yarrow (access/route rep).

## Branch Rules
- Class selection determines:
  - Initial skill unlock.
  - Primary faction contact.
  - First class-aligned side quest offer.
- Class selection does NOT block other classes later; hybrids can be unlocked mid-game.
- Quest presentation may shift based on class (verb branches).

## Persistence Fields
- `class_archetype` set to decker/fixer/architect.
- `skills_unlocked` includes starter skill.
- `stat_unlocks` includes class verbs.
- `faction_rep` initializes +5 for chosen faction contact.
- `quest_flags.class_selected = true`.

## Fail-Safes
- If player skips selection, return to prompt at hub on next visit.
- If class selection UI is interrupted, resume from `onboard.class.select`.
