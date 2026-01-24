> Archived on 2026-01-12. Superseded by the merged portfolio in plans/master-plan-planner.md.

# Gear System Expansion Plan

## Outcomes
- Verbose, teal-anchored gear catalog (100 items, 100 skills, 6 decks).
- Loadout management integrated into Hub UI and progression persistence.
- Reward drops add items/skills tied to gameplay loops.
- Gear metadata surfaces real-world vibe-coding implications.

## Scope
### In scope
- Item/skill/deck catalog with teal world placements and loop tags.
- Progression storage for inventory, skills, and loadout.
- Hub UI for deck selection, equip/unequip, and gear detail display.
- Reward drop integration for quests.
- Documentation updates for schema + gear system.
### Out of scope
- Balance tuning, late-game rarity curve, and item effects validation.

## Assumptions & Constraints
- Gear catalog is human-authored and verbose in tone.
- All gear entries reference teal-world POIs.
- DB migrations must preserve existing progressions.

## Dependencies
- src/app/gameplay/data/gear-catalog.json
- src/app/gameplay/gear.ts
- docs/item-skill-schema.md
- docs/gear-system-verbose.md

## Execution Phases
### Phase 1 – Discovery 🟡
- [x] Review current progression + reward scaffolding.
- [x] Identify UI insertion point for loadout management.
### Phase 2 – Design/Architecture 🟡
- [x] Define gear catalog schema extensions (loops, vibe, teal placement).
- [x] Define progression storage for inventory/skills/loadout.
- [x] Define reward drop mapping by risk tier.
### Phase 3 – Implementation 🟡
- [x] Update gear catalog with 100 items, 100 skills, 6 decks.
- [x] Wire inventory/skills/loadout into progression normalization + persistence.
- [x] Add Hub UI for deck selection and equip flows.
- [x] Add reward drops to quest reward flow.
- [x] Update docs for gear schema and system overview.
### Phase 4 – Validation 🟡
- [ ] Verify deck selection applies slots + starting gear.
- [ ] Verify equip/unequip updates loadout and persistence.
- [ ] Verify reward grants add items/skills by risk tier.
- [x] Run build/dev sanity check.

## Risks & Mitigations
- **Risk:** Gear catalog too verbose for UI. **Mitigation:** Use card layout + summary lines.
- **Risk:** Existing DB lacks new columns. **Mitigation:** add migration 0002.

## Open Questions
- None.

## Task Backlog
- Add vendor UI for browsing full catalog.
- Add balance pass for tier scaling.

## Parallel / Unblock Options
- Draft new gear copy while wiring persistence.
