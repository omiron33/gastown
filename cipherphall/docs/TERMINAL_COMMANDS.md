# Terminal Commands Reference

Cipherphall uses in-world terminals for all game interactions. This document lists all available commands by terminal type.

## Universal Commands

These work at any terminal:
- `help` - Show available commands for the current terminal
- `exit` or `ESC` - Close terminal and return to world view

## The Deck (Cyberdeck Console)

The Deck is your personal cyberdeck interface, available as a popup overlay. Access it from various terminals or POIs.

### Basic Commands

| Command | Aliases | Description |
|---------|---------|-------------|
| `/jack in` | - | Jack into the Matrix (connect to systems) |
| `/jack out` | - | Jack out of the Matrix (disconnect) |
| `/status` | `/sitrep` | Show deck status (jack status, fixer, target, trace, nuyen) |
| `/clear` | `/wipe` | Clear the matrix stream (Ctrl+L shortcut) |
| `/help` | `/wtf` | Show deck command help |
| `/refresh` | - | Refresh Matrix data (update job board, etc.) |

### Job Management

| Command | Aliases | Description | Example |
|---------|---------|-------------|---------|
| `/run <prompt>` | `/job`, `/slot` | Slot a new agent job | `/run fix the login bug` |
| `/team <n> <prompt>` | `/crew`, `/squad` | Assemble a runner team (1-10) | `/team 3 refactor auth module` |
| `/abort` | `/kill`, `/ghost` | Abort the active run | `/abort` |
| `/abort <id>` | - | Abort a specific job by ID | `/abort ae4f8c` |
| `/board` | `/jobs`, `/queue` | Show job board (active jobs) | `/board` |

### Fixer & Target Management

| Command | Aliases | Description | Example |
|---------|---------|-------------|---------|
| `/fixer <name>` | `/contact` | Switch fixer contact (claude/codex) | `/fixer claude` |
| `/target <path>` | `/corp`, `/mark` | Set target system/repo | `/target /home/user/myrepo` |

### Keyboard Shortcuts

- **Ctrl+L** - Clear stream (`/clear`)
- **Ctrl+C** - Abort run (when in combat)
- **↑/↓ Arrow Keys** - Navigate command history
- **Tab** - Auto-complete commands
- **ESC** - Reset tab completion state

## Mission Board

Quest and contract management terminal.

| Command | Description | Example |
|---------|-------------|---------|
| `missions` | List available missions | `missions` |
| `mission accept <id>` | Accept a mission | `mission accept onboarding` |
| `mission advance` | Advance current mission to next objective | `mission advance` |
| `mission claim` | Claim rewards for completed mission | `mission claim` |
| `risk set <level>` | Set mission risk (low/medium/high) | `risk set medium` |

## Clinic

Streetdeck purchase and class specialization.

| Command | Description | Example |
|---------|-------------|---------|
| `streetdeck buy` | Purchase a Streetdeck (required for agent runs) | `streetdeck buy` |
| `streetdeck status` | Show Streetdeck status and tier | `streetdeck status` |
| `class set <class>` | Choose your class (decker/fixer/architect) | `class set decker` |

## Loadout Dock

Equipment, deck, and skill management.

| Command | Description | Example |
|---------|-------------|---------|
| `decks` | List all available deck loadouts | `decks` |
| `deck select <id>` | Select a deck loadout | `deck select delta-drift` |
| `inventory` | Show your inventory items | `inventory` |
| `skills` | Show available skills | `skills` |
| `equip item <id>` | Equip an item from inventory | `equip item item-042` |
| `equip skill <id>` | Equip a skill | `equip skill skill-015` |
| `unequip item <id>` | Unequip an item | `unequip item item-042` |
| `unequip skill <id>` | Unequip a skill | `unequip skill skill-015` |

## Vendor Stall

Shop for modules, programs, and gear.

| Command | Description | Example |
|---------|-------------|---------|
| `shop` | Browse available items | `shop` |
| `buy <id>` | Purchase an item (spawns as loot crate) | `buy item-023` |
| `sell <id>` | Sell an item from inventory | `sell item-008` |
| `balance` | Check your credit balance | `balance` |

## Agent Ops

Agent run management and monitoring.

| Command | Description | Example |
|---------|-------------|---------|
| `runs` | List all agent runs (active and completed) | `runs` |
| `run start` | Start agent run on current repo | `run start` |
| `run start --repo <path>` | Start agent run on specified repo | `run start --repo /path/to/repo` |
| `run cancel <id>` | Cancel a running agent job | `run cancel run-42` |
| `run tail` | Follow the output of the active run | `run tail` |

## City Scan

Repo scanning and world layout management.

| Command | Description | Example |
|---------|-------------|---------|
| `root set <path>` | Set the root directory for repo scanning | `root set /home/user/projects` |
| `scan` | Scan the root for git repositories | `scan` |
| `layout rebuild` | Rebuild the city layout from scan data | `layout rebuild` |
| `snapshot save` | Save current world state snapshot | `snapshot save` |

## AR Settings (Tier 5+ Streetdeck)

Heads-Up Display configuration (unlocked at Streetdeck tier 5).

| Command | Description | Example |
|---------|-------------|---------|
| `hud on` | Enable AR overlay | `hud on` |
| `hud off` | Disable AR overlay | `hud off` |
| `hud status` | Show current HUD status | `hud status` |
| `hud widgets` | List available HUD widgets | `hud widgets` |
| `hud widget enable <id>` | Enable a specific widget | `hud widget enable quest-tracker` |
| `hud widget disable <id>` | Disable a specific widget | `hud widget disable danger-meter` |
| `hud preset list` | List HUD presets | `hud preset list` |
| `hud preset apply <id>` | Apply a HUD preset | `hud preset apply combat` |

## Command Patterns

### ID Shortcuts
Many commands accept partial IDs. For example:
- `/abort ae4f` instead of `/abort ae4f8c72-1234-5678-9abc-def012345678`
- The game will match the first job/item/skill that starts with your input

### Tab Completion
Press **Tab** to auto-complete commands:
- Type `/ru` and press Tab → completes to `/run`
- Multiple matches? Press Tab multiple times to cycle through options
- The deck shows available completions in the matrix stream

### Command Aliases
Many commands have aliases for faster typing:
- `/run` = `/job` = `/slot`
- `/status` = `/sitrep`
- `/abort` = `/kill` = `/ghost`
- Use whichever feels natural to you

### Arguments
Commands with `<required>` and `[optional]` arguments:
- `<required>` - You must provide this
- `[optional]` - You can omit this
- `<id>` - Item/job/skill identifier
- `<path>` - File system path
- `<n>` - Number

---

**Pro Tip:** Type `help` at any terminal to see context-specific commands. The help text adapts to which terminal you're using.
