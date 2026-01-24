# Product Requirements Document (PRD)

## Feature: Image-to-3D Asset Generation Pipeline (Admin-Driven)

### Status
Proposed – designed for immediate implementation

### Owner
Cipherphall Core Systems

### Audience
- Core developers
- Agent implementers
- Future contributors working on world/asset systems

---

## 1. Problem Statement

Cipherphall currently lacks a scalable way to generate **high-quality 3D characters and assets** without manual modeling. While image generation is trivial, there is no integrated workflow to:

- Generate consistent concept art
- Convert that art into usable 3D assets
- Normalize those assets into engine-ready GLB files
- Track provenance, prompts, and metadata
- Reuse the pipeline agentically

As a result, asset creation is either blocked or deferred, and agents fall back to UI abstractions instead of world-first design.

---

## 2. Goal

Build a **first-class, admin-driven pipeline** that allows:

1. Prompt → image generation (OpenAI)
2. Image → 3D mesh generation (automated)
3. Mesh → normalized GLB (game-ready)
4. Asset → registered in Cipherphall world
5. Zero manual Blender work for MVP
6. Deterministic, repeatable, agent-friendly steps

This pipeline must support:
- Characters (avatars, NPCs)
- Props
- Later: buildings/interiors

---

## 3. Non-Goals (Explicit)

- No hand-sculpting
- No custom art direction tooling
- No runtime generation (admin-only)
- No asset marketplace integrations (yet)
- No photorealism requirements

Stylized / Kenney-adjacent quality is acceptable and preferred.

---

## 4. High-Level Architecture

```
Admin UI
  ↓
OpenAI Image Generation
  ↓
Image Store + Metadata
  ↓
Image → 3D Generator (Agent / Service)
  ↓
Mesh Normalization Agent
  ↓
GLB Output + Asset Manifest
  ↓
Available in World / Character Select
```

---

## 5. Definition of Done

- Admin can generate image from prompt
- Convert image to GLB without Blender
- Preview and approve asset
- Spawn character in-world
- No UI shortcuts
- No manual modeling
