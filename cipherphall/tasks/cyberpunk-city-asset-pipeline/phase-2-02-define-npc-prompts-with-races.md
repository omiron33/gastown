---
title: Define NPC prompts with race-specific traits
status: completed
bucket: Done
priority: 1
depends_on: [phase-2-01-create-enumerate-script]
plan: plans/cyberpunk-city-asset-pipeline-plan.md
phase: 2
labels:
  - Feature:AssetPipeline
  - Phase:CatalogGeneration
assignee: CodingAgent
---

Ensure NPC asset prompts include race-specific physical traits.

## Task
For each named NPC and citizen variant:
- Include race physical traits from theme
- Add character-specific details (clothing, gear, attitude)
- Use NPC pose template for framing

## Example Prompts

### Dr. Lira Voss (Elf)
```
Elf metahuman: slender, elegant build. Distinctly pointed ears extending 2-3 inches past head.
Angular, sharp facial features with high cheekbones. Slightly taller and thinner than human average.

Character: Dr. Lira Voss, clinic doctor. Wears clean medical coat over tech-enhanced scrubs.
Carries handheld diagnostic scanner. Professional but weary expression.
Former corp researcher turned street doc. Subtle cybernetic eye implant.
```

### Ashline (Ork)
```
Ork metahuman: stocky, muscular build with broad shoulders.
Prominent lower tusks extending from the jaw (2-4 inches visible).
Broad facial features with strong brow ridge. Skin tones ranging from greenish-grey.

Character: Ashline, fixer contact and crew lead. Wears practical street clothes.
Multiple visible cybernetic enhancements on arms. Confident, calculating stance.
Carries encrypted comm device. Trusted network broker.
```

## Acceptance Criteria
- [ ] All 9 named NPCs have unique character descriptions
- [ ] Race traits properly injected into prompts
- [ ] Citizen variants have district-appropriate clothing
- [ ] Prompts avoid fantasy cliches (no robes, staffs, etc.)

## Notes
