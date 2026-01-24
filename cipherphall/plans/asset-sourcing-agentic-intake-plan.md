---
title: Asset Sourcing & Agentic Intake Plan
formula: asset-sourcing-agentic-intake
type: plan
version: 1
convoy:
  name: "Asset Sourcing Pipeline"
  threat_level: standard
phases:
  - id: phase-1
  - id: phase-2
    needs: [phase-1]
  - id: phase-3
    needs: [phase-2]
  - id: phase-4
    needs: [phase-3]
---

# Asset Sourcing & Agentic Intake Plan (High Quality Without Manual Modeling)

> Goal: get **good-looking buildings, props, and characters** quickly by combining **curated free libraries** with an **automated intake pipeline** (normalize → optimize → register → ship).

## Outcomes
- A repeatable workflow to add new assets **without opening Blender** most of the time.
- Assets land in the repo already:
  - scaled correctly,
  - optimized (draco/meshopt where appropriate),
  - with collision + optional LOD,
  - registered in `assets/manifests/assets.json`,
  - and with correct licensing/attribution.
- Characters have:
  - a consistent skeleton strategy,
  - a small set of reusable animations (idle/walk/run/interact).

## Reality Check: “High Quality” + “Free”
You can get **high quality** in two practical ways:
1) **Stylized high quality** (consistent look, clean silhouettes, good materials) using CC0 packs.  
2) **Selective realism** for props/textures via CC0 photogrammetry, but be careful mixing styles.

AAA-quality *characters* for free are rare. The practical approach is:
- start with CC0 character packs + good lighting/post,
- optionally generate a few higher-detail characters using a generator (MakeHuman).

## Approved Free Sources (curated)
### Environment / buildings / props (CC0 preferred)
- **Kenney** assets are CC0 (public domain). citeturn0search0
- **Quaternius** provides many 3D packs under CC0. citeturn0search1turn0search13
- **Poly Haven** assets are CC0 (models, textures, HDRIs). citeturn0search2turn0search10turn0search21

### Characters (generated / CC0)
- **MakeHuman**: exported models are stated to be CC0; core assets are CC0. citeturn1search1turn1search16

### Animations (free-to-use but not CC0)
- **Mixamo**: Adobe’s FAQ states characters/animations can be used royalty-free in projects (with restrictions; don’t redistribute raw assets). citeturn0search15

### Explicitly NOT a dependency
- **Ready Player Me** is winding down services and states availability ends **January 31, 2026**. Do not build core pipeline on it. citeturn2search0turn2search4turn2search1

## Pipeline Design

### 1) Asset “Request” Specs (what the game needs)
Add `assets/requests/*.yml` files that describe needs, not implementations:
- `category`: building / prop / character / animation / vfx
- `style`: “neon-noir”, “industrial”, “clinic-clean”
- `scale`: meters
- `targetBudget`: tris/texture sizes
- `licenseRequired`: CC0 | CC-BY | Mixamo-ok
- `tags`: “hub”, “interior”, “street”

### 2) Scout Step (agentic but constrained)
A scripted/agent-assisted tool:
- Searches only the **approved sources list**.
- Produces a candidate list with:
  - source URL,
  - license,
  - preview image,
  - file formats offered,
  - notes about style fit.

Outputs a deterministic file:
- `assets/intake/candidates/<requestId>.json`

### 3) Intake Step (automated, repeatable)
Given a chosen candidate, the intake tool does:
- Download/extract into `assets/vendor/<source>/<pack>/raw/*`
- Convert/normalize into `assets/models/<category>/<id>.glb`
  - uniform scale (1 unit = 1 meter)
  - axis correction
  - pivot placement rules
- Optimize:
  - mesh simplification (optional LOD generation)
  - texture resize + compression (basisu/ktx2 if you’re ready)
  - glTF optimization (`gltf-transform`, meshopt, etc.)
- Generate collision:
  - simple primitives preferred
  - fallback: convex hull
- Emit thumbnails:
  - render a small preview image for selection UI

### 4) Register Step (manifest + metadata)
Update:
- `assets/manifests/assets.json` (or split manifests by category)
- Include:
  - `id`
  - `path`
  - `source`
  - `license`
  - `attribution`
  - `bounds`
  - `collider`
  - `lods`
  - `tags`

### 5) Validate Step (CI-friendly)
`assets:validate` checks:
- missing license field
- exceeds triangle budget
- textures exceed max size
- missing collider
- naming conventions

### 6) Runtime Use
The world generator references **asset ids**, never paths.
If an id is missing, fall back to a placeholder mesh (already in your current plan). fileciteturn0file2

## Character Strategy (practical)
### Baseline (fastest)
- Use **Quaternius** characters for NPCs + player to start (stylized, consistent, quick). citeturn0search1turn0search13
- Apply a “material harmonizer” in-engine:
  - limit palette,
  - unify roughness/metalness,
  - add rim light + mild bloom.

### Upgrade path (higher fidelity without sculpting)
- Generate 5–10 “hero” characters in **MakeHuman**:
  - export as FBX/DAE/OBJ,
  - convert to GLB,
  - keep a consistent scale and naming.
- Animate via Mixamo:
  - one skeleton strategy for all humanoids if possible.

## Execution Phases

### Phase 1 — Discovery {#phase-1} ✅
- [x] Define required asset request specs for hub, interiors, and NPCs.
- [x] Lock the allowlist of sources + license handling.
- [x] Pick baseline skeleton + animation set for humanoids.

### Phase 2 — Design/Architecture {#phase-2} ✅
- [x] Draft intake script flow (download → normalize → optimize → register).
- [x] Define manifest metadata for license, collider, LOD, and tags.
- [x] Define validation rules for triangle/texture budgets.

### Phase 3 — Implementation {#phase-3} ✅
- [x] Intake 1 Kenney pack end-to-end.
- [x] Intake 1 Quaternius pack end-to-end.
- [x] Import 3 building shells + 3 interior kits.
- [x] Import 1 NPC pack.
- [x] Integrate 1 animation set (idle/walk/run/interact).

### Phase 4 — Validation {#phase-4} ✅
- [x] Verify manifest entries resolve to files.
- [x] Verify asset scale/pivot consistency in-engine.
- [x] Verify license attribution is captured per asset.

## Where This Fits Your Existing Repo
The existing plan already expects:
- an asset manifest + loader and placeholder fallbacks. fileciteturn0file2
This plan changes the default from “author in Blender” to “import + normalize”.

## Deliverables Checklist (MVP)
- [x] Intake tool can import 1 Kenney pack + 1 Quaternius pack end-to-end.
- [x] Manifests updated; assets appear in-engine with correct scale.
- [x] 3 building shells + 3 interior kits imported.
- [x] 1 NPC pack imported.
- [x] 1 animation set (idle/walk/run/interact) integrated.

## Risks & Mitigations
- **License drift / confusion** → allowlist sources + store license text in `assets/vendor/<source>/LICENSE`.
- **Visual inconsistency** → enforce palette + lighting, avoid mixing wildly different styles.
- **Repo bloat** → keep “raw vendor zips” optional; store normalized optimized GLBs for shipping.

## Task Backlog
- [ ] Add automated thumbnail rendering for selection UI.
- [ ] Add texture compression (KTX2/Basis) optional step.
- [ ] Add asset LOD generation with mesh simplification.

## Parallel / Unblock Options
- Use placeholders while intake tooling is built.
- Start with stylized packs to avoid style mismatch.
