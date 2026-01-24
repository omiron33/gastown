---
title: Implement GLB copy to assets/exported/glb/{category}/
status: completed
bucket: Done
priority: 1
depends_on: [phase-6-01-create-manifest-integration]
plan: plans/cyberpunk-city-asset-pipeline-plan.md
phase: 6
labels:
  - Feature:AssetPipeline
  - Phase:MeshIntegration
assignee: CodingAgent
---

Implement file copy from generated meshes to export location.

## Task
Copy approved GLB files:
- Source: `assets/generated/meshes/{run-id}/tripo/model.glb`
- Dest: `assets/exported/glb/{category}s/{asset-id}.glb`

## Category Folders
- buildings → `assets/exported/glb/buildings/`
- props → `assets/exported/glb/props/`
- npcs → `assets/exported/glb/npcs/`
- ice → `assets/exported/glb/ice/`
- environment → `assets/exported/glb/environments/`

## Implementation
```typescript
const copyApprovedMesh = async (
  sourcePath: string,
  assetId: string,
  category: AssetCategory
): Promise<string> => {
  const destFolder = `assets/exported/glb/${category}s`;
  const destPath = `${destFolder}/${assetId}.glb`;

  // Ensure folder exists
  await fs.mkdir(destFolder, { recursive: true });

  // Copy file
  await fs.copyFile(sourcePath, destPath);

  return destPath;
};
```

## Acceptance Criteria
- [ ] Creates category folder if missing
- [ ] Copies GLB with correct name
- [ ] Handles overwrite (update existing)
- [ ] Returns new file path
- [ ] Errors if source doesn't exist

## Notes
- May need Tauri command for file operations in desktop app
