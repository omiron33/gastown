#!/usr/bin/env node
/**
 * Migration Script: Add Standee Schema Fields to Asset Catalog
 *
 * Phase 6 Task: Migrate existing catalog entries to standee schema
 *
 * Adds: sizeClass, hexFootprint, needs3DMesh to each catalog entry
 */

import { readFileSync, writeFileSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const catalogPath = join(__dirname, '../assets/pipeline/asset-catalog.json');

// Size class assignment rules
function getSizeClass(entry) {
  const { category, subcategory, race, tags } = entry;

  // Buildings are large 3D structures
  if (category === 'building') {
    // Landmarks and towers are huge
    if (subcategory === 'landmark' || entry.displayName.includes('Tower') || entry.displayName.includes('Warehouse')) {
      return 'huge';
    }
    // Most buildings are large
    return 'large';
  }

  // Props vary by type
  if (category === 'prop') {
    // Small items: loot, decor items
    if (subcategory === 'loot' ||
        entry.displayName.includes('Barrel') ||
        entry.displayName.includes('Crate') ||
        entry.displayName.includes('Sign') ||
        entry.displayName.includes('Antenna') ||
        entry.displayName.includes('Module') ||
        entry.displayName.includes('Shard') ||
        entry.displayName.includes('Crystal')) {
      return 'small';
    }
    // Standard: terminals, furniture, most props
    return 'standard';
  }

  // NPCs depend on race
  if (category === 'npc') {
    // Trolls are huge
    if (race === 'troll') {
      return 'huge';
    }
    // Named NPCs (key characters) are slightly larger
    if (subcategory === 'named' || subcategory === 'player') {
      return 'large';
    }
    // Dwarves and children are small
    if (race === 'dwarf' || entry.displayName.includes('Child')) {
      return 'small';
    }
    // Standard humanoids
    return 'standard';
  }

  // ICE entities
  if (category === 'ice') {
    // Boss-level ICE
    if (subcategory === 'daemon' || tags?.includes('boss')) {
      return 'large';
    }
    // Heavy sentries
    if (entry.displayName.includes('Heavy')) {
      return 'large';
    }
    // Nodes and small ICE
    if (subcategory === 'node') {
      return 'small';
    }
    return 'standard';
  }

  // Markers are small UI elements
  if (category === 'marker') {
    return 'small';
  }

  // Environment varies
  if (category === 'environment') {
    // Skyboxes and backdrops are huge
    if (subcategory === 'skybox' || subcategory === 'backdrop') {
      return 'huge';
    }
    // Ground tiles are large
    return 'large';
  }

  // Default
  return 'standard';
}

// Hex footprint based on size class
function getHexFootprint(sizeClass) {
  return sizeClass === 'huge' ? 2 : 1;
}

// Determine if asset needs full 3D mesh (vs standee cutout)
function getNeeds3DMesh(entry) {
  const { category, subcategory } = entry;

  // Buildings need 3D for architectural detail
  if (category === 'building') {
    return true;
  }

  // Environment assets (ground tiles, skyboxes) need 3D
  if (category === 'environment') {
    return true;
  }

  // Props with complex 3D requirements
  if (category === 'prop') {
    // Infrastructure props (street lights, walls) benefit from 3D
    if (subcategory === 'infrastructure') {
      return true;
    }
    // Some furniture needs 3D (benches people sit on, computer consoles)
    if (subcategory === 'furniture' &&
        (entry.displayName.includes('Bench') || entry.displayName.includes('Console'))) {
      return true;
    }
    // Most props work as standees
    return false;
  }

  // NPCs, ICE, markers all work great as standees
  return false;
}

// Load catalog
console.log('Loading catalog from:', catalogPath);
const catalog = JSON.parse(readFileSync(catalogPath, 'utf-8'));

// Migrate each entry
console.log(`Migrating ${catalog.requirements.length} entries...`);

let migrated = 0;
let alreadyMigrated = 0;

for (const entry of catalog.requirements) {
  // Check if already migrated
  if (entry.sizeClass !== undefined && entry.hexFootprint !== undefined && entry.needs3DMesh !== undefined) {
    alreadyMigrated++;
    continue;
  }

  // Apply migration
  const sizeClass = getSizeClass(entry);
  entry.sizeClass = sizeClass;
  entry.hexFootprint = getHexFootprint(sizeClass);
  entry.needs3DMesh = getNeeds3DMesh(entry);
  migrated++;
}

// Update catalog metadata
catalog.version = '2.0.0';
catalog.generatedAt = new Date().toISOString();
catalog.standeeSchema = true;

// Update stats
catalog.stats.bySizeClass = {
  small: catalog.requirements.filter(e => e.sizeClass === 'small').length,
  standard: catalog.requirements.filter(e => e.sizeClass === 'standard').length,
  large: catalog.requirements.filter(e => e.sizeClass === 'large').length,
  huge: catalog.requirements.filter(e => e.sizeClass === 'huge').length,
};
catalog.stats.needs3DMesh = catalog.requirements.filter(e => e.needs3DMesh).length;
catalog.stats.standeesOnly = catalog.requirements.filter(e => !e.needs3DMesh).length;

// Write updated catalog
writeFileSync(catalogPath, JSON.stringify(catalog, null, 2) + '\n');

console.log('\n=== Migration Complete ===');
console.log(`Migrated: ${migrated} entries`);
console.log(`Already migrated: ${alreadyMigrated} entries`);
console.log(`\nSize class distribution:`);
console.log(`  small: ${catalog.stats.bySizeClass.small}`);
console.log(`  standard: ${catalog.stats.bySizeClass.standard}`);
console.log(`  large: ${catalog.stats.bySizeClass.large}`);
console.log(`  huge: ${catalog.stats.bySizeClass.huge}`);
console.log(`\nPipeline path:`);
console.log(`  Standees only (cutout): ${catalog.stats.standeesOnly}`);
console.log(`  Needs 3D mesh: ${catalog.stats.needs3DMesh}`);
console.log(`\nCatalog version: ${catalog.version}`);
