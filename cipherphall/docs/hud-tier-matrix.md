# HUD Tier Matrix (Streetdeck AR)

Date: 2026-01-12

## Widget catalog
- **core**: HP, trace, creds, XP, deck name
- **quest**: active quest, risk tier, objective hint
- **agent**: run status, latest summary line
- **world**: district activity tier + hot repos indicator
- **danger**: danger/trace estimate (derived from repo metrics + world modifiers)

## Tier gates (MVP 0-5)
| Tier | HUD Ring | Widgets Unlocked | Notes |
| --- | --- | --- | --- |
| 0 (no deck) | none | none | only diegetic world labels |
| 1 | core ring | core | minimal survival telemetry |
| 2 | core + quest | core, quest | adds objective clarity |
| 3 | core + quest + agent + world | core, quest, agent, world | adds run awareness |
| 4 | full ring + danger | core, quest, agent, world, danger | danger is summary only |
| 5 | full ring + config | core, quest, agent, world, danger | unlocks widget enable/disable + presets |

## Configuration rules
- HUD toggle persists globally for the player.
- Widget enable/disable is only available at tier 5+ via `ar_settings`.
- Presets are optional collections of widgets (e.g., `ops_focus`, `quest_focus`).
- Lower tiers cannot disable core widgets; they only gain access to more widgets as tier rises.
