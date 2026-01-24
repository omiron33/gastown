---
title: Document theme creation workflow for custom projects
status: backlog
bucket: Backlog
note: Optional enhancement - not blocking for plan completion
priority: 3
depends_on: [phase-7-01-end-to-end-test]
plan: plans/cyberpunk-city-asset-pipeline-plan.md
phase: 7
labels:
  - Feature:AssetPipeline
  - Phase:Validation
assignee: CodingAgent
---

Create documentation for theme system usage.

## Task
Document how to:
- Create a new theme
- Define custom races
- Configure visual styles
- Set up districts
- Export/import themes

## Documentation Sections

### 1. Theme Structure
- Required fields
- Visual style configuration
- Race definitions
- District setup

### 2. Creating a Custom Theme
```typescript
const MY_THEME: AssetTheme = {
  id: "my-project",
  name: "My Project",
  description: "Custom theme for my game",
  visualStyles: {
    default: { ... },
  },
  races: [ ... ],
  districts: [ ... ],
  // ...
};
```

### 3. Style Prefix Writing
- What makes a good style prefix
- Testing with image generation
- Iterating on results

### 4. Integration
- Registering theme with manager
- Selecting theme in UI
- Generating assets with theme

## Acceptance Criteria
- [ ] Theme creation documented
- [ ] Example custom theme provided
- [ ] Style prefix writing guide
- [ ] Export/import documented
- [ ] Troubleshooting section

## Notes
- Add to docs/ folder
- Include screenshots of UI
