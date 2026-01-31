# Gas Town (gt)

> Last Updated: 2026-01-24


A multi-agent workspace management system for orchestrating AI-powered development workflows.

## Overview

Gas Town provides a framework for coordinating multiple Claude agents working on software projects. It includes:

- **Mayor**: Human oversight and coordination role
- **Polecats**: Demand-spawned worker agents for development tasks
- **Witness**: Cleanup and monitoring agent
- **Refinery**: Merge queue processor for coordinating code integration
- **Deacon**: Background patrol and automation

## Features

- Issue tracking with dependency support (beads)
- Git worktree-based parallel development
- Merge queue with automatic conflict resolution
- Mail system for inter-agent communication
- Convoy tracking for multi-phase work coordination

## Installation

```bash
# Clone the repository
git clone https://github.com/omiron/gt.git
cd gt

# The gt binary should be in your PATH
export PATH="$PWD:$PATH"
```

## Quick Start

```bash
# Check system status
gt status

# View mail inbox
gt mail inbox

# List active polecats
gt polecat list --all

# Check merge queue
gt mr list <rig>
```

## Architecture

```
gt/
├── mayor/          # Human oversight workspace
├── deacon/         # Background automation
├── cipherphall/    # Example rig (project)
│   ├── polecats/   # Worker agent worktrees
│   ├── witness/    # Monitoring agent
│   └── refinery/   # Merge processor
└── .beads/         # Issue tracking data
```

## License

MIT License - see [LICENSE](LICENSE) for details.
