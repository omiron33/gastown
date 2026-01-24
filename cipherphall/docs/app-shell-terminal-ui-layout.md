# App Shell Terminal UI Layout

## Purpose
Define the terminal screen layout and how command history is presented in the app shell.

## Layout Overview
- **Header Bar (fixed):** Terminal session title, target system name, trace meter, and connection status.
- **Main Console (primary column):** Scrollable output stream (system responses, prompts, and results).
- **Context Pane (secondary column):** Optional side panel for active node info, quest hints, and inventory keys.
- **Command Line (fixed footer):** Input field with inline suggestions and execution status.
- **History Shelf (collapsible):** Right-side or bottom drawer showing recent commands with outcomes.

## Recommended Grid
- **Desktop:** 12-column grid.
  - Main console: 8 columns.
  - Context pane: 4 columns.
  - History shelf: 3-4 columns when expanded (overlays context pane on narrow width).
- **Mobile:** Single column.
  - Context pane collapses to tabs.
  - History shelf becomes a modal drawer.

## Command History Surface
### Goals
- Let players quickly review previous commands and outcomes.
- Allow re-run of a prior command with one action.
- Preserve a compact summary without flooding the main console.

### History Entry Schema
Each entry should display:
- **Timestamp (relative):** e.g., 2m ago.
- **Command:** raw input string.
- **Result State:** success, fail, blocked, cooldown.
- **Output Summary:** 1-2 line snippet.
- **Trace Delta:** optional badge (+2 Trace).
- **Source:** player input vs system auto-run.

### History Behaviors
- **Re-run:** click/tap to prefill input; confirm to execute.
- **Expand:** show full output in a detail drawer.
- **Pin:** keep key outputs (tokens, keys, hashes) at top.
- **Clear:** session-only clear with confirmation.

## Input + Output Behavior
- **Input modes:** idle, executing, cooldown.
- **Auto-scroll:** enabled by default; pause when user scrolls upward.
- **System prompts:** visually distinct (dimmer or bracketed prefix).
- **Errors:** inline output with minimal stack details (no raw prompts).

## Empty / Loading States
- **Empty session:** show a short boot banner and example commands.
- **Loading:** show spinner inline in console, disable input while command runs.

## Notes
- Terminal data is simulated; no real filesystem access.
- Command history is session-scoped until persistence is added.
