# Quest Data Model & Progression Fields

## Purpose
Define the MVP quest data model (templates, instances, objectives, rewards, statuses) and the player progression fields needed to persist onboarding and early mid-game.

## Entity Overview (MVP)
- QuestTemplate -> ObjectiveTemplate[] -> RewardBundle
- QuestInstance -> ObjectiveInstance[] -> RewardGrant
- PlayerProgression -> InventoryItem[] -> ProgramSlot[] -> SkillUnlock[]
- WorldModifiers applied on quest outcome (success/failure)

## Quest Templates
Templates are static definitions used to spawn quest instances.

Fields (QuestTemplate):
- id (uuid)
- slug (string, stable key, e.g. "onboard-clear-daemon")
- title (string)
- category (enum: onboarding, side, midgame, faction)
- archetype (enum: clear, collect, retrieve, escort, hack, stabilize)
- description (short diegetic brief)
- narrative_beats (array of strings)
- npc_giver_id (string or null)
- location_tags (array, e.g. ["Latchpoint", "Substation"])
- risk_tiers_allowed (enum array: low, medium, high)
- objective_templates (array)
- reward_bundle_id (string)
- unlock_gates (array of conditions)
- fail_forward_rules (object)
- world_modifiers_on_success (array)
- world_modifiers_on_failure (array)
- repeatable (bool)
- cooldown_minutes (int, nullable)
- presentation_hints (object: ui_tagline, rumor_sources, ambient_cues)

ObjectiveTemplate fields:
- id (uuid)
- quest_template_id (uuid)
- type (enum: clear, collect, retrieve, hack, defend, scout)
- target_tags (array of strings)
- target_count (int)
- spawn_rules (object: district, density, props)
- success_criteria (object)
- failure_criteria (object)
- ordered_index (int)

RewardBundle fields:
- id (uuid)
- base_xp (int)
- base_creds (int)
- items (array of item IDs + counts)
- programs (array of program IDs + counts)
- deck_modules (array of module IDs)
- stat_unlocks (array, optional)
- rep_delta (object: faction -> int)
- world_modifiers (array)
- risk_multipliers (object: low=1.0, medium=1.2, high=1.5)

## Quest Instances
Instances capture a player's run of a quest.

Fields (QuestInstance):
- id (uuid)
- template_id (uuid)
- player_id (uuid)
- status (enum)
- risk_tier (enum)
- seed (string)
- started_at (timestamp)
- completed_at (timestamp, nullable)
- objective_instances (array)
- reward_state (enum: pending, granted, revoked)
- outcome (enum: success, failure, abandon)
- failure_reason (string, nullable)
- world_modifiers_applied (array)
- npc_giver_id (string or null)
- location_id (string or null)

ObjectiveInstance fields:
- id (uuid)
- quest_instance_id (uuid)
- template_id (uuid)
- status (enum)
- progress_current (int)
- progress_required (int)
- started_at (timestamp)
- completed_at (timestamp, nullable)
- target_ids (array)

RewardGrant fields (optional, if tracked separately):
- id (uuid)
- quest_instance_id (uuid)
- bundle_id (uuid)
- xp_awarded (int)
- creds_awarded (int)
- items_awarded (array)
- programs_awarded (array)
- granted_at (timestamp)

## Status Enums
Quest status:
- offered
- accepted
- active
- success
- failed
- abandoned
- expired

Objective status:
- pending
- active
- success
- failed
- skipped

Reward state:
- pending
- granted
- revoked

Risk tier:
- low
- medium
- high

## Progression Model Fields
The player progression record persists the onboarding state, stats, inventory, and deck capabilities.

Fields (PlayerProgression):
- id (uuid)
- player_handle (string)
- created_at (timestamp)
- updated_at (timestamp)
- level (int)
- xp_total (int)
- creds (int)
- class_archetype (enum: none, decker, fixer, architect)
- stats (object)
  - perception (int)
  - control (int)
  - flow (int)
  - nerve (int)
  - reputation (int)
- stat_unlocks (array of verb keys)
- inventory (array of InventoryItem)
- equipped_gear (object: slots -> item_id)
- deck (object)
  - streetdeck_owned (bool)
  - deck_tier (int)
  - module_slots (int)
  - program_slots (int)
  - equipped_modules (array)
  - equipped_programs (array)
- skills_unlocked (array of skill IDs)
- programs_unlocked (array of program IDs)
- faction_rep (object: faction -> int)
- quest_flags (object: key -> bool)
- last_hub_location (string)
- auto_approve_unlocked (bool)

InventoryItem fields:
- item_id (string)
- quantity (int)
- acquired_from (string, nullable)
- acquired_at (timestamp)

## Derived Rules
- XP to level uses docs/progression-baseline.md.
- Streetdeck gating: streetdeck_owned AND retrieve quest completed.
- Risk tier multiplier applies to xp/creds and loot rarity.
- Failure applies world modifiers and may boost future reward multipliers.

## Events Emitted (for event bus)
- quest.offered
- quest.accepted
- quest.updated
- quest.completed
- quest.failed
- reward.granted
- progression.updated

## Minimal JSON Example (Quest Instance)
```json
{
  "id": "quest_01",
  "template_id": "onboard-clear-daemon",
  "status": "active",
  "risk_tier": "medium",
  "objective_instances": [
    {
      "id": "obj_01",
      "template_id": "clear_daemon_nest",
      "status": "active",
      "progress_current": 0,
      "progress_required": 1
    }
  ],
  "reward_state": "pending"
}
```
