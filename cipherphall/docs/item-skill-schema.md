# Item & Skill Schema (MVP)

## Purpose
Define item, gear, cyberware, and program schemas plus rarity tiers for onboarding and early mid-game.

## Item Types
- Consumable: single-use effects (stim, shock gel).
- Gear: equipable items with slots (jacket, gloves, lens).
- Cyberware: installed mods (optic, neural, dermal).
- Deck Module: Streetdeck hardware upgrades.
- Program: software for Ether runs (Ping, Spike, Cloak).

## Gear Slots
- Head
- Chest
- Hands
- Utility
- Deck (modules)
- Program slots

## Rarity Tiers
- Common
- Uncommon
- Rare
- Prototype

Rarity affects drop rate and effect magnitude, not fundamental access to verbs.

## Item Schema (MVP)
Fields:
- id (string)
- type (enum)
- name (string)
- rarity (enum)
- slot (string or null)
- effects (array of effect keys)
- stackable (bool)
- max_stack (int)
- value_creds (int)
- requirements (object, optional)
- loops (array of loop tags)
- vibe_implication (string)
- world_placement (object: district_tag, spawn_bias, poi)

## Skill Schema (MVP)
Fields:
- id (string)
- name (string)
- class (enum: decker, fixer, architect)
- verb_unlock (string)
- cooldown (int)
- effect (object)
- unlock_condition (object)
- loops (array of loop tags)
- vibe_implication (string)
- world_placement (object: district_tag, poi)

## Program Schema (MVP)
Fields:
- id (string)
- name (string)
- rarity (enum)
- slot_cost (int)
- effect (object)
- trace_cost (int)
- unlock_condition (object)
