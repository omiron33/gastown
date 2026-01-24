# Cipherphall Controls

Complete reference for all player controls in Cipherphall.

## Philosophy

Cipherphall is designed for **diegetic interaction**—everything happens through the 3D world and in-world terminals. There are no traditional game menus or overlay UIs (except the optional Streetdeck AR at high tiers).

## Movement & Camera

### Mouse Controls

| Action | Control | Description |
|--------|---------|-------------|
| **Move Character** | Left Click on Ground | Character walks to the clicked location |
| **Rotate Camera** | Right Click + Drag | Rotate camera around character |
| **Zoom Camera** | Mouse Wheel | Zoom camera in/out (isometric view) |
| **Select POI** | Left Click on POI | Select Point of Interest and auto-walk to interact |

### Keyboard Controls

| Key | Action | Description |
|-----|--------|-------------|
| **W** | Move Forward | Walk forward (alternative to click-to-move) |
| **A** | Move Left | Strafe left |
| **S** | Move Backward | Walk backward |
| **D** | Move Right | Strafe right |
| **Shift** | Sprint | Hold while moving to run faster |
| **Space** | Jump | Jump (limited use in current build) |

### Camera Modes

| Key | Mode | Description |
|-----|------|-------------|
| **C** | Toggle Camera Mode | Switch between isometric and follow camera |
| **H** | Toggle HUD | Enable/disable Streetdeck AR (tier 5+ only) |

## Interaction

### POI (Point of Interest) Interaction

1. **Approach** - Click on a POI (terminal, crate, gate) or walk near it
2. **Interact** - Press **E** when in range
3. **Terminal Opens** - Full-screen terminal interface appears
4. **Type Commands** - Enter terminal commands (see [TERMINAL_COMMANDS.md](./TERMINAL_COMMANDS.md))
5. **Exit** - Press **ESC** or type `exit` to close terminal

### Loot Crates

| Action | Control | Description |
|--------|---------|-------------|
| **Approach Crate** | Walk near it | Get within pickup range |
| **Pick Up** | E or Left Click | Collect loot (items added to inventory) |

## Terminal Controls

### Typing & Navigation

| Key | Action | Description |
|-----|--------|-------------|
| **Enter** | Execute Command | Run the typed command |
| **ESC** | Exit Terminal | Close terminal and return to world |
| **↑ Arrow** | History Up | Navigate to previous command |
| **↓ Arrow** | History Down | Navigate to next command |
| **Tab** | Auto-Complete | Auto-complete command or cycle through options |
| **Ctrl+L** | Clear Stream | Clear the matrix stream (same as `/clear`) |
| **Ctrl+C** | Abort Run | Abort active agent run (when jacked in) |

### The Deck (Cyberdeck Console)

The Deck is your personal cyberdeck interface with special keyboard shortcuts:

| Key Combo | Action | Deck Command Equivalent |
|-----------|--------|-------------------------|
| **Ctrl+L** | Clear matrix stream | `/clear` |
| **Ctrl+C** | Abort run (combat mode only) | `/abort` |
| **↑/↓ Arrows** | Navigate command history | - |
| **Tab** | Cycle tab completions | - |
| **ESC** | Reset tab completion | - |

## Portal/Gate Travel

| Action | Control | Description |
|--------|---------|-------------|
| **Approach Gate** | Walk to gate | Get within range |
| **Use Gate** | E or Left Click | Teleport to connected district |

Gates connect:
- Hub (Latchpoint Yard) ↔ Repo Districts
- Between different repo districts (if configured)

## HUD/AR Overlay (Tier 5+ Streetdeck)

| Key | Action | Description |
|-----|--------|-------------|
| **H** | Toggle HUD | Show/hide Streetdeck AR overlay |

HUD elements (when visible):
- Quest tracker
- Agent run status
- Danger/trace meter
- World modifiers
- Mini-map (higher tiers)

Configure HUD at the **AR Settings** terminal (tier 5+ only).

## Accessibility & Shortcuts

### Quick Actions

| Key | Action | Notes |
|-----|--------|-------|
| **E** | Interact | Universal interact key |
| **ESC** | Back/Cancel | Exit terminal, close dialog, cancel action |
| **Tab** | Cycle/Complete | Auto-complete in terminals |
| **H** | Toggle HUD | Requires tier 5+ Streetdeck |

### Control Remapping

Control remapping is not currently supported but planned for future updates.

## Mouse Sensitivity

Mouse sensitivity for camera rotation can be adjusted in the settings (planned feature).

## Gamepad Support

Gamepad support is planned but not yet implemented.

## Tips

1. **Click-to-move is your friend** - Most players find it faster than WASD for navigating the hub
2. **Use E liberally** - Approach any glowing POI and press E to see what it does
3. **ESC is universal back** - Stuck in a terminal? ESC always gets you out
4. **Tab completion speeds up terminal use** - Learn to use Tab for faster command entry
5. **Right-click drag for better angles** - Rotate the camera to see around corners and find hidden POIs

## Advanced Movement

### Precision Positioning
- Click close to your character for small adjustments
- Click far away for long-distance travel
- Character path-finds automatically around obstacles

### Camera Tricks
- Zoom all the way out for tactical overview
- Zoom in close for immersive exploration
- Rotate to see behind buildings and walls

### Terminal Workflow
1. Click POI to auto-walk to it
2. Game auto-opens terminal when in range (or press E)
3. Type commands
4. ESC to close and walk away
5. Repeat

---

**Remember:** Cipherphall has no traditional UI. Every interaction is either clicking in the world or typing in a terminal. Embrace the diegetic vibe.
