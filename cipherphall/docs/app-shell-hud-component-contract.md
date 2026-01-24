# App Shell HUD Component Contract

## Purpose
Define the UI contract for the HUD components that surface quest, trace, creds, and XP. The contract is a stable view model that downstream components can render without knowing raw Rust payloads.

## Sources
- docs/app-shell-hud-elements.md
- docs/app-shell-data-adapters.md
- docs/terminal-minigame-ux.md
- docs/input-navigation-overlays.md

## Contract Overview
HUD consumes a single view model plus status flags. All values are already normalized by adapters and safe for display (no prompt text, no raw repo paths).

```
HudViewModel {
  status: "loading" | "ready" | "error",
  error: HudError | null,
  quest: HudQuestState | null,
  trace: HudTraceState,
  progression: HudProgressionState,
  timestamp: string
}

HudError {
  message: string,
  recoverable: boolean,
  context: "quest" | "trace" | "progression" | "system"
}
```

### Quest Panel Contract
```
HudQuestState {
  id: string,
  title: string,
  sourceLabel: string | null,
  status: "offered" | "accepted" | "active" | "success" | "failed" | "abandoned" | "expired",
  objectiveHint: string | null,
  marker: {
    icon: "rumor" | "contact" | "objective" | "unknown",
    label: string | null,
    distanceMeters: number | null,
    zoneLabel: string | null
  } | null,
  risk: {
    tier: "low" | "medium" | "high" | "unknown",
    rewardMultiplier: number | null,
    canEscalate: boolean
  },
  lastUpdated: string | null
}
```

**Rules**
- `quest` is `null` when no quest is offered/active; HUD shows the empty-state copy.
- `objectiveHint` is a short single-line string; never a checklist.
- `sourceLabel` maps to rumor/contact data; fallback `null`.
- `rewardMultiplier` is `null` when risk is unknown or not selected yet.

### Trace Meter Contract
```
HudTraceState {
  current: number,
  max: number,
  delta: number | null,
  tier: "low" | "warning" | "high" | "cap",
  warning: {
    title: string,
    detail: string | null
  } | null,
  lockout: {
    active: boolean,
    reason: "forced_jackout" | "node_lock" | "cooldown" | "unknown",
    until: string | null
  }
}
```

**Rules**
- `delta` is `null` unless a change happened within the last action tick.
- `tier` is derived from `current/max` thresholds owned by the terminal rules.
- `warning` is shown only for `tier` `warning`+.

### Creds + XP Contract
```
HudProgressionState {
  level: number,
  xp: {
    total: number,
    toNext: number,
    progressRatio: number
  },
  creds: number
}
```

**Rules**
- `progressRatio` is `total / (total + toNext)` and clamped 0..1.
- `creds` is a whole number; if missing, default to 0.

## Component Responsibilities
- `HudShell` owns layout and passes slices to child components.
- `QuestPanel` renders `HudQuestState` and empty-state copy.
- `TraceMeter` renders `HudTraceState`, thresholds, and warnings.
- `CredsChip` renders `HudProgressionState.creds`.
- `XpMeter` renders `HudProgressionState.xp` and level badge.

## Empty / Loading / Error Behavior
- `status=loading` shows placeholder shell with muted labels.
- `status=error` shows a single-line HUD error with non-blocking fallback values.
- When `quest` is `null`, QuestPanel shows `"No active contract"` and hides marker/risk chips.

## Non-Goals
- HUD does not render raw objectives list, prompt text, or repo paths.
- HUD does not own navigation or modal triggers.

## Placement Notes
- Quest + trace remain visible in hub/world screens.
- Trace meter placement aligns with terminal UX top bar expectations.
