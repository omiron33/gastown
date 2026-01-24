---
title: Run validate-asset-manifest.mjs after integration
status: completed
bucket: Done
priority: 2
depends_on: [phase-6-02-implement-glb-copy]
plan: plans/cyberpunk-city-asset-pipeline-plan.md
phase: 6
labels:
  - Feature:AssetPipeline
  - Phase:MeshIntegration
assignee: CodingAgent
---

Validate manifest after each integration.

## Task
After adding asset to manifest:
- Run `scripts/validate-asset-manifest.mjs`
- Check for validation errors
- Report any issues to user

## Validation Checks (existing script)
- File exists at path
- Required fields present (license, collider, tags)
- Triangle budget within category limit
- Texture budget within category limit

## Integration
```typescript
const integrateAndValidate = async (assetId: string) => {
  // 1. Copy mesh
  await copyApprovedMesh(...);

  // 2. Update manifest
  await updateManifest(...);

  // 3. Validate
  const result = await runValidation();

  if (!result.success) {
    // Rollback or warn
    console.warn('Validation warnings:', result.warnings);
  }

  return result;
};
```

## Acceptance Criteria
- [ ] Validation runs after each integration
- [ ] Validation errors block integration
- [ ] Validation warnings displayed to user
- [ ] Can skip validation in bulk mode (validate once at end)

## Notes
- May want option to run validation in batch mode
