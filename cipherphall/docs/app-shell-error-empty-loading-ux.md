# App Shell Error, Empty, Loading UX Conventions

## Goals
- Keep users oriented while data loads or updates.
- Communicate missing data without breaking immersion.
- Surface errors with a clear recovery path and minimal technical jargon.

## Global Conventions
- **Loading**: Use screen-local skeletons or a focused loading panel, not full-screen spinners unless the entire app shell is blocked.
- **Empty**: Provide one actionable next step (e.g., "Start scan", "Visit mission board").
- **Error**: Show a concise player-facing message plus a secondary "Details" affordance for debug info (dev-only).
- **Retry**: Offer a primary action when a recoverable command failed (e.g., "Retry scan").
- **Telemetry**: Store the last error payload in the state store for diagnostics; do not display raw prompts.
- **Consistency**: Use the same component contract for all screens so styling and behavior are uniform.

## State Matrix
| State | When it appears | Primary CTA | Secondary Action |
| --- | --- | --- | --- |
| Loading | Initial fetch, command invocation, or view mount | None (unless cancel supported) | "Cancel" if command is cancellable |
| Empty | Valid response with no entities/content | Task-specific (e.g., "Start scan") | "Learn more" / hint |
| Error | Command failed or event stream disconnected | "Retry" | "Copy details" (dev-only) |

## Component Contract
Use a shared surface component for all screens:

- `StatePanel`
  - `variant`: `loading | empty | error`
  - `title`: short header
  - `message`: 1-2 lines
  - `primaryAction`: label + handler (optional for loading)
  - `secondaryAction`: label + handler (optional)
  - `hint`: optional short line for diegetic guidance
  - `debugDetails`: optional object, rendered only in dev

## Screen Guidelines
### Hub / Latchpoint Yard
- **Loading**: Skeleton for vendors, mission board, and player card.
- **Empty**: "No active intel. Visit the mission board." CTA: "Open board".
- **Error**: "Hub uplink failed." CTA: "Reconnect".

### World Map
- **Loading**: Center panel "Scanning districts..." with subtle pulse.
- **Empty**: "No districts indexed yet." CTA: "Run scan".
- **Error**: "Scan interrupted." CTA: "Retry scan".

### Terminal Minigame
- **Loading**: Inline line item "Warming deck..." with a short progress line.
- **Empty**: "No sessions queued." CTA: "Start run".
- **Error**: "Deck sync failed." CTA: "Retry".

### Agent Run View
- **Loading**: Timeline skeleton with a single "Establishing uplink" row.
- **Empty**: "No runs in progress." CTA: "Initiate run".
- **Error**: "Run feed offline." CTA: "Reconnect".

## Error Severity Buckets
- **Recoverable**: network hiccup, command timeout. Show retry.
- **Blocking**: missing config, failed app init. Show restart CTA and log diagnostics panel.
- **Background**: non-critical telemetry failure. Use toast only; avoid full panel.

## Copy Style
- Keep headers short (2-5 words).
- Use diegetic terms (uplink, scan, deck) over technical terms.
- Avoid stack traces unless the debug panel is explicitly opened.

## Implementation Notes
- Hook `StatePanel` into each screen container and drive it from the shared store.
- Keep an `isInitialLoad` flag per screen to avoid overriding live content with background loading states.
- Error details should be logged to console in dev, stored in state, and hidden in production UI.
