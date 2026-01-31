# Rig Port Management Plan

---
title: "Rig Port Management"
formula: "rig-port-management"
type: gastown-plan
version: 1
priority: 75
convoy:
  name: "Rig Port Management"
  threat_level: "standard"
phases:
  - id: phase-1
  - id: phase-2
    needs: [phase-1]
  - id: phase-3
    needs: [phase-2]
  - id: phase-4
    needs: [phase-3]
---

> Status: Planned
> Priority: P1
> Created: 2026-01-24
> Related: rig-onboarding-pipeline-plan.md

## Overview

Implement a centralized port registry system that:
1. Assigns consistent dev server ports per rig (prevents port conflicts across projects)
2. Maintains separate agent ports (prevents agents from killing dev sessions)
3. Persists assignments in cipherphall's database
4. Integrates with rig onboarding to auto-assign ports on creation
5. Provides concierge commands for port management

**Problem:** When running multiple rigs simultaneously, port conflicts occur. Agents spawning on dev ports can terminate active dev sessions. There's no central registry of which rig uses which port.

**Solution:** Database-backed port registry with dev/agent port separation, integrated into rig onboarding and concierge workflows.

## Phase 1: Database Schema & Migration {#phase-1}

Design and implement the port registry table.

### 1.1 Schema Design

- [ ] Create `rig_ports` table in cipherphall database:

```sql
CREATE TABLE rig_ports (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    rig_name TEXT NOT NULL UNIQUE,
    rig_path TEXT NOT NULL,
    dev_port INTEGER NOT NULL UNIQUE,
    agent_port INTEGER NOT NULL UNIQUE,
    assigned_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    assigned_by TEXT NOT NULL DEFAULT 'system',
    notes TEXT,
    CONSTRAINT dev_port_range CHECK (dev_port BETWEEN 3000 AND 9999),
    CONSTRAINT agent_port_range CHECK (agent_port BETWEEN 10000 AND 19999),
    CONSTRAINT ports_different CHECK (dev_port != agent_port)
);

CREATE INDEX idx_rig_ports_dev_port ON rig_ports(dev_port);
CREATE INDEX idx_rig_ports_agent_port ON rig_ports(agent_port);
CREATE INDEX idx_rig_ports_rig_name ON rig_ports(rig_name);
```

### 1.2 Port Range Convention

| Port Range | Purpose | Example |
|------------|---------|---------|
| 3000-3999 | Web dev servers (Vite, Next, etc.) | cipherphall: 3010 |
| 4000-4999 | API servers | cipherphall-api: 4010 |
| 5000-5999 | Reserved (common conflicts) | Avoid |
| 6000-9999 | Additional dev ports | vsb: 6010 |
| 10000-19999 | Agent spawn ports | cipherphall-agent: 10010 |

### 1.3 Migration Script

- [ ] Create `src-tauri/migrations/003_rig_ports.sql`
- [ ] Add migration to Tauri startup bootstrap
- [ ] Test migration on fresh and existing databases

**Deliverables:**
- Migration SQL file
- Updated bootstrap flow

## Phase 2: Port Registry Library {#phase-2}

Build the core library for port management operations.

### 2.1 TypeScript Library

- [ ] Create `src/lib/ports/` module structure:
  - `src/lib/ports/index.ts` - Public API
  - `src/lib/ports/registry.ts` - CRUD operations
  - `src/lib/ports/allocator.ts` - Port allocation logic
  - `src/lib/ports/types.ts` - Type definitions
  - `src/lib/ports/validator.ts` - Conflict detection

### 2.2 Core Functions

```typescript
// Registry operations
getPortAssignment(rigName: string): Promise<PortAssignment | null>
getAllPortAssignments(): Promise<PortAssignment[]>
setPortAssignment(assignment: PortAssignmentInput): Promise<PortAssignment>
updatePortAssignment(rigName: string, updates: Partial<PortAssignmentInput>): Promise<PortAssignment>
deletePortAssignment(rigName: string): Promise<void>

// Allocation
allocateNextDevPort(startFrom?: number): Promise<number>
allocateNextAgentPort(startFrom?: number): Promise<number>
allocatePortPair(rigName: string): Promise<{ devPort: number; agentPort: number }>

// Validation
isPortAvailable(port: number, type: 'dev' | 'agent'): Promise<boolean>
detectPortConflicts(): Promise<PortConflict[]>
validatePortAssignment(assignment: PortAssignmentInput): Promise<ValidationResult>
```

### 2.3 Types

```typescript
interface PortAssignment {
  id: string;
  rigName: string;
  rigPath: string;
  devPort: number;
  agentPort: number;
  assignedAt: Date;
  assignedBy: string;
  notes?: string;
}

interface PortAssignmentInput {
  rigName: string;
  rigPath: string;
  devPort?: number;  // Auto-allocate if not provided
  agentPort?: number;  // Auto-allocate if not provided
  assignedBy?: string;
  notes?: string;
}

interface PortConflict {
  port: number;
  type: 'dev' | 'agent';
  claimants: string[];  // rig names claiming same port
}
```

### 2.4 Tauri Commands

- [ ] Add Tauri IPC commands for port operations:
  - `get_port_assignment`
  - `list_port_assignments`
  - `set_port_assignment`
  - `allocate_ports_for_rig`
  - `check_port_conflicts`

**Deliverables:**
- `src/lib/ports/` module
- Tauri commands in `src-tauri/src/commands/ports.rs`

## Phase 3: Integration Points {#phase-3}

Wire port management into existing systems.

### 3.1 Rig Onboarding Integration

Update rig onboarding pipeline to auto-assign ports.

- [ ] Modify `src/lib/rig/scaffold.ts`:
  - Call `allocatePortPair()` during scaffolding
  - Write PORT and AGENT_PORT to rig's `.env.example`
  - Store assignment in database
- [ ] Update TUI wizard (Phase 3 of onboarding plan):
  - Show assigned ports in confirmation step
  - Allow manual override if user specifies
- [ ] Update `gt rig create` to allocate ports

### 3.2 .env Template Updates

- [ ] Create standard `.env.example` template for new rigs:

```bash
# Rig Port Configuration
# Managed by cipherphall port registry
PORT=3010           # Dev server port (pnpm dev)
AGENT_PORT=10010    # Agent spawn port (gt agent run)

# Do not change these without updating the port registry:
#   gt port set <rig> --dev=PORT --agent=AGENT_PORT
```

- [ ] Document port management in generated CLAUDE.md

### 3.3 Agent Spawn Logic

- [ ] Modify agent spawn to check port registry:
  - Before spawning, query `agent_port` for target rig
  - If no assignment exists, allocate one
  - Pass `AGENT_PORT` env var to spawned process
- [ ] Add conflict detection before spawn:
  - Check if agent_port is in use (lsof/netstat)
  - If occupied, warn and offer alternatives

### 3.4 Dev Server Scripts

- [ ] Update `package.json` scripts to use PORT env:
  ```json
  {
    "dev": "vite --port $PORT",
    "dev:tauri": "tauri dev -- --port $PORT"
  }
  ```
- [ ] Document in cipherphall README

**Deliverables:**
- Updated rig onboarding library
- Updated TUI wizard
- Agent spawn port awareness
- Standard .env template

## Phase 4: Concierge Commands & UI {#phase-4}

Add user-facing commands and TUI features.

### 4.1 Concierge Commands

- [ ] `/ports` - List all port assignments
- [ ] `/ports <rig>` - Show specific rig's ports
- [ ] `/port set <rig> --dev=<port>` - Change dev port
- [ ] `/port set <rig> --agent=<port>` - Change agent port
- [ ] `/port conflicts` - Detect and report conflicts
- [ ] `/port release <rig>` - Remove port assignment (for deleted rigs)

### 4.2 TUI Port View

- [ ] Add ports column to rig list view (optional, toggle with `p`)
- [ ] Show port conflicts with warning indicator
- [ ] Quick port change via keyboard shortcut from rig detail

### 4.3 gt CLI Commands

- [ ] `gt port list` - List all port assignments
- [ ] `gt port show <rig>` - Show rig's ports
- [ ] `gt port set <rig> --dev=<port> --agent=<port>` - Update ports
- [ ] `gt port check` - Check for conflicts and orphaned assignments

### 4.4 Documentation

- [ ] Create `docs/port-management.md` user guide
- [ ] Update CLAUDE.md with port management section
- [ ] Add examples to `gt port --help`

**Deliverables:**
- Concierge port commands
- TUI port display
- gt CLI port commands
- Documentation

## Technical Notes

### Default Port Allocation Strategy

1. Dev ports start at 3010, increment by 10 (3010, 3020, 3030...)
2. Agent ports start at 10010, increment by 10 (10010, 10020, 10030...)
3. Increment by 10 allows related services (e.g., API on 3011)
4. Skip ports already in use (query database)

### Port Conflict Detection

```typescript
async function detectPortConflicts(): Promise<PortConflict[]> {
  // 1. Query all assignments
  // 2. Check for duplicate dev_port values
  // 3. Check for duplicate agent_port values
  // 4. Check for dev_port == agent_port across rigs
  // 5. Optional: Check if ports are actually in use (lsof)
}
```

### Runtime Port Check

Before starting dev server or spawning agent:
```bash
# Check if port is in use
lsof -i :$PORT -t 2>/dev/null && echo "Port $PORT in use"
```

### Migration from Existing Rigs

For rigs created before this system:
1. `gt port import` - Scan rigs.json, read .env files, populate registry
2. Detect conflicts during import
3. Prompt for resolution if conflicts found

## Dependencies

- Cipherphall database (PostgreSQL on port 5433)
- Rig onboarding pipeline (Phase 2+)
- Tauri IPC for frontend-backend communication
- gt CLI for CLI commands

## Error Cases

| Error | Cause | Resolution |
|-------|-------|------------|
| Port in use | Another process using the port | Offer next available port |
| Port conflict | Two rigs claim same port | Prompt user to resolve |
| Invalid range | Port outside allowed range | Reject with valid range hint |
| Rig not found | Assignment for unknown rig | Suggest `gt port release` |
| DB unavailable | Can't reach cipherphall DB | Fall back to .env file only |

## Parallel Work Options

- Phase 1 (schema) and Phase 2 (library) can be done in parallel
- Phase 3 depends on Phase 2 completion
- Phase 4 can start once Phase 2 is stable
- Documentation can be drafted during any phase

## Success Criteria

1. New rigs automatically get unique dev and agent ports
2. `pnpm dev` consistently uses assigned port
3. Agent spawns never kill dev sessions
4. Concierge can list and modify port assignments
5. Port conflicts are detected and reported
6. Migration path exists for existing rigs
