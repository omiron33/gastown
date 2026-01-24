# App Shell Data Adapters (Quest, Progression, World)

## Purpose
Define the UI-side data adapters that normalize quest, progression, and world payloads into stable view models. These adapters prevent the shell from coupling to raw Rust payloads and ensure consistent HUD + screen rendering.

## Sources
- Command responses (see `docs/app-shell-tauri-command-api.md`).
- Event payloads (see `docs/agent-event-types.md` + `docs/app-shell-event-subscription-model.md`).
- Domain schemas (see `docs/quest-data-model.md`, `docs/progression-baseline.md`, `docs/world-state-schema.md`).

## Adapter Principles
- Treat command responses as authoritative snapshots; events as incremental updates.
- Normalize identifiers to strings and timestamps to ISO-8601.
- Provide defaults for missing optional fields (empty arrays, nulls).
- Strip any `prompt` keys or raw text fields before UI storage.
- Keep adapters pure: `input -> output` with no side effects.

## Adapter Inventory

### 1) World Layout Adapter
**Input**
- `WorldLayoutResult` from `build_layout()`.
- `world.scan.completed` events (payload mirrors world layout output).

**Output (UI model)**
```
WorldLayoutView {
  worldId: string,
  seed: string,
  generatedAt: string,
  districts: DistrictView[],
  entities: WorldEntityView[]
}

DistrictView {
  id: string,
  name: string,
  type: "core" | "market" | "residential" | "decay" | "unknown",
  activityLevel: "high" | "medium" | "low" | "unknown"
}

WorldEntityView {
  id: string,
  type: "building" | "prop" | "npc" | "marker" | "unknown",
  repoId: string | null,
  districtId: string,
  transform: {
    position: { x: number, y: number, z: number },
    rotation: { x: number, y: number, z: number },
    scale: { x: number, y: number, z: number }
  },
  state: Record<string, unknown>,
  activityTier: "high" | "medium" | "low" | "unknown",
  label: string | null
}
```

**Rules**
- `districts` are derived from entity `district_id` + repo metadata if present.
- Unknown district/type values map to `"unknown"`.
- `activityTier` maps from repo scan `activity_tier` when `repo_id` present; otherwise `"unknown"`.
- If `entities` missing, return empty array; do not error.
- `label` is derived from repo name or NPC marker hint; never from prompt text.

---

### 2) Quest Adapter
**Input**
- `QuestInstance` from `list_active_quests()`.
- `quest.*` and `reward.granted` events.

**Output (UI model)**
```
QuestView {
  id: string,
  templateId: string,
  title: string,
  status: "offered" | "accepted" | "active" | "success" | "failed" | "abandoned" | "expired",
  riskTier: "low" | "medium" | "high" | "unknown",
  objectives: QuestObjectiveView[],
  rewardState: "pending" | "granted" | "revoked" | "unknown",
  outcome: "success" | "failure" | "abandon" | null,
  startedAt: string | null,
  completedAt: string | null,
  locationId: string | null,
  npcGiverId: string | null
}

QuestObjectiveView {
  id: string,
  templateId: string,
  status: "pending" | "active" | "success" | "failed" | "skipped",
  progress: { current: number, required: number }
}
```

**Rules**
- `title` is resolved via template lookup when available; fallback `"Unknown Contract"`.
- Any missing `risk_tier` -> `"unknown"`.
- `rewardState` defaults to `"pending"` when not provided.
- Objective progress uses `progress_current/required`; fallback to `0/1`.
- `quest.updated` merges with existing quest view by `id`.
- `reward.granted` sets `rewardState="granted"` and triggers progression refresh.

---

### 3) Progression Adapter
**Input**
- `PlayerProgression` from `get_player_progression()`.
- `progression.updated` events.

**Output (UI model)**
```
ProgressionView {
  playerId: string,
  handle: string,
  level: number,
  xpTotal: number,
  xpToNext: number,
  creds: number,
  classArchetype: "none" | "decker" | "fixer" | "architect",
  stats: {
    perception: number,
    control: number,
    flow: number,
    nerve: number,
    reputation: number
  },
  deck: {
    streetdeckOwned: boolean,
    deckTier: number,
    moduleSlots: number,
    programSlots: number
  },
  questFlags: Record<string, boolean>,
  lastHubLocation: string | null
}
```

**Rules**
- `xpToNext` is derived from `docs/progression-baseline.md` table.
- Missing stats default to baseline (1/1/1/1/0) from `docs/progression-baseline.md`.
- `streetdeckOwned` defaults to `false`.
- `questFlags` defaults to `{}`.
- Never show inventory or program contents on HUD unless explicitly needed.

## Adapter Placement
- `src/state/adapters/` for UI adapter functions.
- Export a single `normalizeSnapshot()` helper to apply on command responses.
- Event reducers call specific adapters per domain slice.

## Testing Notes
- Provide adapter unit tests with fixture payloads (missing fields, unknown enums, empty arrays).
- Include a “no prompt leakage” test to ensure `prompt` keys are stripped.

## Non-Goals
- Do not implement persistence logic or direct DB patching in adapters.
- Do not expose internal repo paths to UI labels by default.
