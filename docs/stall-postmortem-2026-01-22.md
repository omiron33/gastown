# Gastown Stall Postmortem - 2026-01-22

## Summary

System ran for ~3 hours with zero commits produced. Root cause was cascading failures from disk exhaustion caused by zombie polecat worktrees.

## Timeline

| Time | Event |
|------|-------|
| ~21:00 | System appeared to be running (daemon heartbeats, deacon patrol) |
| 00:37 | Deacon last successful heartbeat (patrol #20) |
| 00:38 | Polecat brahmin hit ENOSPC (disk full) |
| 00:38-01:45 | All sessions stuck - couldn't write logs, state, or code |
| 01:18+ | Boot detected stale Deacon, tried restarts (all failed - disk still full) |
| 01:45 | Manual intervention: nuked zombies, freed 12GB, recovered brahmin's work |
| 02:11 | First successful commit after recovery |

## Root Causes

### 1. Zombie Polecat Accumulation (PRIMARY)

**Problem:** Polecats complete work but don't get cleaned up. Each worktree is 4-5GB:
- `node_modules/` - 512MB
- `target/` (Rust) - 629MB
- `dist/` (Vite) - 1.5GB
- `assets/` - 1.5GB

18 zombie polecats = ~80GB consumed.

**Detection gap:** `gt polecat stale --cleanup` was too conservative - wouldn't nuke polecats with "uncommitted work" even if that work was already in main or the polecat was 25 commits behind.

**Fix:**
- Added `--force` flag to nuke zombies (uncommitted but 20+ commits behind)
- Added `polecat-gc` step to Deacon patrol for automatic cleanup

### 2. Polecats Waiting at Prompts

**Problem:** Claude Code pauses after completing actions, typing the next command but waiting for Enter. Example:
```
❯ commit these changes                                    ↵ send
```

Polecats did work but stalled waiting for confirmation they'd never get.

**Detection gap:** No monitoring for "polecat is idle with text in prompt buffer"

**Fix:**
- Added `polecat-nudge` step to Deacon patrol (detects and sends Enter)
- Added CLAUDE.md with "never wait for confirmation" instructions
- Added mail notifications before commits for overseer visibility

### 3. Deacon Death Loop

**Problem:** When disk filled, Deacon couldn't write state files and died. Boot detected stale heartbeat and restarted, but new Deacon immediately hit same ENOSPC error and died.

**Detection gap:** Boot restart logic didn't check if underlying problem (disk space) was resolved.

**Fix:** The zombie cleanup fixes the root cause. No additional fix needed for Boot.

### 4. No Visibility into Agent State

**Problem:** System appeared to be running (daemon heartbeats completing) but no actual work was being produced. No easy way to tell polecats were stuck.

**Fix:**
- Polecats now mail overseer at key lifecycle points (starting, committing, pushing)
- Created `list:overseer` mailing list for CC'ing important communications

## Files Changed

### Gastown (merged to main)
```
b7fe3b1b feat(patrol): Add polecat-nudge step
b43e4a4b feat(patrol): Add polecat-gc step
779bbc53 feat(polecat): Add --force flag for zombie cleanup
069dbe2f Merge boot-daemon-rework branch
cf7d1163 feat(patrol): Add orphan-process-cleanup step
5b1cbb8a feat(patrol): Add feed-stranded-convoys step
5c6b4314 feat(daemon): Use mechanical Boot triage
```

### Town Configuration
- `/Users/omiron/Code/gt/cipherphall/polecats/.claude/CLAUDE.md` - Autonomous execution instructions
- `/Users/omiron/Code/gt/config/messaging.json` - Overseer mailing list

## Monitoring Checklist

When system appears stuck, check:

1. **Disk space:** `df -h /`
2. **Zombie count:** `gt polecat stale cipherphall`
3. **Active sessions:** `tmux list-sessions`
4. **Deacon heartbeat age:** `cat ~/gt/deacon/heartbeat.json`
5. **Polecat prompt state:** `tmux capture-pane -t gt-cipherphall-<name> -p | tail -10`
6. **Recent commits:** `git log --oneline -5`
7. **Mail backlog:** `gt mail inbox mayor/`

## Quick Recovery Commands

```bash
# Free disk space from zombies
gt polecat stale cipherphall --cleanup --force

# Restart deacon
gt deacon start

# Dispatch work manually
gt sling <issue> cipherphall --create

# Nudge stuck polecat
tmux send-keys -t gt-cipherphall-<name> Enter

# Check daemon logs
tail -50 ~/gt/daemon/daemon.log
```

## Prevention

1. **Disk hygiene:** `polecat-gc` runs every patrol cycle
2. **Prompt detection:** `polecat-nudge` runs every patrol cycle
3. **Lifecycle logging:** Polecats mail overseer at key points
4. **Aggressive zombie cleanup:** `--force` flag available for manual cleanup
