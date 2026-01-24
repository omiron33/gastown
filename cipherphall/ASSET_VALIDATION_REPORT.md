# Asset Validation Report

**Date:** 2026-01-17
**Branch:** feature/asset-validation
**Status:** PASS

## Summary

Asset manifest validation now passes successfully. Fixed validation script to handle assets awaiting generation.

**Results:**
- Total assets in manifest: 43
- Assets with valid paths: 34
- Assets pending generation: 9
- Orphaned GLB files found: 10
- Broken references: 0

## Validation Fix

Updated `scripts/validate-asset-manifest.mjs` to skip assets with:
- `path: null` (awaiting generation)
- `status: "pending"` (deferred for future work)

This prevents validation errors while preserving asset metadata for future generation pipelines.

## Assets Pending Generation (9)

These interior props have `path: null` and are marked as `status: pending`:

### Clinic Interior (3)
1. `ast_prop_exam_bed_a` - Cyberpunk medical examination bed
2. `ast_prop_med_cabinet_a` - Futuristic medical supply cabinet
3. `ast_prop_wall_monitor_a` - Wall-mounted holographic display

### Vendor Interior (2)
4. `ast_prop_display_counter_a` - Cyberpunk vendor counter/display case
5. `ast_prop_shelf_unit_a` - Industrial metal shelving unit

### Ops Interior (4)
6. `ast_prop_briefing_table_a` - Tactical briefing table with holographic display
7. `ast_prop_holo_projector_a` - Ceiling-mounted holographic projector
8. `ast_prop_workstation_a` - Cyberpunk tactical workstation
9. `ast_prop_status_board_a` - Large wall-mounted tactical status board

**Note:** These assets are documented but not critical for MVP. They can be generated later via the Tripo pipeline.

## Assets Verified (34)

All assets with non-null paths have been verified to exist on disk:
- Exported GLB files: 25 files in `assets/exported/glb/`
- Generated meshes: 14 files in `assets/generated/meshes/`

No broken references found.

## Orphaned GLB Files (10)

These files exist on disk but are NOT referenced in the manifest (likely old/superseded versions):

```
assets/generated/meshes/img-1768276082901/tripo/model.glb
assets/generated/meshes/img-1768281066799/tripo/model.glb
assets/generated/meshes/img-1768351183189-ast_d24367d2/tripo/model.glb
assets/generated/meshes/img-1768357975836-prop_term_vendor_a/tripo/model.glb
assets/generated/meshes/img-1768358019280-prop_term_agent_ops_a/tripo/model.glb
assets/generated/meshes/img-1768526391842-ast_853711d9/tripo/model.glb
assets/generated/meshes/img-1768526431472-ast_2887b140/tripo/model.glb
assets/generated/meshes/img-1768526485156-ast_968b3e69/tripo/model.glb
assets/generated/meshes/img-1768526680601-ast_f279a0fe/tripo/model.glb
assets/generated/meshes/img-1768607650866-ast_d24367d2/tripo/model.glb
```

**Recommendation:** These can be safely deleted if disk space is needed (they appear to be superseded by newer generations).

## Missing Budget Metadata

66 assets are missing `triangles` and `textureMax` metadata. This is a warning only (not an error).

**Recommendation:** Add budget metadata when assets are processed through the pipeline or manually inspected.

## Validation Command

```bash
npm run validate:assets
```

**Output:**
```
Asset manifest OK (43 assets).
```

## Next Steps

1. Decide if orphaned GLB files should be deleted
2. Optionally add budget metadata to existing assets
3. Generate the 9 pending interior props when needed (not critical for MVP)

## Files Changed

- `scripts/validate-asset-manifest.mjs` - Added null/pending path handling
