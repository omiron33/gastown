# Diegetic Integration Validation

Date: 2026-01-12

## Validation Summary
- Build passes (`npm run build`).
- Terminal commands cover mission/clinic/loadout/vendor/agent/city_scan/ar_settings.
- Loot crates spawn from quests, vendor purchases, and agent run completion.
- HUD gating + toggle behaviors are wired (deck-tier + `H` hotkey).
- Bootstrap loads progression, quests, and agent event history.

## Playthrough Checklist (MVP)
1. **Mission Board**: `mission accept onboarding` -> `mission advance` -> `mission claim`.
2. **Clinic**: `streetdeck buy` -> `class set decker`.
3. **Loadout**: `decks` -> `deck select <deck_id>` -> `equip item <id>`.
4. **Vendor**: `shop` -> `buy <item_id>` -> pick up crate in world.
5. **Agent Ops**: `run start` -> observe events -> crate on completion.
6. **City Scan**: `root set <path>` -> `scan` -> `layout rebuild`.

## Notes
- Full interactive playthrough requires running the 3D client (`npm run dev` or `cargo tauri dev`).
- Agent event payloads are summarized; prompt‑leakage scrubbing is enforced in event adapters.
- **Exception:** deck selection grants starter gear immediately (intentional onboarding convenience).
