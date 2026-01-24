# Diegetic World Integration Design

Date: 2026-01-12

## Terminal app framework (router + parser + renderer)
- **Router:** terminal overlay receives `terminalApp` id and routes to app-specific command handlers.
- **Parser:** tokenizes input into `verb` + `args` (basic split for MVP); `help` is global.
- **Renderer:** unified output model `{ type: system|prompt|response, text }` with app-specific formatting.
- **State:** per-terminal session history stored in UI state; keep latest 100 lines.
- **Input capture:** terminal mode traps focus; world input disabled.

## Command sets + data flows (MVP)
- **mission_board**
  - `missions` -> list quests from `QuestState`.
  - `mission accept <id>` -> dispatch `QUESTS_SNAPSHOT` + persist.
  - `mission advance` -> progress objective; emit `quest.*` event.
  - `mission claim` -> spawn loot crate + award XP/creds.
- **clinic**
  - `streetdeck buy` -> update progression.deck.streetdeckOwned.
  - `class status` -> show current class selection + starter skill.
  - `class respec <archetype>` -> optional later feature; not part of onboarding selection.
- **vendor**
  - `shop` -> list catalog items.
  - `buy <item_id>` -> spawn loot crate at vendor; debit creds.
  - `sell <item_id>` -> remove from inventory; credit creds.
- **loadout**
  - `deck select <deck_id>` -> apply deck kit.
  - `equip item|skill <id>` -> update loadout; persist.
- **agent_ops**
  - `run start` -> start agent run with current repo.
  - `run cancel <id>` -> cancel; emit `agent.run.cancelled`.
  - `run tail` -> stream summarized events.
- **city_scan**
  - `root set <path>` -> update context repo.
  - `scan` -> invoke `scan_repos` and `build_layout`.
  - `layout rebuild` -> rebuild world layout.
- **ar_settings**
  - `hud on|off` -> toggle HUD; persist `deck.hud.enabled`.
  - `hud widget enable|disable <id>` -> update `deck.hud.widgets` (tier 5+).
  - `hud preset apply <id>` -> apply preset list (tier 5+).

## Error handling rules
- Unknown commands return `unknown command :: type help`.
- Locked features return `access denied :: requires <gate>`.
- Insufficient creds return `insufficient creds :: <cost> required`.
- Missing context returns `missing context :: set root path or select repo`.
- Invalid IDs return `not found :: <id>`.

## Onboarding + gating flow
1. Mission Board -> accept onboarding quest.
2. Ops -> complete retrieve job (Q003) and choose class in-Ether (NULL “pact” moment).
3. Clinic -> buy Streetdeck (unlocks agent ops execution + deck module slots).
4. Vendor -> purchase starter module (crate pickup).
5. Agent Ops -> run first agent mission.
6. City Scan -> rescan and see layout update.

Gating rules:
- `agent_ops` requires `streetdeckOwned`.
- `ar_settings` requires deck tier >= 5.

## World feedback loops + privacy rules
- **No raw prompt leakage**: all agent outputs are summarized before display.
- **Diegetic signals**: crate spawns, terminal screen flicker, gate glow, quest marker pulse.
- **HUD**: optional, deck-scoped; toggles via `H` or `hud on|off`.

## Loot crate lifecycle
1. Spawned by quest/vendor/agent completion near the responsible POI.
2. Crate exists as world entity with hover highlight + pickup prompt.
3. Player auto-walks into range; pickup merges items/skills into inventory.
4. Crate is removed from world state and does not respawn unless re-earned.
5. Persistence: inventory/skills saved immediately after pickup.

## Data flow notes
- **HUD persistence:** updates write to `deck.hud` and are saved via `update_player_progression`.
- **Quest state:** MVP uses client-side state; status changes emit `quest.*` events to keep HUD + logs synchronized.
- **Agent runs:** `run start` uses repo root (or district context), emits `agent.run.*` events and displays summaries only.
- **City scan:** `scan` runs `scan_repos` + `build_layout`, dispatches `WORLD_LAYOUT_SNAPSHOT`, and optionally saves snapshots.
