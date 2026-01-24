#!/usr/bin/env node
/**
 * Migration script: Convert name-based asset IDs to immutable IDs
 *
 * New ID format: ast_{8-hex-chars} (e.g., ast_a1b2c3d4)
 *
 * This script:
 * 1. Generates new immutable IDs for all catalog assets
 * 2. Creates an ID mapping file
 * 3. Updates catalog, manifest, and generates SQL for database
 * 4. Renames generated files/directories
 */

import { randomUUID } from 'crypto';
import fs from 'fs';
import path from 'path';

const CATALOG_PATH = './assets/pipeline/asset-catalog.json';
const MANIFEST_PATH = './assets/manifests/assets.json';
const MAPPING_PATH = './assets/pipeline/id-mapping.json';
const GENERATED_IMAGES_PATH = './assets/generated/images';
const GENERATED_MESHES_PATH = './assets/generated/meshes';

// Generate a short immutable ID
function generateImmutableId() {
  return 'ast_' + randomUUID().replace(/-/g, '').substring(0, 8);
}

// Load JSON file
function loadJson(filePath) {
  return JSON.parse(fs.readFileSync(filePath, 'utf-8'));
}

// Save JSON file
function saveJson(filePath, data) {
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2) + '\n');
}

// Main migration function
async function migrate() {
  console.log('=== Asset ID Migration ===\n');

  // Load catalog
  const catalog = loadJson(CATALOG_PATH);
  console.log(`Loaded catalog with ${catalog.requirements.length} assets\n`);

  // Generate ID mapping
  const idMapping = {};
  const reverseMapping = {}; // newId -> oldId for reference

  for (const asset of catalog.requirements) {
    const oldId = asset.id;
    const newId = generateImmutableId();
    idMapping[oldId] = newId;
    reverseMapping[newId] = oldId;
  }

  // Save mapping file
  const mappingData = {
    generatedAt: new Date().toISOString(),
    description: 'Mapping from legacy name-based IDs to immutable IDs',
    oldToNew: idMapping,
    newToOld: reverseMapping
  };
  saveJson(MAPPING_PATH, mappingData);
  console.log(`Saved ID mapping to ${MAPPING_PATH}\n`);

  // Update catalog
  console.log('Updating catalog...');
  for (const asset of catalog.requirements) {
    const oldId = asset.id;
    const newId = idMapping[oldId];

    // Store old ID as legacyId for reference
    asset.legacyId = oldId;
    asset.id = newId;

    // Update linkedPoiIds - these stay as POI IDs, not asset IDs
    // (linkedPoiIds reference POI entries, not other assets)
  }
  saveJson(CATALOG_PATH, catalog);
  console.log(`Updated ${catalog.requirements.length} catalog entries\n`);

  // Update manifest
  console.log('Updating manifest...');
  const manifest = loadJson(MANIFEST_PATH);
  let manifestUpdates = 0;

  for (const asset of manifest.assets) {
    if (idMapping[asset.id]) {
      asset.legacyId = asset.id;
      asset.id = idMapping[asset.id];
      manifestUpdates++;
    }
  }
  saveJson(MANIFEST_PATH, manifest);
  console.log(`Updated ${manifestUpdates} manifest entries\n`);

  // Generate SQL for database updates
  console.log('Generating database update SQL...');
  const sqlStatements = [];

  // Update asset_pipeline_state
  for (const [oldId, newId] of Object.entries(idMapping)) {
    sqlStatements.push(
      `UPDATE asset_pipeline_state SET asset_id = '${newId}' WHERE asset_id = '${oldId}';`
    );
  }

  // Update image_runs
  for (const [oldId, newId] of Object.entries(idMapping)) {
    sqlStatements.push(
      `UPDATE image_runs SET asset_id = '${newId}' WHERE asset_id = '${oldId}';`
    );
  }

  const sqlPath = './scripts/migrate-ids.sql';
  fs.writeFileSync(sqlPath, sqlStatements.join('\n') + '\n');
  console.log(`Generated SQL at ${sqlPath}\n`);

  // Find and rename generated directories
  console.log('Finding generated files to rename...');
  const renameOperations = [];

  // Check images directory
  if (fs.existsSync(GENERATED_IMAGES_PATH)) {
    const imageFiles = fs.readdirSync(GENERATED_IMAGES_PATH);
    for (const file of imageFiles) {
      // Files are like: img-1768357197622_2.png - they don't contain asset IDs directly
      // The asset ID is tracked in the database, not the filename
    }
  }

  // Check meshes directory - these have asset IDs in folder names
  if (fs.existsSync(GENERATED_MESHES_PATH)) {
    const meshDirs = fs.readdirSync(GENERATED_MESHES_PATH);
    for (const dir of meshDirs) {
      // Directories are like: img-1768357158373-prop_term_mission_a
      for (const [oldId, newId] of Object.entries(idMapping)) {
        if (dir.includes(oldId)) {
          const oldPath = path.join(GENERATED_MESHES_PATH, dir);
          const newDir = dir.replace(oldId, newId);
          const newPath = path.join(GENERATED_MESHES_PATH, newDir);
          renameOperations.push({ oldPath, newPath, oldId, newId });
        }
      }
    }
  }

  console.log(`Found ${renameOperations.length} directories to rename\n`);

  // Perform renames
  for (const op of renameOperations) {
    console.log(`  Renaming: ${path.basename(op.oldPath)} -> ${path.basename(op.newPath)}`);
    fs.renameSync(op.oldPath, op.newPath);
  }

  // Update manifest paths after renames
  console.log('\nUpdating manifest paths...');
  const manifestReloaded = loadJson(MANIFEST_PATH);
  for (const asset of manifestReloaded.assets) {
    if (asset.path && asset.path.includes('assets/generated/meshes/')) {
      for (const op of renameOperations) {
        const oldDirName = path.basename(op.oldPath);
        const newDirName = path.basename(op.newPath);
        if (asset.path.includes(oldDirName)) {
          asset.path = asset.path.replace(oldDirName, newDirName);
          console.log(`  Updated path for ${asset.id}`);
        }
      }
    }
  }
  saveJson(MANIFEST_PATH, manifestReloaded);

  // Generate SQL for updating image_runs paths
  const pathUpdateSql = [];
  for (const op of renameOperations) {
    const oldDirName = path.basename(op.oldPath);
    const newDirName = path.basename(op.newPath);
    pathUpdateSql.push(
      `UPDATE image_runs SET mesh_path = REPLACE(mesh_path, '${oldDirName}', '${newDirName}') WHERE mesh_path LIKE '%${oldDirName}%';`
    );
  }

  if (pathUpdateSql.length > 0) {
    fs.appendFileSync(sqlPath, '\n-- Path updates\n' + pathUpdateSql.join('\n') + '\n');
    console.log('\nAppended path update SQL\n');
  }

  console.log('=== Migration Complete ===');
  console.log('\nNext steps:');
  console.log('1. Review the changes in the catalog and manifest');
  console.log('2. Run the SQL in scripts/migrate-ids.sql against the database');
  console.log('3. Test the application');
}

migrate().catch(console.error);
