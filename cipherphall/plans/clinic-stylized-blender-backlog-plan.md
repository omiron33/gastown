---
title: Clinic Stylized Blender Iteration Backlog
formula: clinic-stylized-blender-backlog
type: plan
version: 1
priority: 40
convoy:
  name: "Clinic Blender Backlog"
  threat_level: standard
phases:
  - id: phase-1
  - id: phase-2
    needs: [phase-1]
  - id: phase-3
    needs: [phase-2]
---

# Clinic Stylized Blender Iteration Backlog

> Status: Backlog

## Overview

Backlog plan capturing the current state of the stylized clinic Blender scene, the iterative changes attempted (doors, roof neon, plus sign, lighting), and the friction points encountered during in-scene adjustments. This plan exists to stabilize the workflow and clarify the next steps for consistent, reproducible edits.

## Current State (2026-01-17)

- Stylized clinic rebuilt as a single mesh (`Clinic_Stylized`) with steps, front light bar, neon accents, and rough cyberpunk material palette.
- Neon plus sign now exists as a **separate rectangular beam asset** (`Neon_Plus_Beams`) placed beside the clinic for later placement.
- Night lighting set to Cycles with atmospheric haze; ambient world strength reduced and then partially restored.
- Two cyberpunk lights were added and softened to LED-white with simple poles; user can reposition.
- Multiple backups saved under `blender_backups/` for restoration.

## Pain Points / Friction Notes

- **Selection ambiguity:** Door/panel elements are part of one mesh; selection in Edit Mode repeatedly missed intended faces.
- **Coordinate confusion:** Mixing local vs world coordinates caused offsets (e.g., plus sign placement and view framing).
- **Viewport framing drift:** Repeated camera/view snaps centered on incorrect vertical range due to misplaced plus sign.
- **Iteration churn:** Frequent small transforms (door offsets, flush alignment) caused loss of confidence in scene state.
- **Lighting expectations mismatch:** Cycles preview noise and exposure tuning made scene appear flat/washed.

## Goals / Outcomes

- [ ] Stabilize a **clean, readable clinic front** with steps + light bar and no unintended door panels.
- [ ] Rebuild a **neon plus sign** as a separate asset with a clear placement workflow and correct scale.
- [ ] Establish a **repeatable lighting preset** for “early night cyberpunk” using emissives + limited ambient.
- [ ] Document a **selection/playbook** for door/panel edits so future edits are reliable.

---

## Execution Phases

### Phase 1 — Stabilize Base Mesh {#phase-1} 🟥

- [ ] Confirm no stray face outlines or “phantom” panels remain above steps.
- [ ] Verify front façade is clean (steps + light bar only).
- [ ] Lock in mesh transforms and ensure normals/shading are consistent.

**Deliverables:**
- `Clinic_Stylized` front façade stable ✓ (target)

### Phase 2 — Neon Plus Asset Rebuild {#phase-2} 🟥

- [ ] Create **rectangular beam plus** with emissive material (no hidden constraints).
- [ ] Define a placement rule (e.g., roof quadrant center offset).
- [ ] Add a matching light that follows the plus (optional).

**Deliverables:**
- `Neon_Plus_Beams` asset ✓ (current but needs validation)

### Phase 3 — Lighting & Atmosphere Stabilization {#phase-3} 🟥

- [ ] Configure Cycles preset for “early night cyberpunk”.
- [ ] Keep ambient world strength minimal; rely on emissives for glow.
- [ ] Add optional volumetric haze, but provide a toggle for clarity.

**Deliverables:**
- Saved lighting preset and exposure notes

---

## Backups / Recovery Points

- `blender_backups/clinic_backup_20260117_120445.blend`
- `blender_backups/clinic_backup_20260117_124019_v1.blend`
- `blender_backups/clinic_backup_20260117_144916_v2.blend`
- `blender_backups/clinic_backup_20260117_162403_v3.blend` (latest)

## Open Questions

- Should the clinic front have **any door geometry**, or remain a flat panel?
- Should the neon plus be **roof-mounted** or a **separate sign prop** in-scene?
- Preferred render target: **Cycles cinematic** or **Eevee realtime**?

## Notes

- Use **Edit Mode selection workflow**: Face Select → click target → `L` to grab island → transform.
- Avoid mixing local/world coordinates when positioning the plus; use world bounds consistently.
- When the scene feels “lost”, restore from latest backup and proceed with minimal edits.
