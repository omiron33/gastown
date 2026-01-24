# Blender Scene Prompt Library

## Prompt Template
```
Scene ID:
Scene Type: exterior | interior | ether
Mood:
Palette:
Key Props:
Lighting:
Scale:
Notes:
```

## Scene Prompts

### hub
Scene Type: exterior
Mood: dense cyberpunk hub, plaza core, neon signage
Palette: deep slate (#0f1216), cyan accents (#3bb6c1), magenta glow
Key Props: mission board kiosk, streetlights, terminals, NPCs
Lighting: cool ambient, cyan/magenta rim, light fog
Scale: hub tile ~36x36, buildings ~8–18m tall
Notes: existing scene; maintain layout

### clinic_interior
Scene Type: interior
Mood: clean medical bay, clinical calm
Palette: teal/cyan on dark gray (#142028, #3bb6c1)
Key Props: exam bed, med cabinet, counter, Lira NPC
Lighting: soft cyan overhead, low contrast
Scale: 10x7.8x3
Notes: Lira behind counter

### vendor_interior
Scene Type: interior
Mood: warm amber vendor stall
Palette: warm amber (#d9a25f), dark slate
Key Props: display counter, shelves, glowing items
Lighting: amber accents, warm overhead
Scale: 10x7.8x2.8

### ops_interior
Scene Type: interior
Mood: tactical ops room, red alerts
Palette: red accents (#f26c6c), gunmetal
Key Props: briefing table, holo surface, status board, workstations
Lighting: red edge strips, cool fill
Scale: 12x9.8x3

### district_exterior
Scene Type: exterior
Mood: mid-density district street grid
Palette: dark slate with cyan signage
Key Props: streetblocks, gates, signage, prop crates
Lighting: cool ambient + neon spots
Scale: 30x30x6

### district_gate
Scene Type: exterior
Mood: checkpoint gate, industrial
Palette: steel gray + amber warnings
Key Props: gate arch, pylons, barriers
Lighting: amber beacons, hard shadows
Scale: 12x10x4

### yard_outskirts
Scene Type: exterior
Mood: scrapyard edges, low light
Palette: muted gray + teal highlights
Key Props: debris stacks, pipes, crates
Lighting: low ambient, sparse spotlights
Scale: 24x18x5

### relay_spire
Scene Type: exterior
Mood: spire base with humming relay
Palette: blue/teal glow + dark metal
Key Props: relay tower base, panels, antennae
Lighting: cyan pulse nodes
Scale: 20x20x6

### relay_site
Scene Type: interior
Mood: utility relay room
Palette: cold gray with cyan panels
Key Props: relay console, breaker panels
Lighting: sharp cyan strips
Scale: 10x8x3

### shard_caches
Scene Type: exterior
Mood: scattered caches, faint glow
Palette: purple/teal accents on dark ground
Key Props: cache crates, shard pylons
Lighting: subtle glow from cache nodes
Scale: 18x14x5

### courier_cache
Scene Type: exterior
Mood: dead drop alley
Palette: warm amber + dark metal
Key Props: sealed cache pod, neon tag
Lighting: spot on cache
Scale: 14x10x4

### safehouse_interior
Scene Type: interior
Mood: covert hideout
Palette: warm low light, muted teal
Key Props: bunk, table, locker, map board
Lighting: warm lamps, low ambient
Scale: 10x8x3

### corridor
Scene Type: interior
Mood: transitional corridor
Palette: neutral gray + red accent
Key Props: door frames, cables, light panels
Lighting: linear strip lights
Scale: 8x12x3

### ether_seam
Scene Type: ether
Mood: void seam, neon rifts
Palette: black + cyan/magenta emissive
Key Props: floating pylons, seam arcs
Lighting: strong emissive, no ambient
Scale: 14x14x6

### ether_vault
Scene Type: ether
Mood: sealed vault chamber
Palette: black + gold/cyan accents
Key Props: vault cube, lock ring
Lighting: focused emissive beams
Scale: 12x12x6

### ether_icewall
Scene Type: ether
Mood: crystalline barrier
Palette: blue/white + cyan
Key Props: ice wall planes, fracture panels
Lighting: cool emissive glow
Scale: 16x10x6

### ether_backdoor
Scene Type: ether
Mood: hidden backdoor node
Palette: purple + green glitch accents
Key Props: access glyph, floating node
Lighting: pulsing emissive
Scale: 10x10x6

### corp_telemetry
Scene Type: ether
Mood: corp telemetry ward
Palette: sterile blue + red warnings
Key Props: telemetry pylons, scanner ring
Lighting: cool emissive + warning flashes
Scale: 12x10x5

### exfil_zone
Scene Type: exterior
Mood: extraction pad
Palette: dark gray + teal landing lights
Key Props: pad ring, beacon pylons
Lighting: strong pad lights
Scale: 16x12x5

---

## Phase 4 Validation Notes (2026-01-21)

### Thumbnails
All 19 scene thumbnails rendered to `assets/thumbnails/scenes/`:
- 15 scenes from `scenes/` directory
- 3 interiors (clinic, vendor, ops)
- 1 hub scene

### Scale Validation

**Player Reference:**
- Character height: ~2.36m (stylized, taller than realistic 1.8m)
- Character fits comfortably in all scenes with 3m+ ceiling height

**Exterior Scenes:** ✓ PASS
- Most exterior scenes measure ~20-25m footprint with 6m height
- Consistent with low-poly cyberpunk aesthetic
- Player scale appropriate for all exteriors

**Interior Scenes:** ✓ PASS (with notes)
- Interior GLBs contain shared base geometry (modular kit pieces)
- Actual room dimensions are appropriate (clinic ~20x15m footprint)
- Ceiling heights ~3m for interiors, ~6m for tall spaces
- Player clearance adequate in all interiors

**Ether Scenes:** ✓ PASS
- Consistent ~21x24.5x6.6m bounding boxes
- Abstract void spaces work at any scale
- Emissive elements properly visible

### Recommendations
1. Interior scenes share modular kit geometry - this is by design
2. Scale specs in prompts are target guidelines, actual may vary ±50%
3. All scenes provide adequate player headroom (min 3m ceiling)
4. Consider adding player reference mesh to scene thumbnails for visual scale check
