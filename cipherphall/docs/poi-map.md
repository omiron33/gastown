# POI Map – Diegetic Terminals & Interactions

This document defines **where systems live in the world** and **how the player touches them**.

Cipherphall is a **3D game** (3/4 view). The player interacts with the world by selecting tangible objects:
- **Terminals** (primary surface; open a full-screen terminal mode)
- **NPCs** (gating + narrative beats + hints; may open a terminal app)
- **Gates** (travel between hub and repo districts)

The goal is that **every feature is reachable from in-world POIs** and **no “web app” panels are required**.

---

## Interaction Contract (MVP)

### World Mode (3/4 view)
- Click ground plane: move player avatar to the destination marker.
- Click interactable: select it, show highlight + tooltip.
- Activate interactable (MVP):
  - Click interactable: auto-walk into range and auto-open terminal (or auto-trigger the interaction).

### Collision (MVP)
Collision is intentionally “big blockers only”:
- Hub walls, major building footprints, terminals, and gates block movement.
- NPCs and loot crates do not block movement (they remain selectable/clickable).

### Terminal Mode (full screen)
- Terminal captures keyboard focus and blocks world input.
- Exit returns to world mode and restores camera/movement control.
- Exit methods (MVP): `exit` command and `ESC`.

### HUD / AR Overlay (Deck-scoped)
The HUD is treated as **Streetdeck AR**, not a “web UI”.

Rules:
- What the player sees depends on the deck they **own/use** (deck modules = AR modules).
- HUD elements should remain minimal and contextual (affordances + signals), not panels.
- HUD can be toggled on/off.
- When enabled, HUD shows stats/telemetry around the viewport edges (deck-scoped).
- Toggle methods (MVP): terminal command (`hud on|off`) and hotkey (`H`).
- HUD toggle persists globally for the player (saved in DB).

Recommended telemetry (HUD enabled):
- Core: HP/trace/creds/xp + deck name.
- Quest: active quest + risk tier + objective hint.
- Agent: run status + latest summary line.
- World: district/repo activity tier and a small “hot repos” indicator.
- Danger: “danger/trace estimate” derived from repo metrics + active world modifiers (summary only).

#### Deck-tier gating (advantage of better decks)
The HUD is not a flat UI feature — it’s an **upgrade path**.

Baseline tiering (MVP target, tiers 0–5; we expand later):
- **No deck / tier 0:** only minimal diegetic labels (no HUD ring).
- **Tier 1:** core telemetry ring (HP/trace/creds/xp + deck name).
- **Tier 2:** adds quest telemetry (risk tier + objective hint).
- **Tier 3:** adds agent telemetry (run status + last summary) and repo activity tier.
- **Tier 4:** adds danger/trace estimate (summary only).
- **Tier 5:** unlocks HUD configuration (widget selection + presets) via the `ar_settings` terminal.

Customization unlock:
- When the player reaches the required deck tier, they can choose which telemetry widgets are enabled.
- Core world interaction is still done via tangible terminals and POIs.

---

## Hub: Latchpoint Yard (Primary POIs)

### Hub Anchor
- **Hub building:** `Latchpoint Yard Core`
- **Spawn marker:** `Hub Spawn`
- **Theme:** teal-grid maintenance yard with neon kiosks and low-poly crowd silhouettes.

### Recommended Hub POI Layout (relative positions)
This is an implementation target for first-pass placement.

Coordinate convention:
- `x` left/right, `z` forward/back on ground plane.
- Hub core is centered at `(0, 0, 0)`.

| POI | Type | Suggested Position | Opens Terminal App | Purpose | Gating |
| --- | --- | --- | --- | --- | --- |
| Mission Board Kiosk | Terminal | `(-4, 0, 2)` | `mission_board` | list/accept/advance/claim quests | none |
| Streetdeck Clinic Console | Terminal | `(4, 0, 2)` | `clinic` | buy Streetdeck, upgrades, (optional later) respec | Streetdeck required for agent run execution |
| Vendor Stall Terminal | Terminal | `(0, 0, 5)` | `vendor` | buy/sell gear, spend creds | none |
| Loadout Dock Console | Terminal | `(-4, 0, -2)` | `loadout` | select deck, equip/unequip items + skills | Streetdeck recommended |
| Agent Ops Console | Terminal | `(4, 0, -2)` | `agent_ops` | start/cancel runs, show timeline | locked until Streetdeck owned |
| City Scan Console | Terminal | `(0, 0, -5)` | `city_scan` | scan repo root + rebuild layout | none |
| AR Settings Terminal | Terminal | `(2, 0, -5)` | `ar_settings` | configure HUD modules, widgets, and presets | deck tier 5+ |

### Hub NPCs (low poly placeholders)
NPCs are world entities; interacting may open a terminal app or provide a hint/bark.

| NPC | Role | Placement | Primary Function |
| --- | --- | --- | --- |
| Rook Vance | Operator | near Mission Board | explains quests + risk tiers |
| Dr. Lira | Clinic lead | near Clinic Console | sells Streetdeck; handles cleanse + upgrades |
| The Vendor | Merchant | near Vendor Stall | introduces gear economy |
| Yard Runner | Guide | near Spawn | onboarding hints (“go jack in at…” ) |

---

## District Gates (Hub <-> Repo Districts)

### Gate Types
Gates are interactables that transport the player between hub and districts.

| Gate | Destination | Visual | Unlock | Notes |
| --- | --- | --- | --- | --- |
| District Gate: Repo Block | a repo district | glowing teal arch + icon | always | selection should be obvious from 3/4 view |
| Return Gate: Hub | Latchpoint Yard | hub beacon | always | fast return to hub loop |

### Travel Model (MVP)
- Gate travel is **teleport** (instant reposition + camera snap to follow).
- Add a short fade later if needed, but keep MVP travel immediate.

### Gate Placement (MVP)
- Place district gates around the perimeter of the hub yard.
- Gates can be generated per repo as small archways with the repo name label.

---

## Repo District POIs (in-district terminals)

Each repo district should have at least one “district terminal” so the player can feel like they are working “inside” a codeblock-city.

| District POI | Type | Terminal App | Purpose |
| --- | --- | --- | --- |
| District Node Terminal | Terminal | `district_ops` (optional) | repo-local actions, quest objectives, flavor logs |
| Objective Marker | World marker | (no terminal) | tangible quest target; highlights when active |
| ICE Gate | World prop | (may open terminal) | Ether entry / security gate UX |

---

## Terminal Apps (POI -> App Mapping)

Terminal apps are the only UI surface for gameplay actions.

### `mission_board`
Commands (MVP targets):
- `missions` (list)
- `mission open <id>`
- `mission accept <id>`
- `mission advance`
- `mission claim`
- `risk set low|medium|high`

### `clinic`
Commands:
- `streetdeck buy`
- `streetdeck status`
- `class set decker|fixer|architect`
- `clinic help`

### `vendor`
Commands:
- `shop` (list offers)
- `buy <item_id>`
- `sell <item_id>`
- `balance`

### `loadout`
Commands:
- `decks` (list)
- `deck select <deck_id>`
- `inventory`
- `skills`
- `equip item <item_id>`
- `equip skill <skill_id>`
- `unequip item <item_id>`
- `unequip skill <skill_id>`

### `agent_ops`
Commands:
- `runs` (recent)
- `run start` (uses current district repo by default)
- `run start --repo <path>` (override)
- `run cancel <run_id>`
- `run tail` (shows live progress feed)

### `city_scan`
Commands:
- `root set <path>`
- `scan`
- `layout rebuild`
- `snapshot save`

### `ar_settings`
Commands:
- `hud on|off`
- `hud status`
- `hud widgets` (list available/unlocked widgets)
- `hud widget enable <widget_id>` (tier 5+)
- `hud widget disable <widget_id>` (tier 5+)
- `hud preset list` (tier 5+)
- `hud preset apply <preset_id>` (tier 5+)
- `hud help`

## Terminal Context Repo (MVP)
Most terminals operate “in context” of the repo district you are standing in.

Default behavior:
- If the player is inside a repo district, terminals auto-select that repo as `context_repo`.
- If the player is in the hub (no repo district), terminals require an explicit repo selection for repo-specific commands.

Override behavior:
- Terminals support setting/overriding the active repo via a command (e.g. `repo set <path>` or `run start --repo <path>`).

---

## Onboarding Path (Diegetic)

The onboarding quest should walk the player through the hub POIs in-world:
1. Spawn at `Hub Spawn` -> talk to `Yard Runner`.
2. Jack in at `Mission Board Kiosk` -> accept the first mission.
3. Visit `Streetdeck Clinic Console` -> buy Streetdeck.
4. Visit `Loadout Dock Console` -> select a deck and equip first items/skills.
5. Visit `Vendor Stall Terminal` -> buy a starter module.
6. Visit `Agent Ops Console` -> run first mission on a branch.
7. Visit `City Scan Console` -> scan/rebuild layout and see world update.

---

## World Feedback (Diegetic Signals)

These are intentionally not “UI panels”; they are **world manifestations**:
- Quest active -> objective marker pulses.
- Reward granted -> hub neon flicker + short NPC bark.
- Agent run progress -> Agent Ops Console screen flickers and emits audio ticks.
- Agent run complete -> console glow changes + a small “drop” crate spawns near loadout dock.

## Loot Crates (Physical-only)
Loot is not granted “abstractly” on reward; it is manifested as tangible world objects.

Rules (MVP):
- Rewards spawn one or more loot crates near a thematically appropriate POI.
- Player clicks the crate to pick it up (auto-walk into range, then pickup triggers).
- Pickup adds items/skills to inventory and emits a confirmation signal (sound + short log line).

Spawn suggestions:
- Quest reward -> spawn near Mission Board Kiosk or the relevant district objective marker.
- Vendor purchase -> spawn next to Vendor Stall.
- Agent run completion -> spawn next to Agent Ops Console.

---

## Asset Sourcing (MVP)
You do not need to create art to keep shipping.

Rules:
- We vendor CC0/open assets directly into the repo so the game runs out of the box.
- Assets must include a `LICENSE` (or equivalent) and a `SOURCE` note per pack.
- Procedural fallback meshes remain for any missing ids so the build never blocks on art.

Suggested repo structure:
- `assets/third_party/<pack_name>/*`
- `assets/third_party/<pack_name>/LICENSE`
- `assets/third_party/<pack_name>/SOURCE.md`
