---
name: discord-ops-surface-implementation
status: complete
owner: concierge
origin: boss-directed
merge_policy: merge-ok
completed_at: 2026-01-31T06:25:00Z
---

# Discord Ops Surface — Implementation Plan

## Goal
Make Discord the primary cockpit for OpenClaw + Gastown + Cipherphall: one main chat channel (Rook's bar) + multiple output streams with attachments, summaries, and "what changed" cards.

## Canonical specs (already drafted)
- `~/clawd/obsidian/Discord Ops Surface - Plan.md`
- `~/clawd/obsidian/Discord Ops Surface - Channel Map.md`
- `~/clawd/obsidian/Discord Routing Contract.md`
- `~/clawd/obsidian/Discord Emitters - Plan.md`
- `~/clawd/dashboard/discord-routing.json`

## Phase 0 (Immediate): Channel Infrastructure + Routing
- [x] Create 4 categories + 11 channels via OpenClaw agent
- [x] Update routing config to routed mode (version 2)
- [x] Fill channel IDs into `discord-routing.json`
- [x] Send test posts to all 11 channels (all confirmed)
- [x] Roles creation attempted (blocked by bot OAuth2 scope — non-critical)

## Phase 1: Emitter Pipelines + Embed Library
- [x] Create synthwave-themed `embed_builder.py` with Discord color palette
- [x] Create routing-aware `discord_post.py` wrapper
- [x] Retarget 4 firehose crons to routed channels
- [x] Create 4 new emitter crons (convoy-tracker, bead-log, alert-klaxon, bar-drops)

## Phase 2: Graph Pipeline + Image Attachments
- [x] Install mplcyberpunk for synthwave graph styling
- [x] Create shared `style.py` with cyberpunk palette matching embeds
- [x] Implement `generate_token_graph.py` (telemetry bar chart / time series)
- [x] Implement `generate_convoy_graph.py` (convoy status breakdown)
- [x] Implement `generate_health_graph.py` (system health dashboard)
- [x] Create `collect_data.py` to snapshot metrics to JSONL
- [x] Create `discord-metrics-collector-10m` cron for continuous data collection
- [x] All graphs tested with live data from gt CLI

## Phase 3: Interactive Command Surface
- [x] Create OpenClaw skill `signal-wire-commands.md`
- [x] Implement 7 command handlers: !status, !convoys, !health, !tokens, !kick, !asset_gen, !graph
- [x] Both text and JSON output formats supported
- [x] Input validation and security (critical agent protection, no arbitrary exec)
- [x] Test suite (`test_commands.sh`) — all tests PASS
- [x] Full documentation (INDEX, QUICKSTART, INSTALLATION, COMMAND_REFERENCE)

## Phase 4: Digest Integration
- [x] Update morning-briefing cron to post to daily-digest channel
- [x] Update daily-5pm-wow-digest cron to post to daily-digest channel

## Phase 5: Asset Forge + Convoy Threading
- [x] Create `asset_forge_emitter.py` for asset generation notifications
- [x] Create `convoy_thread_poster.py` for convoy-specific thread updates
- [x] Create `convoy_threads.json` config

## Phase 6: Reliability + Cleanup
- [x] Consolidate 3 duplicate molty-hourly-musing crons (kept 1)
- [x] Consolidate 1 duplicate moltbook-post-queue-drain cron
- [x] Create `rate_limits.json` (5 msg/5s per channel, 600s dedupe TTL)
- [x] Set channel permissions via OpenClaw agent
- [x] Pin welcome embed in signal-wire

## Verification checklist
- [x] Can run in Discord-only without Control UI
- [x] Artifacts stored and linked in Discord
- [x] No spam loops; debounced (rate limits + dedupe config)
- [x] Alerts are loud, routine is quiet (severity-based routing)

## Key Artifacts
| File | Purpose |
|------|---------|
| `~/clawd/dashboard/discord-routing.json` | Central routing config (v2, routed mode) |
| `~/clawd/scripts/discord_ops_surface/lib/embed_builder.py` | Synthwave embed templates |
| `~/clawd/scripts/discord_ops_surface/lib/discord_post.py` | Routing-aware post wrapper |
| `~/clawd/scripts/discord_ops_surface/graphs/style.py` | Cyberpunk graph style |
| `~/clawd/scripts/discord_ops_surface/graphs/collect_data.py` | Metrics collector |
| `~/clawd/scripts/discord_ops_surface/graphs/generate_*.py` | 3 graph generators |
| `~/clawd/scripts/discord_ops_surface/commands/cmd_*.py` | 7 command handlers |
| `~/.openclaw/skills/signal-wire-commands.md` | OpenClaw command skill |
| `~/clawd/dashboard/data/rate_limits.json` | Rate limiting config |
