# Manual Download Instructions for Quaternius Interior Props

**Status:** Automated download failed - Manual download required
**Date:** 2026-01-17
**Worktree:** `/Users/shanefisher/Code/cipherphall-props`
**Branch:** `feature/quaternius-props`

---

## Why Manual Download is Required

The Quaternius website uses a download button/form that cannot be scripted via `curl`. The download link at `https://quaternius.com/assets/Cyberpunk%20Game%20Kit.zip` returns an HTML page instead of the ZIP file.

---

## Manual Download Steps

### Step 1: Download the Kit

1. Visit: https://quaternius.com/packs/cyberpunkgamekit.html
2. Click the **"Download"** button
3. Save `Cyberpunk Game Kit.zip` to `/tmp/`

Expected file size: ~15-20 MB (NOT 5.7 KB)

### Step 2: Extract the Kit

```bash
cd /tmp
unzip "Cyberpunk Game Kit.zip" -d quaternius-cyberpunk
```

### Step 3: Locate FBX Files

The kit should contain an `FBX/` or `Models/` directory with the following files:

**Ops Interior (4 props):**
- `Table_04.fbx` or `Table_05.fbx` - Briefing table
- `Lamp_Hanging_02.fbx` - Holo projector
- `Computer_02.fbx` or `Computer_03.fbx` - Workstation
- `Monitor_04.fbx` - Status board

**Vendor Interior (2 props):**
- `Counter_02.fbx` - Display counter
- `Shelves_02.fbx` or `Shelves_04.fbx` - Shelf unit

**Clinic Interior (3 props):**
- `Bed_02.fbx` - Exam bed
- `Cabinet_02.fbx` or `Locker_01.fbx` - Medical cabinet
- `Monitor_03.fbx` - Wall monitor

### Step 4: Convert FBX to GLB

If **Blender is installed**, run this script:

```bash
cd /Users/shanefisher/Code/cipherphall-props

# Create conversion directory
mkdir -p /tmp/quaternius-glb

# For each FBX file, convert to GLB
# Example for one file:
blender --background --python-expr "
import bpy
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.fbx(filepath='/tmp/quaternius-cyberpunk/FBX/Bed_02.fbx')
bpy.ops.export_scene.gltf(
    filepath='/tmp/quaternius-glb/qtr_exam_bed_a.glb',
    export_format='GLB',
    export_materials='EXPORT',
    export_colors=True
)
"
```

**Recommended batch conversion script:** Create `convert_quaternius.sh`:

```bash
#!/bin/bash
# Convert all needed Quaternius FBX files to GLB

FBX_DIR="/tmp/quaternius-cyberpunk/FBX"
GLB_OUT="/tmp/quaternius-glb"

mkdir -p "$GLB_OUT"

# Function to convert FBX to GLB
convert_fbx() {
    local fbx_file="$1"
    local glb_name="$2"

    blender --background --python-expr "
import bpy
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.fbx(filepath='$fbx_file')
bpy.ops.export_scene.gltf(filepath='$GLB_OUT/$glb_name', export_format='GLB', export_materials='EXPORT')
" > /dev/null 2>&1

    echo "Converted: $glb_name"
}

# Clinic props
convert_fbx "$FBX_DIR/Bed_02.fbx" "qtr_exam_bed_a.glb"
convert_fbx "$FBX_DIR/Cabinet_02.fbx" "qtr_med_cabinet_a.glb"
convert_fbx "$FBX_DIR/Monitor_03.fbx" "qtr_wall_monitor_a.glb"

# Vendor props
convert_fbx "$FBX_DIR/Counter_02.fbx" "qtr_display_counter_a.glb"
convert_fbx "$FBX_DIR/Shelves_02.fbx" "qtr_shelf_unit_a.glb"

# Ops props
convert_fbx "$FBX_DIR/Table_04.fbx" "qtr_briefing_table_a.glb"
convert_fbx "$FBX_DIR/Lamp_Hanging_02.fbx" "qtr_holo_projector_a.glb"
convert_fbx "$FBX_DIR/Computer_02.fbx" "qtr_workstation_a.glb"
convert_fbx "$FBX_DIR/Monitor_04.fbx" "qtr_status_board_a.glb"

echo "Conversion complete! Files in: $GLB_OUT"
```

Then run:
```bash
chmod +x convert_quaternius.sh
./convert_quaternius.sh
```

### Step 5: Copy GLB Files to Assets Directory

```bash
cp /tmp/quaternius-glb/*.glb /Users/shanefisher/Code/cipherphall-props/assets/exported/glb/props/
```

### Step 6: Update Asset Manifest

Run this script to update `assets/manifests/assets.json`:

```bash
cd /Users/shanefisher/Code/cipherphall-props
node << 'EOF'
const fs = require('fs');
const path = require('path');

const manifestPath = 'assets/manifests/assets.json';
const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));

// Prop mapping: id -> filename
const propMapping = {
    'ast_prop_exam_bed_a': 'qtr_exam_bed_a.glb',
    'ast_prop_med_cabinet_a': 'qtr_med_cabinet_a.glb',
    'ast_prop_wall_monitor_a': 'qtr_wall_monitor_a.glb',
    'ast_prop_display_counter_a': 'qtr_display_counter_a.glb',
    'ast_prop_shelf_unit_a': 'qtr_shelf_unit_a.glb',
    'ast_prop_briefing_table_a': 'qtr_briefing_table_a.glb',
    'ast_prop_holo_projector_a': 'qtr_holo_projector_a.glb',
    'ast_prop_workstation_a': 'qtr_workstation_a.glb',
    'ast_prop_status_board_a': 'qtr_status_board_a.glb'
};

manifest.assets = manifest.assets.map(asset => {
    if (propMapping[asset.id]) {
        return {
            ...asset,
            path: `assets/exported/glb/props/${propMapping[asset.id]}`,
            source: 'Quaternius Cyberpunk Game Kit',
            license: 'CC0',
            attribution: 'Quaternius',
            status: undefined // Remove pending status
        };
    }
    return asset;
});

fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2) + '\n');
console.log('Asset manifest updated!');
EOF
```

### Step 7: Validate

```bash
# Check files exist
ls -lh assets/exported/glb/props/qtr_*.glb

# Validate manifest
npm run validate:assets
```

---

## Alternative: If Blender is NOT Available

### Option A: Use Online Converter
1. Upload FBX files to: https://products.aspose.app/3d/conversion/fbx-to-glb
2. Download converted GLB files
3. Rename according to mapping above
4. Continue from Step 5

### Option B: Use FBX Files Directly
Some 3D loaders (like `three.js`) support FBX with the FBXLoader plugin:
- Skip GLB conversion
- Update manifest paths to point to `.fbx` files
- Add FBXLoader to the app (may require additional dependencies)

---

## Expected Final State

After completion, you should have:

**Files in `assets/exported/glb/props/`:**
- `qtr_exam_bed_a.glb`
- `qtr_med_cabinet_a.glb`
- `qtr_wall_monitor_a.glb`
- `qtr_display_counter_a.glb`
- `qtr_shelf_unit_a.glb`
- `qtr_briefing_table_a.glb`
- `qtr_holo_projector_a.glb`
- `qtr_workstation_a.glb`
- `qtr_status_board_a.glb`

**Updated manifest entries:**
- All 9 props with `path` set to actual GLB paths
- `source: "Quaternius Cyberpunk Game Kit"`
- `license: "CC0"`
- `status` field removed (no longer pending)

---

## Troubleshooting

### Download button doesn't work
- Try different browser
- Check for JavaScript blockers
- Try direct contact: https://quaternius.com/

### FBX files have different names
- List all files in the extracted kit: `ls /tmp/quaternius-cyberpunk/FBX/`
- Match by category (Table*, Monitor*, etc.)
- Update conversion script with actual filenames

### Blender conversion fails
- Ensure Blender is in PATH: `which blender`
- Try GUI import/export instead
- Use alternative converter (see Option A above)

### GLB files are too large
- Check file sizes: `du -sh /tmp/quaternius-glb/*.glb`
- Large files (>5MB) may need LOD reduction
- Consider using Blender to simplify mesh before export

---

## Next Steps After Manual Completion

Once files are in place and manifest is updated:

1. **Commit the changes:**
```bash
cd /Users/shanefisher/Code/cipherphall-props
git add assets/exported/glb/props/qtr_*.glb
git add assets/manifests/assets.json
git commit -m "feat: Add Quaternius interior props (9 models)"
```

2. **DO NOT push** (per task instructions)

3. **Report completion** back to main repo

4. **Update main repo plan tracking** (master plan + relevant plan checklists) to mark this parallel task complete

---

## Summary

**Blocker:** Automated download from Quaternius website not possible
**Manual action required:** Download Cyberpunk Game Kit ZIP manually
**Estimated time:** 30-60 minutes (download + conversion + validation)
**No code changes needed:** Only asset files and manifest updates

This is a common limitation when sourcing assets from websites with download forms. The conversion and integration scripts are ready to run once the ZIP file is obtained.
