# Combat Rules (Street + Ether)

## Purpose
Define the combat rules for onboarding: turn order, action economy, damage, status effects, and escape.

## Shared Rules
- Combat is turn-based with two actions per turn.
- Actions: move, attack, skill, item, interact, or guard.
- Guard consumes 1 action and grants a short defensive buff until next turn.
- Status effects are readable, short-lived, and reversible.

## Turn Order
### Street Fights
- Round-based, player acts first each round.
- Enemies act in threat order (highest threat -> lowest).
- If a "fast" enemy tag is present, it acts before the player once per fight.

### Ether Encounters
- Round-based, player acts first unless a Trace ICE is active.
- Trace ICE always acts first in a round it spawns.
- Other ICE act in threat order; only 1-2 active at a time.

## Action Economy
- 2 actions per turn (move, attack, skill, item, interact, guard).
- Only 1 attack per turn unless a skill grants extra.
- Movement is short; arena tiles are intentionally tight.

## Damage & Health
### Street
- Player has HP (health) and Armor (flat reduction).
- Base damage is weapon/skill defined; armor reduces each hit.
- If HP hits 0, player is downed and auto-exits the fight.

### Ether
- Player has Integrity (virtual HP) and Trace meter.
- ICE damage reduces Integrity; Trace ICE increases Trace meter.
- Trace meter full forces jack-out and applies corruption.

## Status Effects (MVP)
- Overload: skip next action.
- Lock: cannot move for 1 turn.
- Trace: increases Trace meter each round until cleared.
- Jam: cannot use skills for 1 turn.

Status duration defaults to 1-2 turns; guard or a cleanse item can remove one status.

## Escape Rules
### Street
- Flee is available after the first full round.
- Flee ends combat with reduced rewards.
- Downed auto-exits with cred/rep penalty.

### Ether
- Jack-out is always available, ends encounter with reduced rewards and district corruption.
- Trace lock (meter full) forces jack-out with harsher penalties.
- Black ICE failure locks that node for a cooldown.

## Reward/Failure Consequences
- Success: XP/creds/items + stabilize district.
- Failure: cred/rep loss + corruption modifier + boosted future rewards.

## Scale Reference

All distances and ranges use hex units. See `docs/world-scale.md` for the canonical scale mapping.

- 1 hex = 4 feet diameter
- Movement: 1 hex costs 1 AP
- Melee: 1 hex range, Short: 2-3, Medium: 4-6, Long: 7-10

