# Gear System – Teal Vibe Expansion

## Goals
- Provide a verbose, hand-authored item/skill/deck catalog (100 items, 100 skills, 6 decks).
- Tie gear to gameplay loops (combat, quest, terminal, ether, world, vendor).
- Encode real-world vibe-coding implications per gear entry.
- Anchor all gear to teal-world locations and POIs.

## Core Constraints
- Every item and skill includes:
  - Loop tags (minimum 2) to describe the gameplay loop(s) affected.
  - Vibe implication text describing the live-coding or collaboration impact.
  - Teal world placement (district tag + POI).
- Every deck includes:
  - Module/program slot budgets.
  - A focus loop and a palette.
  - Starting items + skills sourced from the catalog.
  - A teal-world POI for narrative placement.

## Data Location
- Catalog: `src/app/gameplay/data/gear-catalog.json`
- Typed interface: `src/app/gameplay/gearCatalog.ts`

## Integration Points
- Progression state now stores inventory, skills, and loadout.
- Deck selection applies slots and seeds inventory/skills.
- Reward drops pull items/skills based on risk tier.
- Hub UI exposes:
  - Deck profiles
  - Equipped items/skills
  - Inventory modules and skill roster with loop + vibe context

## Gameplay Loops & Real-World Implications
- **combat-loop**: mirrors tense live-debugging; gear text emphasizes maintaining calm under pressure.
- **quest-loop**: aligns with milestone planning; gear text reinforces check-ins and documentation cadence.
- **terminal-loop**: mirrors security hardening sessions; gear text focuses on careful audit steps.
- **ether-loop**: high-risk run; gear text emphasizes voiceover clarity and rollback discipline.
- **world-loop**: scouting + mapping; gear text keeps the vibe steady during context switches.
- **vendor-loop**: negotiation + scope; gear text highlights clear tradeoffs in stakeholder language.

## Teal World Positioning
All gear and deck entries reference a teal world position via:
- `district_tag` values like `teal-grid`, `teal-cascade`, `teal-lagoon`, `teal-ward`, `teal-spine`, `teal-market`.
- POIs such as Latchpoint Yard, Data Bazaar, Trace Alley, Circuit Docks, Signal Chapel, Lagoon Switchyard.

## Notes
- Catalog entries are verbose by design to surface lore + real-world implications in UI.
- Inventory + skills are persisted in the DB and rendered in the Hub screen.
