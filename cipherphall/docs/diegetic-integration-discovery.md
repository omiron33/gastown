# Diegetic World Integration Discovery

Date: 2026-01-12

## Current gameplay features + UI surfaces
- **HubScreen** (`/hub`): Streetdeck purchase, deck selection, quest start/advance, reward grant, inventory/skills listing, equip/unequip. (Class selection is an Ops/Ether beat during Q003.)
- **WorldScreen** (`/world`): 3D world view + terminal overlay entry (post 3D work); no scan UI now.
- **TerminalScreen** (`/terminal`): web UI terminal shell (mock commands).
- **AgentRunScreen** (`/agent-run`): repo path input, start/cancel run, event timeline.
- **AppShell**: top nav + HUD + overlays (RewardOverlay, ToastStack), all non-diegetic.

## Feature -> POI mapping (diegetic target)
- **Mission flow** -> Mission Board Kiosk (`mission_board`).
- **Streetdeck** -> Clinic Console (`clinic`).
- **Class selection** -> Ops Ether interaction (Q003 “pact” moment); optional respec later via `clinic`.
- **Loadout + equip** -> Loadout Dock (`loadout`).
- **Vendor purchases** -> Vendor Stall (`vendor`).
- **Agent runs** -> Agent Ops Console (`agent_ops`).
- **City scan** -> City Scan Console (`city_scan`).
- **HUD config** -> AR Settings Terminal (`ar_settings`).
- **Onboarding guidance** -> Yard Runner NPC + Rook Vance NPC.

## Terminal apps and command surfaces (MVP)
(see `docs/poi-map.md` for full command lists)
- `mission_board`: list/accept/advance/claim missions, risk tier.
- `clinic`: streetdeck buy/status, class select.
- `vendor`: shop/buy/sell/balance.
- `loadout`: deck select, inventory/skills, equip/unequip.
- `agent_ops`: run start/cancel/tail.
- `city_scan`: root set/scan/layout rebuild/snapshot.
- `ar_settings`: hud on/off + widget + preset management.

## Non-diegetic components/routes to retire
- AppShell top nav, static hero sections, and card grids (`HubScreen`, `TerminalScreen`, `AgentRunScreen`).
- World status panels and inline scan controls (already removed from WorldScreen).
- RewardOverlay + ToastStack (replace with diegetic world signals and loot crates).
- AssetTestScene (debug only; keep behind dev flag or remove from runtime).

## Loot spawn policy (physical-only)
- **Quest rewards**: spawn crate near Mission Board (items/skills only); XP/creds can be immediate.
- **Vendor purchases**: spawn crate near Vendor Stall.
- **Agent run completion**: spawn crate near Agent Ops.
- **No direct item/skill grants** without crate pickup.
