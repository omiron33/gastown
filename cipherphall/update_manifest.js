#!/usr/bin/env node
/**
 * Update asset manifest with Quaternius prop paths
 * Run after copying GLB files to assets/exported/glb/props/
 */

const fs = require('fs');
const path = require('path');

const manifestPath = path.join(__dirname, 'assets/manifests/assets.json');
const propsDir = path.join(__dirname, 'assets/exported/glb/props');

// Mapping of asset IDs to GLB filenames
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

console.log('=====================================');
console.log('Asset Manifest Update Script');
console.log('=====================================\n');

// Check if manifest exists
if (!fs.existsSync(manifestPath)) {
    console.error(`ERROR: Manifest not found at ${manifestPath}`);
    process.exit(1);
}

// Load manifest
const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
console.log(`Loaded manifest with ${manifest.assets.length} assets\n`);

// Check which GLB files exist
console.log('Checking for GLB files in props directory...');
const existingFiles = {};
for (const [id, filename] of Object.entries(propMapping)) {
    const filePath = path.join(propsDir, filename);
    const exists = fs.existsSync(filePath);
    existingFiles[id] = exists;

    if (exists) {
        const stats = fs.statSync(filePath);
        const sizeKB = (stats.size / 1024).toFixed(1);
        console.log(`  ✓ ${filename} (${sizeKB} KB)`);
    } else {
        console.log(`  ✗ ${filename} (NOT FOUND)`);
    }
}
console.log('');

// Update manifest
let updatedCount = 0;
let missingCount = 0;

manifest.assets = manifest.assets.map(asset => {
    if (propMapping[asset.id]) {
        const filename = propMapping[asset.id];
        const exists = existingFiles[asset.id];

        if (exists) {
            updatedCount++;
            console.log(`Updating ${asset.id}:`);
            console.log(`  Path: assets/exported/glb/props/${filename}`);
            console.log(`  Source: Quaternius Cyberpunk Game Kit`);
            console.log(`  License: CC0\n`);

            // Create updated asset with status removed
            const { status, description, ...restAsset } = asset;

            return {
                ...restAsset,
                path: `assets/exported/glb/props/${filename}`,
                source: 'Quaternius Cyberpunk Game Kit',
                license: 'CC0',
                attribution: 'Quaternius'
            };
        } else {
            missingCount++;
            console.log(`WARNING: ${asset.id} file not found, keeping pending status\n`);
            return asset; // Keep as-is if file doesn't exist
        }
    }
    return asset;
});

// Write updated manifest
fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2) + '\n');

console.log('=====================================');
console.log('Summary');
console.log('=====================================');
console.log(`Total props to update: ${Object.keys(propMapping).length}`);
console.log(`Successfully updated: ${updatedCount}`);
console.log(`Missing files: ${missingCount}`);
console.log('');

if (updatedCount > 0) {
    console.log('✓ Manifest updated successfully!');
    console.log(`  File: ${manifestPath}\n`);
}

if (missingCount > 0) {
    console.log('⚠ Warning: Some GLB files are missing');
    console.log('  Copy all GLB files to assets/exported/glb/props/ and run again\n');
    process.exit(1);
}

console.log('Next steps:');
console.log('  1. Validate manifest: npm run validate:assets');
console.log('  2. Commit changes: git add assets/ && git commit');
console.log('');
