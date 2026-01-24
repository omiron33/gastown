---
title: Questline Scene Expansion Plan
formula: world-scene-expansion
type: plan
version: 1
priority: 15
convoy:
  name: "Scene Expansion"
  threat_level: standard
gates:
  - after: phase-1
    type: build
    command: "pnpm build"
phases:
  - id: phase-1
---

# Questline Scene Expansion Plan (World + Interiors)

> **Status:** Complete ✅
> **Archived:** 2026-01-20 - All phases validated, ready for backlog items as separate work

## Summary

Scene inventory mapped to questlines, Blender scenes authored and exported, portals wired in runtime.

**Completed:**
- Scene inventory derived from questline location tags
- Scene templates (exterior, interior, ether) with standard dimensions
- GLBs exported for each scene
- SceneIds, bounds, GLB mapping, and portals wired

---

## Validation {#phase-1}

- [x] Validate scene load/exit loops for each new scene
- [x] Validate performance assumptions (fallbacks, bounds, portal density)

### Validation Report (2026-01-20)

**Scene Load/Exit Loops:**
- 19 SceneIds defined, 18 GLB mappings, 18 exit portals
- All spawn positions within scene bounds
- All exit portal positions within scene bounds

**Performance:**
- InteriorShell fallback for all 18 non-hub scenes
- 17 hub portals on perimeter (~6 unit spacing)
- Bounds defined for all 19 scenes

---

## Task Backlog

- Add quest objective trigger volumes per scene
- Add scene-specific ambient audio beds
- Add NPC idle loops in new scenes
