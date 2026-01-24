---
title: Implement budget tracking UI with alerts and priority enforcement
status: completed
bucket: Done
priority: 1
depends_on: [phase-4-04-implement-bulk-actions]
plan: plans/cyberpunk-city-asset-pipeline-plan.md
phase: 4
labels:
  - Feature:AssetPipeline
  - Phase:BulkUI
  - Budget
assignee: CodingAgent
---

Implement credit budget tracking for Tripo mesh generation.

## Task
Add budget tracking to the pipeline UI:
- Display current credit usage
- Show alerts at thresholds
- Enforce priority-based generation limits
- Track per-generation costs

## Budget Configuration
```typescript
const BUDGET_CONFIG: BudgetConfig = {
  totalCredits: 10000,
  costPerMesh: 30,
  alertThresholds: {
    warning: 0.75,   // 7,500 credits used
    critical: 0.90,  // 9,000 credits used
    stop: 0.95,      // 9,500 credits used
  },
};
```

## UI Components

### Budget Display (Header)
```
┌─────────────────────────────────────────────────────────┐
│ Asset Pipeline                                          │
│ ─────────────────────────────────────────────────────── │
│ 💰 Budget: 2,340 / 10,000 credits (23%)  [████░░░░░░]  │
│    78 meshes generated • 255 remaining                  │
└─────────────────────────────────────────────────────────┘
```

### Alert States
```
OK (< 75%):      Green bar, no restrictions
WARNING (75%):   Yellow bar, "Prioritize HIGH assets"
CRITICAL (90%):  Orange bar, disable MEDIUM/LOW generation
STOP (95%):      Red bar, require confirmation for each generation
```

### Priority Enforcement
When budget reaches thresholds:
- **WARNING**: Show warning banner, suggest focusing on HIGH
- **CRITICAL**: Disable "Generate Mesh" for MEDIUM/LOW priority assets
- **STOP**: Require manual confirmation dialog for each mesh generation

## State Updates
On each mesh generation:
```typescript
const recordMeshGeneration = (
  state: PipelineState,
  assetId: string,
  success: boolean
): PipelineState => {
  const cost = success ? BUDGET_CONFIG.costPerMesh : 0;
  const newUsed = state.budget.creditsUsed + cost;
  const percentage = newUsed / state.budget.totalBudget;

  let alertLevel: BudgetState["alertLevel"] = "ok";
  if (percentage >= 0.95) alertLevel = "stop";
  else if (percentage >= 0.90) alertLevel = "critical";
  else if (percentage >= 0.75) alertLevel = "warning";

  return {
    ...state,
    budget: {
      ...state.budget,
      creditsUsed: newUsed,
      creditsRemaining: state.budget.totalBudget - newUsed,
      meshesGenerated: state.budget.meshesGenerated + (success ? 1 : 0),
      meshesFailed: state.budget.meshesFailed + (success ? 0 : 1),
      alertLevel,
      history: [
        ...state.budget.history,
        {
          timestamp: new Date().toISOString(),
          assetId,
          credits: cost,
          success,
          runningTotal: newUsed,
        },
      ],
    },
  };
};
```

## Acceptance Criteria
- [ ] Budget bar displayed in header
- [ ] Percentage and counts accurate
- [ ] Alert colors match threshold states
- [ ] WARNING shows suggestion banner
- [ ] CRITICAL disables low-priority generation
- [ ] STOP requires confirmation dialog
- [ ] Budget persists in pipeline state
- [ ] History tracks all generations

## Notes
- Consider "budget override" for admin emergency use
- Failed generations shouldn't count against budget (Tripo doesn't charge)
- Add budget reset option for new billing period
