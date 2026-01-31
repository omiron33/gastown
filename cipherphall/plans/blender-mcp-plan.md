# Blender MCP Integration Plan

---
title: "Blender MCP Integration"
formula: "blender-mcp"
type: gastown-plan
version: 1
priority: 50
status: backlog
convoy:
  name: "Blender MCP Setup"
  threat_level: "normal"
phases:
  - id: phase-1
    name: "Setup & Connection"
  - id: phase-2
    name: "Basic Operations"
    needs: [phase-1]
  - id: phase-3
    name: "Viewport Screenshots"
    needs: [phase-2]
  - id: phase-4
    name: "Gastown Integration"
    needs: [phase-3]
  - id: phase-5
    name: "Autonomous Workflows"
    needs: [phase-4]
---

> Status: Backlog
> Priority: Medium
> Created: 2026-01-24
> PRD: `plans/backlog/blender-mcp-integration/PRD.md`

## Summary

Integrate [Blender MCP](https://github.com/ahujasid/blender-mcp) into Gastown to enable autonomous 3D mesh creation, manipulation, and visual feedback via viewport screenshots.

## Why This Matters

1. **Autonomous mesh creation** - Agents can create 3D assets without human intervention
2. **Visual iteration** - Viewport screenshots allow agents to see and refine their work
3. **Asset pipeline integration** - Direct path from idea to GLB for cipherphall

## MCP Configuration

```json
{
  "mcpServers": {
    "blender": {
      "command": "uvx",
      "args": ["blender-mcp"]
    }
  }
}
```

## Phase 1: Setup & Connection

- [ ] 1.1 Install blender-mcp via `uvx blender-mcp`
- [ ] 1.2 Configure MCP in .mcp.json
- [ ] 1.3 Install Blender addon
- [ ] 1.4 Test basic connection
- [ ] 1.5 Document startup procedure

## Phase 2: Basic Operations

- [ ] 2.1 Test create primitives (cube, sphere, cylinder)
- [ ] 2.2 Test transforms (scale, rotate, translate)
- [ ] 2.3 Test materials (create, apply)
- [ ] 2.4 Test GLB export

## Phase 3: Viewport Screenshots (Critical)

- [ ] 3.1 Implement viewport capture
- [ ] 3.2 Multiple camera angles (front/side/top/perspective)
- [ ] 3.3 Return image to agent for visual reasoning
- [ ] 3.4 Store screenshots for iteration history

## Phase 4: Gastown Integration

- [ ] 4.1 Create blender-mesh skill for agents
- [ ] 4.2 Connect to cipherphall asset pipeline
- [ ] 4.3 Integrate with image-to-3D workflow (Tripo alternative)
- [ ] 4.4 Support mesh iteration/refinement

## Phase 5: Autonomous Workflows

- [ ] 5.1 Agent-driven mesh ideation
- [ ] 5.2 Screenshot-based iteration loop
- [ ] 5.3 Style matching from reference images
- [ ] 5.4 Batch mesh generation

## Example Autonomous Workflow

```
User: "Create a low-poly treasure chest"

Agent:
1. create_object(type="cube", name="chest_base", scale=[1.5, 1, 0.8])
2. create_object(type="cube", name="chest_lid", location=[0, 0, 0.5])
3. get_viewport_screenshot() → analyzes result
4. "Lid needs to be curved" → add_modifier("BEVEL")
5. get_viewport_screenshot() → "Looking good"
6. create_material(name="wood", color=[0.4, 0.2, 0.1])
7. apply_material("chest_base", "wood")
8. export_glb("assets/models/chest.glb")
```

## Dependencies

- Blender 3.0+ installed locally
- Python 3.10+
- uv package manager (`pip install uv`)
- blender-mcp (`uvx blender-mcp`)

## References

- [ahujasid/blender-mcp](https://github.com/ahujasid/blender-mcp) - Primary MCP server
- [blender-open-mcp](https://github.com/dhakalnirajan/blender-open-mcp) - Ollama alternative
- [Blender MCP Docs](https://blender-mcp.com/)
