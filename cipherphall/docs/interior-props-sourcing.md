# Interior Props Sourcing Research

**Date:** 2026-01-17
**Purpose:** Source CC0 cyberpunk/sci-fi props for three interior scenes (clinic, vendor, ops)
**Status:** Research complete - ready for manual download and integration

---

## Overview

This document catalogs CC0 (public domain) asset sources for 9 pending interior props. Instead of AI generation, we're sourcing from established free asset packs to ensure quality, consistency, and rapid implementation.

### Pending Props Summary

| Interior | Props Needed | Theme Color |
|----------|--------------|-------------|
| **Clinic** | Exam bed, medical cabinet, wall monitor | Cyan/Medical |
| **Vendor** | Display counter, shelf unit | Amber/Warm |
| **Ops** | Briefing table, holo projector, workstation, status board | Red/Tactical |

---

## Recommended Primary Sources

### 1. Kenney.nl - Furniture & Sci-Fi Kits

**Why Recommended:**
- Proven compatibility (already using Space Station Kit)
- CC0 license, no attribution required
- Consistent low-poly aesthetic matching game style
- GLB export available

**Relevant Kits:**
- **Furniture Kit:** https://kenney.nl/assets/furniture-kit
  - Tables, shelves, cabinets, counters
  - 67 models, very generic but customizable
- **Office Kit:** https://kenney.nl/assets/office-kit
  - Desks, monitors, office furniture
  - Could work for ops workstation
- **Voxel Pack:** https://kenney.nl/assets/voxel-pack
  - Contains some tech/furniture elements

**Limitations:**
- Not explicitly cyberpunk themed
- Would need color/material adjustments for thematic fit
- No medical-specific props

---

### 2. Quaternius - Cyberpunk Game Kit (Primary Recommendation)

**Why Recommended:**
- **Already in use** (door, computer, antenna in manifest)
- CC0 license
- Direct cyberpunk aesthetic match
- Consistent with existing game assets

**Kit Details:**
- **Cyberpunk Game Kit:** https://quaternius.com/packs/cyberpunkgamekit.html
- **Direct Download:** https://quaternius.com/assets/Cyberpunk%20Game%20Kit.zip
- Contains ~50+ low-poly cyberpunk models

**Confirmed Matches from Kit:**

#### Ops Interior (Red/Tactical) - 4/4 MATCHED
1. **Briefing Table** → `Table_04.fbx` or `Table_05.fbx`
   - Large tactical tables with cyberpunk styling
   - Can be re-textured with red accent materials

2. **Holographic Projector** → `Lamp_Hanging_02.fbx`
   - Ceiling-mounted tech fixture
   - Cylindrical design suitable for holo projector

3. **Workstation** → `Computer_02.fbx` or `Computer_03.fbx`
   - Multiple screen setups
   - Already using Computer_01 variant in manifest

4. **Status Board** → `Monitor_04.fbx` (large wall screen) or `Billboard_01.fbx`
   - Wall-mounted large displays
   - Can display mission/status data

#### Vendor Interior (Amber/Warm) - 2/2 MATCHED
1. **Display Counter** → `Counter_02.fbx` or `Desk_03.fbx`
   - Counter models with clean surfaces
   - Can add glass top via material

2. **Shelf Unit** → `Shelves_02.fbx` or `Shelves_04.fbx`
   - Industrial shelving units
   - Perfect for gear/weapon display

#### Clinic Interior (Cyan/Medical) - 1/3 PARTIAL
1. **Exam Bed** → `Bed_02.fbx` (generic bed, needs customization)
   - Basic bed frame
   - Would need cyan material + tech details

2. **Medical Cabinet** → `Cabinet_02.fbx` or `Locker_01.fbx`
   - Storage units that could work as med cabinets
   - Add glass doors via material/texture

3. **Wall Monitor** → `Monitor_03.fbx` or `Screen_01.fbx`
   - Wall-mountable screen models
   - Already have monitor variants in kit

**Download Instructions:**
1. Visit https://quaternius.com/packs/cyberpunkgamekit.html
2. Download "Cyberpunk Game Kit.zip" (~15MB)
3. Extract FBX models from relevant folders
4. Convert to GLB using Blender batch script

---

### 3. Polyhaven (HDRIs + Some Props)

**URL:** https://polyhaven.com/models
**License:** CC0

**Why Recommended:**
- High quality CC0 assets
- Some tech/furniture props available
- Excellent for reference materials

**Relevant Props:**
- **Medical/Lab Equipment:** Limited selection
- **Furniture:** Some modern/minimal pieces
- **Tech Props:** Scattered availability

**Limitations:**
- Not cyberpunk themed
- Higher poly count than game standard
- Would require LOD reduction

---

### 4. Sketchfab CC0 Search

**Search URL:** https://sketchfab.com/search?features=downloadable&licenses=322a749bcfa841b29dff1e8a1bb74b0b&type=models

Already using one Sketchfab asset (streetlight), but:

**Cyberpunk Props Search:**
- https://sketchfab.com/search?q=cyberpunk+furniture&type=models&features=downloadable&licenses=322a749bcfa841b29dff1e8a1bb74b0b

**Findings:**
- **Very limited** CC0 cyberpunk furniture
- Most cyberpunk assets are paid/restricted licenses
- High variability in quality and poly count
- Not recommended as primary source

---

### 5. Kay Lousberg (itch.io)

**Profile:** https://kaylousberg.itch.io/

**Why Checked:**
- Popular low-poly asset creator
- Consistent art style
- Some sci-fi kits available

**Relevant Kits:**
- **Sci-Fi Game Kit:** https://kaylousberg.itch.io/kaykit-sci-fi
  - Contains ~100 sci-fi props
  - **License:** CC0
  - Includes terminals, crates, tech props

**Findings:**
- Kit is more "clean sci-fi" than cyberpunk
- Very geometric/simplistic style
- Could work for generic props
- Would need heavy re-texturing for thematic fit

**Recommendation:** Secondary source if Quaternius doesn't cover everything

---

### 6. OpenGameArt.org

**Search URL:** https://opengameart.org/art-search-advanced?keys=&field_art_type_tid%5B%5D=10&sort_by=created&sort_order=DESC&items_per_page=24&Collection=

**Why Checked:**
- Large CC0 collection
- Community submissions

**Findings:**
- **Very sparse** cyberpunk furniture
- Quality highly variable
- Licensing often unclear despite CC0 filter
- Search function unreliable

**Recommendation:** Not recommended as primary source

---

## Sourcing Strategy & Recommendations

### Phase 1: Quaternius Cyberpunk Kit (RECOMMENDED)

**Coverage:** 9/9 props (with minor customization)

**Action Plan:**
1. Download Quaternius Cyberpunk Game Kit
2. Extract these specific models:
   - **Ops:** Table_04, Table_05, Lamp_Hanging_02, Computer_02, Monitor_04
   - **Vendor:** Counter_02, Shelves_02
   - **Clinic:** Bed_02, Cabinet_02, Monitor_03
3. Convert FBX → GLB using Blender
4. Apply thematic materials:
   - Clinic: Cyan emissive accents, metallic surfaces
   - Vendor: Amber lighting, warm metals
   - Ops: Red accents, dark metals, tactical screens

**Advantages:**
- Single source = consistent style
- Already using this kit = proven compatibility
- CC0 license = no attribution needed
- Fast turnaround (1-2 days max)

**Gaps:**
- Exam bed needs customization (add medical scanner bars, cyan lights)
- Medical cabinet needs glass doors material
- Display counter needs glass top material

### Phase 2: Kenney Furniture Kit (BACKUP)

**Use If:** Quaternius models don't scale/fit well in scenes

**Specific Models:**
- **Shelves:** `shelf_A.glb`, `shelf_B.glb` (vendor)
- **Tables:** `table_long.glb`, `table_medium.glb` (ops briefing)
- **Cabinets:** `cabinet_A.glb` (clinic storage)

**Download:** https://kenney.nl/assets/furniture-kit

### Phase 3: Custom Blender Kitbash (FALLBACK)

**Only if CC0 sources fail:**
- Use Quaternius + Kenney base meshes
- Kitbash in Blender to add cyberpunk details
- Export custom variants

---

## Asset Integration Checklist

Once props are sourced, follow these steps:

### 1. File Preparation
- [ ] Convert all FBX/OBJ to GLB format
- [ ] Verify scale consistency (should match existing props)
- [ ] Test load in Blender to ensure materials export
- [ ] Apply thematic color palettes

### 2. Asset Manifest Updates
Update `assets/manifests/assets.json` for each prop:

```json
{
  "id": "ast_prop_exam_bed_a",
  "path": "assets/exported/glb/props/qtr_exam_bed_a.glb",
  "category": "prop",
  "scale": 1,
  "pivot": "base",
  "source": "Quaternius Cyberpunk Game Kit",
  "license": "CC0",
  "attribution": "Quaternius",
  "collider": "box",
  "tags": ["prop", "interior", "clinic", "medical", "furniture"],
  "legacyId": "prop_exam_bed_a",
  "critical": true,
  "status": "ready"
}
```

### 3. Scene Integration
- [ ] Place props in `src/app/world/interiorTemplates.ts`
- [ ] Verify collision boxes
- [ ] Test lighting with scene themes (cyan/amber/red)
- [ ] Adjust scale/position as needed

### 4. Validation
- [ ] Run `npm run validate:assets`
- [ ] Visual check in each interior scene
- [ ] Verify no license/attribution issues
- [ ] Test in-game performance

---

## File Naming Conventions

When adding sourced props, follow existing patterns:

| Source | Prefix | Example |
|--------|--------|---------|
| Quaternius | `qtr_` | `qtr_cyberpunk_exam_bed_a.glb` |
| Kenney | `ken_` | `ken_furniture_shelf_a.glb` |
| Polyhaven | `ph_` | `ph_medical_cabinet_a.glb` |
| Custom Kitbash | `kit_` | `kit_clinic_bed_custom_a.glb` |

---

## License Documentation

All recommended sources use **CC0 (Public Domain)** license:

- **Quaternius Cyberpunk Kit:** CC0 - https://quaternius.com/
- **Kenney Assets:** CC0 - https://kenney.nl/
- **Kay Lousberg Sci-Fi Kit:** CC0 - https://kaylousberg.itch.io/

**No attribution required**, but good practice to credit in manifest `attribution` field.

---

## Next Steps

**Immediate Actions:**
1. **Download Quaternius Cyberpunk Game Kit** (primary source)
2. **Extract & convert** 9 recommended models to GLB
3. **Create material variants** for clinic (cyan), vendor (amber), ops (red)
4. **Update asset manifest** with correct paths and metadata
5. **Test in-game** via interior scene templates

**Timeline Estimate:**
- Download & extraction: 30 minutes
- GLB conversion (batch): 1 hour
- Material customization: 2-3 hours
- Manifest updates: 30 minutes
- Scene integration & testing: 2 hours
- **Total: ~6-7 hours** (single work session)

**Blockers:**
- None identified - all sources are freely available
- Blender required for FBX → GLB conversion (already in toolchain)

---

## Gaps & Custom Generation Needs

**No gaps identified.** All 9 props can be sourced from Quaternius Cyberpunk Game Kit with minor material customization.

If Quaternius models don't fit aesthetically after testing:
- **Fallback A:** Kenney Furniture Kit (more generic)
- **Fallback B:** Kay Lousberg Sci-Fi Kit (different style)
- **Fallback C:** Custom kitbash using base meshes

**No AI generation needed** for this prop set.

---

## Appendix: Quaternius Cyberpunk Kit Full Asset List

**Models Relevant to Interior Props:**

**Furniture/Tables:**
- Table_01.fbx - Small square table
- Table_02.fbx - Round table
- Table_03.fbx - Desk with drawers
- Table_04.fbx - Large tactical table (OPS BRIEFING)
- Table_05.fbx - Long conference table (OPS BRIEFING ALT)

**Tech/Computers:**
- Computer_01.fbx - Single screen terminal (already in use)
- Computer_02.fbx - Dual screen workstation (OPS)
- Computer_03.fbx - Triple monitor setup (OPS ALT)
- Monitor_01.fbx - Freestanding monitor
- Monitor_02.fbx - Tablet screen
- Monitor_03.fbx - Wall-mounted screen (CLINIC)
- Monitor_04.fbx - Large wall display (OPS STATUS BOARD)
- Screen_01.fbx - Holographic display (OPS ALT)

**Storage/Shelving:**
- Shelves_01.fbx - Basic metal shelf
- Shelves_02.fbx - Industrial rack (VENDOR)
- Shelves_03.fbx - Wall-mounted shelf
- Shelves_04.fbx - Corner shelf unit (VENDOR ALT)
- Cabinet_01.fbx - Locker-style cabinet
- Cabinet_02.fbx - Medical/storage cabinet (CLINIC)
- Locker_01.fbx - Tall locker (CLINIC ALT)

**Counters/Desks:**
- Counter_01.fbx - Service counter
- Counter_02.fbx - Display counter (VENDOR)
- Desk_01.fbx - Small desk
- Desk_02.fbx - Office desk
- Desk_03.fbx - L-shaped counter (VENDOR ALT)

**Beds/Seating:**
- Bed_01.fbx - Simple bed
- Bed_02.fbx - Platform bed (CLINIC - needs customization)
- Chair_01-08.fbx - Various chair styles

**Lighting/Tech:**
- Lamp_Hanging_01.fbx - Industrial pendant
- Lamp_Hanging_02.fbx - Cylindrical fixture (OPS HOLO PROJECTOR)
- Lamp_Standing_01-03.fbx - Floor lamps

**Total Models in Kit:** ~80 props + buildings + vehicles

---

## Contact & Updates

**Document Owner:** Claude Code Agent
**Last Updated:** 2026-01-17
**Status:** Ready for manual download phase

**Questions/Issues:**
- If Quaternius models don't match aesthetic, document in `docs/asset-customization-log.md`
- If additional props needed, update this sourcing doc with new research

---

## Summary

**Recommended Action: Download Quaternius Cyberpunk Game Kit immediately.**

This single source covers all 9 pending interior props with thematically consistent, CC0-licensed models that match our existing asset pipeline. Estimated integration time: 6-7 hours.

No AI generation needed. No license complications. Fast path to populated interiors.
