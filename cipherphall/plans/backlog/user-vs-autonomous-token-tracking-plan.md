---
name: user-vs-autonomous-token-tracking
status: planned
owner: mayor
origin: boss-directed
priority: 3
merge_policy: merge-ok
depends_on: []
---

# User-Prompted vs Autonomous Token Tracking

## Summary

Track and visualize how much token usage comes from direct user interaction (prompting, commands, conversation) versus fully autonomous operations (crons, idle chatter, background monitoring, beast mode agents). Surface this in Rook's journal in Obsidian as a living metric that shows the ratio shifting over time as the system becomes more autonomous.

## Why This Matters

As the concierge system improves, the ratio of user-prompted to autonomous work should shift increasingly toward autonomous. Tracking this ratio over time provides:
- Proof that the system is getting better at self-direction
- Insight into what still requires human input
- A compelling visual story of human-AI collaboration evolution

## Data Model

### Token Event (JSONL)

```jsonl
{"ts": "2026-01-31T12:00:00Z", "source": "user", "trigger": "prompt", "model": "claude-opus-4-5", "tokens_in": 1500, "tokens_out": 800, "session": "concierge", "context": "status check"}
{"ts": "2026-01-31T12:05:00Z", "source": "autonomous", "trigger": "cron:discord-journal-10m", "model": "gpt-4.1-mini", "tokens_in": 200, "tokens_out": 150, "session": "ops", "context": "journal card"}
{"ts": "2026-01-31T12:10:00Z", "source": "autonomous", "trigger": "beast-mode-agent", "model": "gpt-5.2", "tokens_in": 3000, "tokens_out": 2000, "session": "mayor-convoy", "context": "discord ops phase 3"}
```

### Source Classification

| Source | Trigger Types | Examples |
|--------|--------------|---------|
| `user` | prompt, command, reaction | User types in Claude Code, sends Discord command, responds to question |
| `autonomous` | cron, beast-mode, idle, followup, nudge | Scheduled crons, spawned background agents, idle chatter, automated follow-ups |
| `delegated` | sling, convoy-step, polecat | Work user requested but system executed autonomously after initial direction |

### Storage

- Primary: `~/clawd/dashboard/data/token_attribution.jsonl`
- Daily rollup: `~/clawd/dashboard/data/token_daily_summary.json`

## Visualization

### Obsidian Integration (Rook's Journal)

- Daily entry in Obsidian vault with embedded chart or table
- Rolling 7-day and 30-day ratios
- Trend line showing user% vs autonomous% over time

### Discord Integration

- Weekly summary posted to `#rook-journal`
- Include in morning briefing when ratio shifts significantly

### Graph Types

1. **Stacked area chart** — daily tokens by source (user/autonomous/delegated)
2. **Ratio line** — user% over time (should trend downward)
3. **Pie chart** — current week breakdown
4. **Heat map** — when autonomous work happens vs user-prompted (time of day)

## Implementation Phases

### Phase 1: Collection Infrastructure
- [ ] Create token_attribution.jsonl format and writer utility
- [ ] Hook into OpenClaw cron execution to log autonomous events
- [ ] Hook into concierge session to log user-prompted events
- [ ] Classify delegated work (user kicked off, system executed)

### Phase 2: Rollup + Obsidian
- [ ] Daily rollup cron (midnight CT)
- [ ] Obsidian template for daily token report
- [ ] Weekly trend calculation

### Phase 3: Visualization
- [ ] Matplotlib graph generators (reuse synthwave style from discord ops)
- [ ] Obsidian embed or image link
- [ ] Discord weekly summary embed

## Definition of Done

Open Rook's journal in Obsidian, see this week's user vs autonomous ratio with trend line. Discord gets weekly summary. Data collection running on all token-consuming operations.
