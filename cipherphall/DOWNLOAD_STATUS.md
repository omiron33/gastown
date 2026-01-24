# Quaternius Interior Props Download Status

**Task:** Download & Integrate Quaternius Interior Props
**Worktree:** `/Users/shanefisher/Code/cipherphall-props`
**Branch:** `feature/quaternius-props`
**Date:** 2026-01-17
**Status:** BLOCKED - Manual download required

---

## What Was Completed

### 1. Research (DONE)
- ✓ Reviewed `docs/interior-props-sourcing.md`
- ✓ Identified all 9 required props and their source files
- ✓ Confirmed Quaternius Cyberpunk Game Kit as primary source
- ✓ Verified CC0 license compatibility

### 2. Automation Scripts (DONE)
Created three helper scripts to streamline manual process:

#### `convert_quaternius.sh`
- Converts FBX files to GLB using Blender
- Handles all 9 required props + alternatives
- Auto-detects FBX directory structure
- Provides progress feedback

#### `update_manifest.js`
- Updates `assets/manifests/assets.json` with GLB paths
- Verifies file existence before updating
- Removes "pending" status
- Updates source/license metadata

#### `MANUAL_DOWNLOAD_INSTRUCTIONS.md`
- Complete step-by-step manual download guide
- Alternative conversion methods if Blender unavailable
- Troubleshooting section
- Integration and validation steps

### 3. Documentation (DONE)
- ✓ Detailed blocker documentation
- ✓ Alternative approaches documented
- ✓ Expected final state specified
- ✓ Next steps clearly outlined

---

## What Is Blocked

### Primary Blocker: Automated Download Impossible

**Issue:** The Quaternius website uses a download button/form that cannot be automated via `curl` or `wget`.

**Evidence:**
```bash
$ curl -L -o /tmp/quaternius-cyberpunk.zip "https://quaternius.com/assets/Cyberpunk%20Game%20Kit.zip"
# Downloaded: 5.7 KB (HTML page, not ZIP)
# Expected: ~15-20 MB ZIP file
```

**Root Cause:** Website requires interactive button click, likely with JavaScript or form submission.

**Impact:** Cannot fully automate the download and integration process.

---

## Manual Action Required

A human user must:

1. **Visit**: https://quaternius.com/packs/cyberpunkgamekit.html
2. **Click**: The "Download" button
3. **Save**: `Cyberpunk Game Kit.zip` to `/tmp/`
4. **Extract**: Run `unzip "Cyberpunk Game Kit.zip" -d /tmp/quaternius-cyberpunk`
5. **Convert**: Run `./convert_quaternius.sh` (if Blender available)
6. **Copy**: Run `cp /tmp/quaternius-glb/*.glb assets/exported/glb/props/`
7. **Update**: Run `./update_manifest.js`
8. **Validate**: Run `npm run validate:assets` (from main repo)

**Estimated Time:** 30-60 minutes

---

## Files Ready to Extract

Once downloaded, these FBX files need to be converted:

### Clinic Interior (Cyan Theme)
| FBX File | Output GLB | Purpose |
|----------|-----------|---------|
| `Bed_02.fbx` | `qtr_exam_bed_a.glb` | Medical examination bed |
| `Cabinet_02.fbx` | `qtr_med_cabinet_a.glb` | Medical supply cabinet |
| `Monitor_03.fbx` | `qtr_wall_monitor_a.glb` | Wall-mounted monitor |

### Vendor Interior (Amber Theme)
| FBX File | Output GLB | Purpose |
|----------|-----------|---------|
| `Counter_02.fbx` | `qtr_display_counter_a.glb` | Vendor display counter |
| `Shelves_02.fbx` | `qtr_shelf_unit_a.glb` | Gear/weapon shelving |

### Ops Interior (Red Theme)
| FBX File | Output GLB | Purpose |
|----------|-----------|---------|
| `Table_04.fbx` | `qtr_briefing_table_a.glb` | Tactical briefing table |
| `Lamp_Hanging_02.fbx` | `qtr_holo_projector_a.glb` | Holographic projector |
| `Computer_02.fbx` | `qtr_workstation_a.glb` | Multi-monitor workstation |
| `Monitor_04.fbx` | `qtr_status_board_a.glb` | Wall-mounted status display |

**Total:** 9 props from Quaternius Cyberpunk Game Kit

---

## Alternatives Considered

### Alternative 1: Online Converter (If Blender Unavailable)
- **Service**: https://products.aspose.app/3d/conversion/fbx-to-glb
- **Process**: Upload FBX → Download GLB → Rename → Copy
- **Trade-off**: Manual per-file process, slower but no Blender required

### Alternative 2: Use FBX Files Directly
- **Approach**: Skip GLB conversion, use FBXLoader in React Three Fiber
- **Trade-off**: Additional dependency, larger file sizes, slower load times
- **Not Recommended**: GLB is standard for R3F projects

### Alternative 3: Different Asset Source
- **Fallback**: Kenney Furniture Kit or Kay Lousberg Sci-Fi Kit
- **Trade-off**: Less cyberpunk aesthetic, would need heavy re-theming
- **Not Recommended**: Quaternius is optimal source per research

---

## Asset Manifest Impact

### Before (Current State)
All 9 props have:
```json
{
  "id": "ast_prop_exam_bed_a",
  "path": null,
  "source": "pending-generation",
  "status": "pending",
  "critical": true
}
```

### After (Expected State)
All 9 props will have:
```json
{
  "id": "ast_prop_exam_bed_a",
  "path": "assets/exported/glb/props/qtr_exam_bed_a.glb",
  "source": "Quaternius Cyberpunk Game Kit",
  "license": "CC0",
  "attribution": "Quaternius",
  "critical": true
  // "status" removed - no longer pending
}
```

**Script:** `update_manifest.js` will handle this automatically.

---

## Testing & Validation

After manual completion, validate with:

```bash
# 1. Check files exist
ls -lh assets/exported/glb/props/qtr_*.glb

# 2. Verify manifest (from main repo)
cd /Users/shanefisher/Code/cipherphall
npm run validate:assets

# 3. Check file sizes (should be reasonable, < 5MB each)
du -sh assets/exported/glb/props/qtr_*.glb

# 4. Optional: Load in Blender to preview
blender assets/exported/glb/props/qtr_exam_bed_a.glb
```

---

## Next Steps

### Immediate (This Worktree)
1. **Commit automation scripts** (done below)
2. **Wait for manual download** (blocking)

### After Manual Download
1. Run automation scripts (`convert_quaternius.sh` → `update_manifest.js`)
2. Validate assets
3. Commit GLB files and updated manifest
4. Update main repo plan tracking (master plan + relevant plan checklists) to mark task complete

### Main Repo Integration
Once props are ready:
1. Merge `feature/quaternius-props` branch into main
2. Update `src/app/world/interiorTemplates.ts` to use new props
3. Test in-game rendering for all three interiors
4. Apply themed materials (cyan/amber/red) if needed

---

## Worktree Status

| Item | Status |
|------|--------|
| Research | ✓ Complete |
| Automation scripts | ✓ Complete |
| Documentation | ✓ Complete |
| Manual download | ⏸ Pending user action |
| FBX → GLB conversion | ⏸ Blocked by download |
| Manifest update | ⏸ Blocked by conversion |
| Integration testing | ⏸ Blocked by manifest |

**Blocker:** Manual download required from Quaternius website

---

## Contact & Support

**Kit Source:** Quaternius - https://quaternius.com/
**License:** CC0 (Public Domain) - https://creativecommons.org/publicdomain/zero/1.0/
**Documentation:** See `MANUAL_DOWNLOAD_INSTRUCTIONS.md` for detailed steps

**Questions:**
- If download link changed: Check https://quaternius.com/packs/
- If FBX files have different names: Update `convert_quaternius.sh` accordingly
- If Blender unavailable: Use Alternative 1 (online converter)

---

## Summary

**Automated as much as possible.** All conversion and integration steps are scripted and ready to run. Only the initial download requires manual intervention due to website limitations.

**Estimated total time after manual download:** 15-30 minutes (mostly automated)

**No code changes needed:** Only asset files and manifest updates, all scripted.

**Ready for handoff** to user for manual download step.
