# Core Gameplay Implementation Notes

## Quest System Scaffolding
- Data structures for quest templates/instances.
- Status transitions: offered -> accepted -> active -> success/failure.
- Reward application hooked to completion.

## Onboarding Chain
- Hardcoded sequence: clear -> collect -> retrieve.
- Quest objects: daemon nest, data cache, courier stash.

## Progression Updates
- Apply XP/creds per reward bundle.
- Streetdeck purchase gate with auto-approve unlock.

## Combat Prototype
- Turn loop with 2 actions.
- Basic attack, guard, item.

## ICE Encounter Logic
- Spawn 1-2 ICE.
- Trace meter progression and lockout.

## Terminal UI
- Mock terminal with login, mail/log, key extraction.

## Inventory + Skills
- Inventory CRUD, equip/unequip.
- Program slots, class skill unlock gating.

