# Blender MCP Integration - PRD

**Status:** backlog
**Priority:** medium
**Complexity:** medium

## Summary

Integrate Blender MCP into Gastown to enable autonomous 3D mesh creation, manipulation, and iteration using viewport screenshots for visual feedback.

## User Story

As a Gastown user, I want agents to be able to interact with local Blender to create, modify, and export 3D meshes autonomously, with visual feedback via viewport screenshots.

## MCP Server Options

### 1. ahujasid/blender-mcp (Recommended)
- **GitHub:** https://github.com/ahujasid/blender-mcp
- **Features:** Two-way socket communication, object manipulation, material control, scene inspection, arbitrary Python execution
- **Requirements:** Blender 3.0+, Python 3.10+, uv package manager

### 2. blender-open-mcp (Ollama Integration)
- **GitHub:** https://github.com/dhakalnirajan/blender-open-mcp
- **Features:** Local AI models via Ollama, MCP structured communication
- **Use case:** When using local LLMs instead of Claude API

## Core Features

### 1. Blender Connection Management
- Start/stop Blender MCP addon
- Connection health monitoring
- Auto-reconnect on disconnect

### 2. Mesh Operations
- Create primitives (cube, sphere, cylinder, etc.)
- Import/export GLB, FBX, OBJ
- Modify meshes (scale, rotate, translate)
- Add/apply modifiers
- Boolean operations

### 3. Material & Textures
- Create/apply materials
- Set colors, roughness, metallic
- UV unwrapping
- Texture assignment

### 4. Viewport Screenshots (Critical for Autonomous Work)
- Capture current viewport as image
- Multiple camera angles (front, side, top, perspective)
- Return screenshot to agent for visual reasoning
- Store screenshots for iteration history

### 5. Scene Inspection
- List all objects
- Get object properties
- Scene hierarchy
- Current selection

### 6. Python Execution
- Run arbitrary Blender Python scripts
- Access full Blender API
- Custom operations beyond MCP primitives

## Integration Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                     Claude/Agent                             │
│                                                             │
│  "Create a low-poly tree mesh, render viewport screenshot"  │
└─────────────────────┬───────────────────────────────────────┘
                      │
                      ▼
┌─────────────────────────────────────────────────────────────┐
│                   MCP Client (Claude Code)                   │
│                                                             │
│  Tools: create_object, modify_object, get_viewport_image    │
└─────────────────────┬───────────────────────────────────────┘
                      │ Socket (localhost:9876)
                      ▼
┌─────────────────────────────────────────────────────────────┐
│                   Blender MCP Addon                         │
│                                                             │
│  - Executes bpy commands                                    │
│  - Returns viewport renders                                 │
│  - Reports scene state                                      │
└─────────────────────────────────────────────────────────────┘
```

## MCP Configuration

Add to `.mcp.json` or Claude settings:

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

## Gastown Formula Integration

The formula should:
1. Check Blender is running with addon enabled
2. Verify MCP connection
3. Execute mesh operations
4. Capture viewport screenshots for agent reasoning
5. Export results to asset pipeline

## Autonomous Workflow Example

```
Agent receives: "Create a stylized treasure chest"

1. Agent calls: create_object(type="cube", name="chest_base")
2. Agent calls: modify_object(scale=[1.5, 1, 0.8])
3. Agent calls: create_object(type="cube", name="chest_lid")
4. Agent calls: get_viewport_screenshot()
5. Agent analyzes screenshot: "Needs curved lid"
6. Agent calls: add_modifier(name="chest_lid", type="BEVEL")
7. Agent calls: get_viewport_screenshot()
8. Agent: "Looking good, add material"
9. Agent calls: create_material(name="wood", color=[0.4, 0.2, 0.1])
10. Agent calls: export_glb(path="assets/models/chest.glb")
```

## Implementation Phases

### Phase 1: Setup & Connection
- [ ] Install blender-mcp via uvx
- [ ] Configure MCP in .mcp.json
- [ ] Test basic connection
- [ ] Document startup procedure

### Phase 2: Basic Operations
- [ ] Create primitive objects
- [ ] Modify transforms
- [ ] Apply materials
- [ ] Export GLB

### Phase 3: Viewport Screenshots
- [ ] Implement viewport capture
- [ ] Multiple camera angles
- [ ] Return image to agent
- [ ] Store in temp for review

### Phase 4: Gastown Integration
- [ ] Create formula for mesh creation tasks
- [ ] Add to cipherphall asset pipeline
- [ ] Integrate with image-to-3D workflow
- [ ] Support mesh iteration/refinement

### Phase 5: Autonomous Workflows
- [ ] Agent-driven mesh ideation
- [ ] Screenshot-based iteration
- [ ] Style matching from reference images
- [ ] Batch mesh generation

## Dependencies

- Blender 3.0+ installed locally
- Python 3.10+
- uv package manager
- blender-mcp package

## Open Questions

1. Should we run Blender headless or with GUI for debugging?
2. How to handle viewport screenshot resolution/quality?
3. Integration with existing Tripo image-to-3D pipeline?
4. Support for rigged/animated meshes?

## References

- [ahujasid/blender-mcp](https://github.com/ahujasid/blender-mcp)
- [blender-open-mcp](https://github.com/dhakalnirajan/blender-open-mcp)
- [Blender MCP Website](https://blender-mcp.com/)
- [MCP Servers Directory](https://github.com/modelcontextprotocol/servers)
