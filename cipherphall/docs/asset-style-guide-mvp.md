# Asset Style Guide & MVP Strategy

> Created: 2026-01-17
> Goal: Achieve smooth, animated low-poly aesthetic like Theo's Cursor project

## The Target Style (Theo's Cursor)

What makes it work:

| Aspect | Technique | Result |
|--------|-----------|--------|
| **Proportions** | Chibi (big head, small body, ~3 head heights) | Cute, readable at distance |
| **Surfaces** | Smooth shading + subdivision modifier | No visible facets |
| **Topology** | Clean edge loops, quad-based | Animation-ready |
| **Rigging** | Proper armature with weight painting | Smooth limb movement |
| **Materials** | Flat colors with subtle gradients | Cohesive look |
| **Lighting** | Soft area lights, ambient occlusion | Depth without harshness |

**Key insight:** This is NOT AI-generated. It's hand-crafted in Blender with animation as a core requirement from the start.

---

## Current Cipherphall Asset State

### What We Have (40 GLBs)

| Category | Count | Source | Quality | Animation-Ready |
|----------|-------|--------|---------|-----------------|
| NPCs (Kenney blocky) | 3 | Kenney CC0 | Blocky style | No |
| NPCs (Quaternius) | 1 | Quaternius CC0 | Better but stiff | No |
| NPCs (Tripo-generated) | 6 | Pipeline | Variable | No |
| Buildings (Kenney) | 3 | Kenney CC0 | Clean modular | N/A |
| Buildings (Tripo) | 4 | Pipeline | Subpar, messy | N/A |
| Props (mixed) | ~15 | Various | OK | N/A |
| Scenes | 15 | Blender-authored | Good | N/A |
| Interior props | 9 | Pending | Not created | N/A |

### Problems

1. **Mixed styles** — Kenney blocky + Quaternius + Tripo = visual chaos
2. **No rigged characters** — Everything is static mesh
3. **Tripo buildings are bad** — Messy topology, wrong aesthetic
4. **9 critical interior props missing** — Can't dress interiors

---

## Recommended Pipeline by Asset Type

### Characters: Blender + Mixamo

**Don't use Tripo for characters.** The topology is wrong for animation.

**Workflow:**
1. Model in Blender with chibi proportions (~1500-3000 tris)
2. Apply smooth shading + limited subdivision
3. UV unwrap, apply flat color materials
4. Export as FBX
5. Upload to [Mixamo](https://www.mixamo.com/) for auto-rigging (free under 10k tris)
6. Download with animations (idle, walk, run, interact)
7. Import to R3F with `@react-three/drei` useAnimations

**Style targets:**
- 3 head heights (chibi proportions)
- Big expressive eyes
- Simple clothing shapes (no folds/wrinkles)
- Flat colors per material (no textures needed)

**Reference assets:**
- [Sketchfab Low Poly Chibi Base](https://sketchfab.com/3d-models/low-poly-chibi-base-11769b72503d4a1cb92158c20af87c22) (free)
- [der Mondhase Chibi Base](https://dermondhase.itch.io/low-poly-chibi-base) (rigged, free)

### Buildings: Asset Packs or Simple Blender

**Don't use Tripo for buildings.** Results are inconsistent.

**Recommended approach:**
1. **Quaternius packs** — Already have some, good cyberpunk aesthetic
2. **Kenney modular kits** — Clean, consistent, combinable
3. **Simple Blender primitives** — Cubes with bevels + emissive windows
4. **Kay Lousberg packs** — Stylized buildings that match chibi characters

**For cyberpunk buildings specifically:**
- Use flat-sided geometry with neon strip lights (emissive)
- Add roof antennas/vents as separate meshes
- Windows as dark planes with glow material
- No detailed textures — color + emission only

### Props: Tripo OK for Static Items

Tripo works fine for:
- Terminals, computers, furniture
- Crates, barrels, containers
- Decorative items (signs, posters, plants)

**Prompt tips for better Tripo results:**
- Add "low-poly" and "stylized" to prompts
- Specify "solid colors, no textures"
- Request "game-ready, under 5000 triangles"
- Avoid complex organic shapes

### Environment Dressing: Asset Packs

For MVP, grab CC0 packs:
- [Kenney](https://kenney.nl/assets) — Modular, clean
- [Quaternius](https://quaternius.com/) — Cyberpunk, nature
- [Kay Lousberg](https://kaylousberg.itch.io/) — Stylized, cohesive

---

## MVP Asset Requirements

### Must Have (Ship Blockers)

| Asset | Current | Action |
|-------|---------|--------|
| Player avatar | Tripo static | **Replace: Blender + Mixamo rig** |
| 2-3 key NPCs (Rook, Lira) | Tripo static | **Replace: Blender + Mixamo rig** |
| Clinic interior props | 3 pending | Generate or asset pack |
| Vendor interior props | 2 pending | Generate or asset pack |
| Ops interior props | 4 pending | Generate or asset pack |

### Should Have (Polish)

| Asset | Current | Action |
|-------|---------|--------|
| Building exteriors | Tripo (bad) | Replace with Quaternius or Blender |
| Street props | Mixed | Standardize on Kenney/Quaternius |
| Additional NPCs | Kenney blocky | Phase out, replace with smooth style |

### Can Defer (Post-MVP)

- Enemy ICE models (current Tripo OK for now)
- District-specific building variants
- Vehicle models
- Advanced environment dressing

---

## Character Design Specs

### Player Avatar (Priority 1)

```
Style: Cyberpunk street samurai / decker
Proportions: Chibi (3 head heights)
Poly count: 2000-3000 tris
Materials: 4-5 flat colors (skin, hair, jacket, pants, boots)
Rig: Mixamo humanoid
Animations needed: idle, walk, run, interact, jack-in
```

### Rook Vance (Priority 2)

```
Style: Grizzled fixer, late-50s (~55). Salt-and-pepper hair, heavy stubble. Weathered face, tired eyes. Cybernetic forearm implant (industrial).
Proportions: Chibi (3 head heights)
Poly count: 2000-3000 tris
Materials: 4-5 flat colors
Rig: Mixamo humanoid
Animations needed: idle, talk, gesture
```

### Lira (Priority 3)

```
Style: Young decker, hooded, glowing implants
Proportions: Chibi (3 head heights)
Poly count: 2000-3000 tris
Materials: 4-5 flat colors + emissive accents
Rig: Mixamo humanoid
Animations needed: idle, talk, typing
```

---

## Blender Workflow (No MCP Required)

You don't need Blender MCP for this. Manual workflow:

### 1. Base Mesh Setup
```
1. Open Blender
2. Create cube, enter edit mode
3. Extrude/scale to create chibi body shape
4. Apply Subdivision Surface modifier (level 1)
5. Apply Smooth shading
```

### 2. Character Modeling
```
1. Start from free chibi base (links above)
2. Customize proportions
3. Add clothing as separate meshes
4. Keep topology clean (quads only)
5. Target 2000-3000 total triangles
```

### 3. Materials
```
1. Create material per body part
2. Use Principled BSDF, roughness 0.8-1.0
3. Set base color only (no textures)
4. Add emissive for cyberpunk accents
```

### 4. Export for Mixamo
```
1. Select mesh
2. File > Export > FBX
3. Check "Selected Objects"
4. Apply Modifiers: ON
5. Upload to mixamo.com
6. Place markers, generate rig
7. Choose animations, download
```

### 5. Import to Project
```
1. Place .glb in assets/exported/glb/npcs/
2. Add to manifest
3. Load in R3F with useGLTF + useAnimations
```

---

## Tripo Prompt Improvements

If you must use Tripo, improve prompts:

**Bad prompt:**
> "cyberpunk building"

**Better prompt:**
> "Low-poly stylized cyberpunk building, solid flat colors, no textures, clean geometry, game-ready asset under 3000 triangles, isometric game style, neon accent lights"

**For NPCs (still not recommended):**
> "Low-poly chibi character, cyberpunk decker with hood, stylized proportions 3 head heights, solid flat colors, smooth surfaces, game-ready under 3000 triangles"

---

## Action Plan

### Phase 1: Character Overhaul (Priority)
1. Download free chibi base mesh
2. Customize for player avatar in Blender
3. Mixamo rig + idle/walk/run animations
4. Import and test in R3F
5. Repeat for Rook and Lira

### Phase 2: Interior Props
1. Search Kenney/Quaternius for existing matches
2. Generate remaining via Tripo with improved prompts
3. Validate in-game placement

### Phase 3: Building Cleanup
1. Replace Tripo buildings with Quaternius alternatives
2. Or create simple Blender buildings (cubes + bevels + emissives)

### Phase 4: Style Unification
1. Remove Kenney blocky NPCs from active use
2. Ensure all visible assets match new smooth style
3. Update manifest with deprecated flags

---

## Tools & Resources

**Free character bases:**
- [Sketchfab Chibi Base](https://sketchfab.com/3d-models/low-poly-chibi-base-11769b72503d4a1cb92158c20af87c22)
- [der Mondhase Chibi](https://dermondhase.itch.io/low-poly-chibi-base)
- [CGTrader Low-poly Chibi](https://www.cgtrader.com/low-poly-3d-models/chibi)

**Asset packs (CC0):**
- [Kenney Assets](https://kenney.nl/assets)
- [Quaternius](https://quaternius.com/)
- [Kay Lousberg](https://kaylousberg.itch.io/)

**Rigging:**
- [Mixamo](https://www.mixamo.com/) — Free auto-rig under 10k tris
- [Tripo AI Auto-Rig](https://www.tripo3d.ai/) — Alternative to Mixamo

**Courses (if needed):**
- [GameDev.tv Low Poly Characters](https://gamedev.tv/courses/blender-low-poly-characters)
- [Gumroad Animated Low Poly](https://crashsune.gumroad.com/l/LowPolyCourse)

---

## Summary

| Asset Type | Best Tool | Avoid |
|------------|-----------|-------|
| Characters | Blender + Mixamo | Tripo (bad topology) |
| Buildings | Asset packs / Blender | Tripo (inconsistent) |
| Props | Tripo (with good prompts) | — |
| Environments | Blender scenes | — |

**The key shift:** Move from "AI generates everything" to "curated assets + hand-touched characters." The smooth animated look requires intentional modeling, not prompt engineering.
