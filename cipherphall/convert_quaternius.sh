#!/bin/bash
# Convert Quaternius Cyberpunk Kit FBX files to GLB
# Usage: ./convert_quaternius.sh

set -e

FBX_DIR="/tmp/quaternius-cyberpunk"
GLB_OUT="/tmp/quaternius-glb"

# Create output directory
mkdir -p "$GLB_OUT"

# Check if Blender is available
if ! command -v blender &> /dev/null; then
    echo "ERROR: Blender not found in PATH"
    echo "Install Blender or use online converter"
    echo "See MANUAL_DOWNLOAD_INSTRUCTIONS.md for alternatives"
    exit 1
fi

# Function to convert FBX to GLB
convert_fbx() {
    local fbx_file="$1"
    local glb_name="$2"

    if [ ! -f "$fbx_file" ]; then
        echo "WARNING: $fbx_file not found, skipping..."
        return
    fi

    echo "Converting: $(basename "$fbx_file") -> $glb_name"

    blender --background --python-expr "
import bpy
import sys

try:
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.fbx(filepath='$fbx_file')
    bpy.ops.export_scene.gltf(
        filepath='$GLB_OUT/$glb_name',
        export_format='GLB',
        export_materials='EXPORT',
        export_colors=True,
        export_apply=True
    )
    print('SUCCESS: $glb_name')
except Exception as e:
    print(f'ERROR: {e}', file=sys.stderr)
    sys.exit(1)
" > /dev/null 2>&1

    if [ $? -eq 0 ]; then
        echo "  ✓ $glb_name"
    else
        echo "  ✗ Failed: $glb_name"
    fi
}

echo "=================================================="
echo "Quaternius Cyberpunk Props FBX → GLB Converter"
echo "=================================================="
echo ""

# Find FBX directory (might be in subdirectory)
if [ -d "$FBX_DIR/FBX" ]; then
    FBX_DIR="$FBX_DIR/FBX"
elif [ -d "$FBX_DIR/Models" ]; then
    FBX_DIR="$FBX_DIR/Models"
elif [ -d "$FBX_DIR/Source/FBX" ]; then
    FBX_DIR="$FBX_DIR/Source/FBX"
fi

echo "Looking for FBX files in: $FBX_DIR"
echo ""

if [ ! -d "$FBX_DIR" ]; then
    echo "ERROR: FBX directory not found!"
    echo "Please extract Cyberpunk Game Kit.zip to /tmp/quaternius-cyberpunk"
    echo ""
    echo "Expected structure:"
    echo "  /tmp/quaternius-cyberpunk/FBX/*.fbx"
    echo "  OR"
    echo "  /tmp/quaternius-cyberpunk/Models/*.fbx"
    exit 1
fi

# List available files for reference
echo "Available FBX files:"
ls "$FBX_DIR"/*.fbx 2>/dev/null | head -20 | sed 's/.*\//  - /'
echo ""

echo "Converting Clinic Props..."
convert_fbx "$FBX_DIR/Bed_02.fbx" "qtr_exam_bed_a.glb"
convert_fbx "$FBX_DIR/Cabinet_02.fbx" "qtr_med_cabinet_a.glb"
convert_fbx "$FBX_DIR/Locker_01.fbx" "qtr_med_cabinet_alt.glb"  # Alternative
convert_fbx "$FBX_DIR/Monitor_03.fbx" "qtr_wall_monitor_a.glb"

echo ""
echo "Converting Vendor Props..."
convert_fbx "$FBX_DIR/Counter_02.fbx" "qtr_display_counter_a.glb"
convert_fbx "$FBX_DIR/Shelves_02.fbx" "qtr_shelf_unit_a.glb"
convert_fbx "$FBX_DIR/Shelves_04.fbx" "qtr_shelf_unit_alt.glb"  # Alternative

echo ""
echo "Converting Ops Props..."
convert_fbx "$FBX_DIR/Table_04.fbx" "qtr_briefing_table_a.glb"
convert_fbx "$FBX_DIR/Table_05.fbx" "qtr_briefing_table_alt.glb"  # Alternative
convert_fbx "$FBX_DIR/Lamp_Hanging_02.fbx" "qtr_holo_projector_a.glb"
convert_fbx "$FBX_DIR/Computer_02.fbx" "qtr_workstation_a.glb"
convert_fbx "$FBX_DIR/Computer_03.fbx" "qtr_workstation_alt.glb"  # Alternative
convert_fbx "$FBX_DIR/Monitor_04.fbx" "qtr_status_board_a.glb"

echo ""
echo "=================================================="
echo "Conversion Complete!"
echo "=================================================="
echo ""
echo "Output directory: $GLB_OUT"
echo ""
ls -lh "$GLB_OUT"/*.glb 2>/dev/null | awk '{print "  " $9 " (" $5 ")"}'
echo ""
echo "Next step: Copy to assets directory"
echo "  cp $GLB_OUT/*.glb assets/exported/glb/props/"
echo ""
