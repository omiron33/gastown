---
title: Create manifestIntegration.ts for approved mesh handling
status: completed
bucket: Done
priority: 1
depends_on: [phase-4-04-implement-bulk-actions]
plan: plans/cyberpunk-city-asset-pipeline-plan.md
phase: 6
labels:
  - Feature:AssetPipeline
  - Phase:MeshIntegration
assignee: CodingAgent
---

Create module to integrate approved meshes into the game manifest.

## Task
Create `src/app/assetPipeline/manifestIntegration.ts` with:
- Copy approved GLB to final export location
- Generate manifest entry with all required fields
- Update assets.json
- Handle POI linkage

## Integration Flow
```
mesh_approved → copy GLB → create manifest entry → update assets.json → integrated
```

## Manifest Entry Generation
```typescript
const buildManifestEntry = (
  requirement: AssetRequirement,
  stateEntry: AssetStateEntry
): AssetEntry => ({
  id: requirement.id,
  path: `assets/exported/glb/${requirement.category}s/${requirement.id}.glb`,
  category: requirement.category,
  scale: 1,
  pivot: requirement.pivot ?? "base",
  source: "generated",
  license: "internal",
  attribution: "Cipherphall Pipeline",
  collider: requirement.collider ?? "box",
  tags: requirement.tags,
  // Provenance
  generatedFrom: stateEntry.imageRunId,
  meshBackend: stateEntry.meshBackend,
  approvedAt: stateEntry.meshApprovedAt,
});
```

## Acceptance Criteria
- [ ] GLB copied to correct category folder
- [ ] Manifest entry has all required fields
- [ ] assets.json updated atomically (no corruption)
- [ ] Existing entries preserved
- [ ] Validation runs after update

## Notes
- Consider backup before manifest modification
- Run validate-asset-manifest.mjs after
