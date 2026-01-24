# Onboarding Quest Requirements & Branching Rules (PRD Consolidation)

## Sources Reviewed
- docs/Cipherphall_PRD.md
- docs/Cipherphall_Systems_PRD.md
- docs/Cipherphall_Technical_PRD.md

## Quest Requirements (From PRDs)
- Quests are presented through NPC dialogue, rumors, and environmental cues; avoid explicit task lists.
- Quest information is underspecified on purpose; discovery is part of the loop.
- Failure is content: it reshapes the city (district corruption, increased enemy presence) and never blocks progress.
- Players select risk tier before major actions; higher risk increases XP, loot rarity, and narrative branching.
- Outcomes apply world modifiers and narrative consequences, not direct file changes.
- Gameplay (dialogue/combat/exploration) is immediate; agent execution remains async and never blocks quests.
- UI stays diegetic; players should not feel like they are prompting an AI.
- Stats unlock new verbs (capabilities), not purely numeric scaling; builds diverge via unlocked verbs.

## Onboarding Implications
- The clear/collect/retrieve onboarding chain must be conveyed via in-world cues rather than checklist UI.
- Each onboarding step should offer at least one risk choice that modulates reward multipliers and future consequences.
- Failure should route to a recovery path (re-approach, alternative rumor lead, or boosted reward later) without hard gates.
- Quest completion and failure must emit events that drive city modifiers (NPC behavior, district state), not filesystem changes.

## Branching Rules
- Risk tier branch: low/medium/high risk sets XP, loot rarity, and narrative intensity.
- Outcome branch: success stabilizes the zone; failure corrupts the zone and increases future reward multipliers.
- Verb branch: available resolutions depend on unlocked verbs (from stats/deck upgrades), supporting divergent builds.
- Presentation branch: the same quest may surface via different NPCs/rumor sources based on city state.

## Constraints
- No explicit task lists or prompt-forward UX during onboarding.
- Failures must not block onboarding progression.
- Agent activity must remain asynchronous and off the critical path.
