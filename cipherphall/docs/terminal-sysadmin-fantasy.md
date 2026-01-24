# Terminal Sysadmin Fantasy

## Fantasy Pillars
- You are a ghost operator on a corp sysadmin shell, not a developer terminal.
- Every action is a tactical choice with trace pressure and time risk.
- Data is staged in diegetic corp structures (mail, logs, vaults), not real filesystems.
- Commands are short, readable, and fixed to the scenario; no arbitrary execution.

## Shell Tone
- Prompts are branded by corp (e.g., "AURORA-OPS>"), with terse system feedback.
- Files read like ops artifacts: access logs, incident reports, HR mail, security notes.
- Failure is soft but costly: trace spikes, auto-locks, or forced jack-out.

## Allowed Command Set
### Navigation & Context
- `help` (alias: `?`) shows available commands and hints.
- `clear` clears the display.
- `exit` / `jackout` leaves the terminal (ends terminal hunt).
- `whoami` shows the current impersonated role.
- `pwd` shows the current node path.
- `ls` lists nodes or records in the current scope.
- `cd <node>` changes node (mailbox, logs, vault, etc.).

### Read & Search
- `cat <file>` displays a record.
- `head <file> [n]` previews a record.
- `tail <file> [n]` shows latest log entries.
- `grep <pattern> <file|node>` searches text within a target.
- `find <pattern>` searches current node tree.

### Ops Actions (Quest-Tied)
- `unlock <gate>` uses a key or token to open a partition.
- `crack <hash>` attempts a short minigame to derive credentials.
- `inject <payload>` plants a backdoor or script (trace risk).
- `extract <asset>` pulls the target data shard or key item.
- `purge <trace>` consumes a one-time program to reduce trace.

### Meta / Safety
- `history` shows recent commands (no real shell history).
- `hint` provides one contextual nudge (limited uses per run).

## Command Rules
- No shell pipelines, redirects, or arbitrary execution.
- All targets are virtual nodes seeded per quest.
- Commands have bounded outputs (paged or capped lines).
- Each command has a fixed trace weight; ops commands carry the highest weight.

## Data Surface (Simulated)
- `mail/`: inbox, outbox, drafts, admin notices.
- `logs/`: access, security, audit, incident, process.
- `vault/`: keys, tokens, encrypted blobs.
- `ops/`: maintenance scripts, scheduler queues.
- `staff/`: org chart fragments, credentials clues.

## Trace & Failure Beats
- Trace meter increases per command and on failed ops actions.
- At high trace: warnings, system throttles (cooldown), locked nodes.
- On trace cap: forced jack-out, partial rewards, quest flagged as "hot".

## UX Hooks
- Display short inline feedback after each command.
- Highlight new nodes and keys in-line to reinforce reward.
- Use timed prompts for ops actions (crack/inject/extract).
