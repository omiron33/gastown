---
title: Create enumerate-city-assets.mjs with all 90 asset definitions
status: completed
bucket: Done
priority: 1
depends_on: [phase-1-05-test-theme-loading]
plan: plans/cyberpunk-city-asset-pipeline-plan.md
phase: 2
labels:
  - Feature:AssetPipeline
  - Phase:CatalogGeneration
assignee: CodingAgent
---

Create the main script to generate the complete asset catalog.

## Task
Create `scripts/enumerate-city-assets.mjs` that:
- Defines all 90 required assets
- Uses theme system for style prefixes
- Outputs to `assets/pipeline/asset-catalog.json`

## Asset Categories to Define

### Buildings (16 total)
**Hub Architecture:**
- `bld_hub_core_a` - Central hub building (HIGH)
- `bld_relay_spire_a` - Relay Spire landmark (HIGH)
- `bld_district_gate_a` - Teal arch portal gate (HIGH)
- `bld_facade_clinic_a` - Clinic storefront (HIGH)
- `bld_facade_vendor_a` - Vendor storefront (HIGH)
- `bld_facade_ops_a` - Ops center storefront (HIGH)

**District Architecture:**
- `bld_district_tower_a` - Corporate tower (MEDIUM)
- `bld_relay_shed_a` - Relay maintenance building (MEDIUM)
- `bld_seam_housing_a` - Anchor housing unit (MEDIUM)
- `bld_warehouse_a` - Industrial warehouse (MEDIUM)
- `bld_neon_apartment_a` - Apartment block (LOW)
- `bld_data_center_a` - Server building (MEDIUM)

**Ether Structures:**
- `eth_ice_wall_a` - ICE wall barrier (HIGH)
- `eth_corridor_segment_a` - Ether hallway (HIGH)
- `eth_vault_chamber_a` - Vault instance room (MEDIUM)
- `eth_anchor_node_a` - Telemetry anchor (MEDIUM)

### Props & Terminals (21 total)
**Terminals:**
- `prop_terminal_mission_a` - Mission board kiosk (HIGH)
- `prop_terminal_loadout_a` - Loadout dock console (HIGH)
- `prop_terminal_city_scan_a` - City scan console (HIGH)
- `prop_terminal_clinic_a` - Clinic console (HIGH)
- `prop_terminal_vendor_a` - Vendor stall (HIGH)
- `prop_terminal_ops_a` - Ops console (HIGH)
- `prop_terminal_ar_a` - AR settings terminal (LOW)

**Street Props:**
- `prop_neon_sign_a` - Neon signage (MEDIUM)
- `prop_streetlight_cyber_a` - Cyberpunk streetlight (MEDIUM)
- `prop_trash_container_a` - Industrial dumpster (LOW)
- `prop_barrier_a` - Security barrier (LOW)
- `prop_hologram_ad_a` - Holographic advertisement (MEDIUM)
- `prop_antenna_array_a` - Communication antenna (LOW)

**Interactive Objects:**
- `prop_loot_crate_a` - Loot container (HIGH)
- `prop_data_shard_a` - Collectible shard (HIGH)
- `prop_anchor_breaker_a` - Maintenance panel (MEDIUM)
- `prop_beacon_marker_a` - Objective marker (HIGH)

### Tech-Magic Props (8 total)
- `prop_sigil_quieting_a` - Quieting sigil (holographic rune circle) (HIGH)
- `prop_sigil_veil_a` - Veil Protocol sigil (stealth glyph) (MEDIUM)
- `prop_rune_panel_a` - Wall panel with glowing circuit-runes (MEDIUM)
- `prop_mana_crystal_a` - Mana storage crystal (tech container) (MEDIUM)
- `prop_ritual_circle_a` - Ground ritual circle (holographic) (LOW)
- `prop_spirit_anchor_a` - Bound spirit containment unit (MEDIUM)
- `prop_ether_rift_a` - Ether portal/rift effect (HIGH)
- `prop_ward_barrier_a` - Protective ward barrier (hex grid) (MEDIUM)

### Named NPCs (9 total, with race assignments)
- `npc_rook_vance_a` - Human, Operator/quest broker (DONE)
- `npc_lira_voss_a` - Elf, Clinic doctor (HIGH)
- `npc_vendor_a` - Dwarf, Tech merchant (HIGH)
- `npc_yard_runner_a` - Human, Guide NPC (DONE)
- `npc_ashline_a` - Ork, Fixer contact (HIGH)
- `npc_yarrow_a` - Human, Infrastructure specialist (MEDIUM)
- `npc_chrome_ivers_a` - Elf, Rival runner (MEDIUM)
- `npc_sable_a` - Human, Decker cell rep (MEDIUM)
- `npc_null_entity_a` - Entity, Ether spirit (HIGH)

### Background Citizens (22 total)
Pattern: `npc_citizen_{race}_{district}_a/b`
- Human variants for all 4 districts (8)
- Elf variants for corporate, hub (2)
- Ork variants for industrial, slums (4)
- Dwarf variants for industrial, hub (4)
- Troll variants for slums, industrial (4)

### ICE / Enemies (7 total)
- `ice_sentry_a` - Basic sentry (DONE)
- `ice_sentry_b` - Sentry variant, faster (MEDIUM)
- `ice_sentry_heavy_a` - Heavy sentry, armored (MEDIUM)
- `ice_watcher_a` - Bound ether spirit (HIGH)
- `ice_guardian_a` - Heavy ICE, large (MEDIUM)
- `ice_daemon_a` - Daemon entity, corrupted (MEDIUM)
- `ice_black_ice_a` - Black ICE, lethal (LOW)

### Environment (7 total)
- `env_floor_hub_a` - Hub ground tile (HIGH)
- `env_floor_industrial_a` - Industrial district floor (MEDIUM)
- `env_floor_corporate_a` - Corporate district floor (MEDIUM)
- `env_floor_slums_a` - Slums district floor (MEDIUM)
- `env_floor_ether_a` - Ether plane tile (HIGH)
- `env_wall_segment_a` - Modular wall segment (MEDIUM)
- `env_skybox_city_a` - Cyberpunk city skybox (LOW)

## Acceptance Criteria
- [ ] Script runs without errors: `node scripts/enumerate-city-assets.mjs`
- [ ] Output JSON has 90 entries
- [ ] Each entry has: id, displayName, category, basePrompt, priority, tags
- [ ] NPC entries have race field
- [ ] Prompts use style templates from theme

## Notes
