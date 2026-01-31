# Rig Pause/Unpause Skill

**Triggers:** "pause rig", "unpause rig", "park rig", "resume rig", "dock rig"

Manage rig active/paused state for focusing work on priority projects.

## Gastown Commands

| Command | Scope | Persistence | Use Case |
|---------|-------|-------------|----------|
| `gt rig park <rig>` | Local | Ephemeral (wisp) | Temporary pause, this machine only |
| `gt rig unpark <rig>` | Local | Ephemeral | Resume from park |
| `gt rig dock <rig>` | Global | Persistent (git) | Long-term pause, all clones |
| `gt rig undock <rig>` | Global | Persistent | Resume from dock |

## On Pause Request

1. **Park the rig** (local pause):
   ```bash
   cd ~/Code/gt && gt rig park <rig>
   ```

2. **Update rig MVP plan** — Add paused status:
   ```markdown
   **Status:** PAUSED
   **Paused Date:** <date>
   **Paused Reason:** <reason>
   ```

3. **Update master MVP plan** — Change priority to PAUSED:
   ```markdown
   | <rig> | <description> | <progress> | **PAUSED** |
   ```

4. **Update focus** — Remove from top 3 if present

5. **Notify mayor**:
   ```bash
   gt mail send mayor/ -s "RIG PAUSED: <rig>" --body "Paused per boss direction. No work until unpaused."
   ```

## On Unpause Request

1. **Unpark the rig**:
   ```bash
   cd ~/Code/gt && gt rig unpark <rig>
   ```

2. **Update rig MVP plan** — Remove paused status, update date

3. **Update master MVP plan** — Restore priority

4. **Consider focus** — Should this be in top 3?

5. **Notify mayor**:
   ```bash
   gt mail send mayor/ -s "RIG RESUMED: <rig>" --body "Rig unpaused. Resume work."
   ```

## Checking Paused Status

```bash
# Check rig status
gt rig status <rig>

# List all rigs with status
gt rig list
```

## Notes

- **Park** is preferred for temporary pauses (local, ephemeral)
- **Dock** is for long-term pauses (global, persistent via git)
- Dock may fail if bead prefixes are misconfigured — use park as fallback
- Pausing stops witness and refinery, daemon won't auto-restart
- Work already in flight continues, but no new work is assigned
