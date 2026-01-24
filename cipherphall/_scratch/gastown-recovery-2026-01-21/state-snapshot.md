# Gastown State Snapshot - 2026-01-21 23:52

> Recovery snapshot before Boot/Daemon/Fleet rework

## Daemon Status
- **PID:** 7099
- **Started:** 2026-01-21 19:56:11
- **Last heartbeat:** #77 at 23:52:16
- **Binary:** 2026-01-20 23:26:10

## Boot Status
- **State:** "running: true, session_alive: true" (but last action was Jan 17!)
- **Last action:** "report" → "deacon-missing"
- **Last run:** 2026-01-17T14:06:14
- **Boot dir:** /Users/shanefisher/Code/gt/deacon/dogs/boot
- **Issue:** Boot thinks it's running but hasn't done anything in 4 days

## Deacon Status
- **Session:** NOT RUNNING
- **Last patrol:** 2026-01-18T04:20:00Z (3+ days ago)
- **Heartbeat:** 2026-01-17T13:44:41Z (patrol #21) - **111+ hours stale**
- **State file:** patrol_count: 20, extraordinary_action: false

## Active Convoys
1. `hq-cv-udjpm` - Scene Expansion (open, 2026-01-21)
2. `hq-cv-ajycc` - Blender Scene Prompting (open, 2026-01-21)
3. `hq-cv-r2kyy` - Standee Asset Pipeline Rebuild (open, 2026-01-21)

## Tmux Sessions
- `gt-boot` - exists (created 2026-01-21 19:56:15)
- `gt-cipherphall-refinery` - exists
- `gt-cipherphall-witness` - exists
- `hq-mayor` - exists (created 2026-01-21 21:57:10)

## Dogs
- `boot` - state: idle, last_active: never (0001-01-01)

## Key Files
```
/Users/shanefisher/Code/gt/deacon/
├── state.json          # patrol_count: 20
├── heartbeat.json      # timestamp: 2026-01-17 (STALE!)
├── dogs/
│   └── boot/
│       └── .boot-status.json  # last_action: report, target: deacon-missing
```

## Problems Identified
1. **Boot is broken** - missing `.dog.json`, thinks it's running but isn't doing anything
2. **Deacon not running** - session doesn't exist, heartbeat 111+ hours stale
3. **Daemon doing Boot's job inline** - checking Deacon health directly
4. **No stale-hooks in patrol** - `gt deacon stale-hooks` exists but never called
5. **No fleet management** - convoy spawning requires manual intervention

## Recovery Commands
```bash
# If system is completely broken, restore from here:

# Stop everything
gt daemon stop
tmux kill-server  # Nuclear option

# Restart daemon (will restart everything)
gt daemon start

# Or start components manually:
gt deacon start
gt boot spawn
```

## Gastown Binary
```bash
gt version
# v0.2.6-dev or similar
# Location: ~/.local/bin/gt → /opt/homebrew/bin/gt
```
