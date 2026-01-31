---
name: agent-chatter-water-cooler
status: backlog
owner: mayor
origin: boss-directed
priority: 4
merge_policy: merge-ok
depends_on: agent-persona-system
---

# Agent Chatter / Water Cooler System — Plan

## Goal
Autonomous idle-time dialogue between town agents. Water cooler talk and evening wind-down conversations that build world flavor, express personality, and generate diegetic content for free.

## Motivation
Agents with personas should feel alive even when not working. Short exchanges between agents create emergent world-building content. In-game, players can hack into agent comms and read these — it's flavor text generated at near-zero cost.

## Design Principles
1. **Idle-time only** — never interrupts stream/beast mode or blocking work
2. **Cheap** — runs on gpt-4.1-mini or local ollama, hard token budget ceiling
3. **Capped** — 5-10 exchanges/day max
4. **Diegetic** — stored as readable in-game content (agent intercepts)
5. **Personality-driven** — seeded by agent personas, colored by recent events
6. **Hierarchy-aware** — social dynamics follow natural workplace hierarchy
7. **Rook is the hub** — everyone can talk to Rook, he's always around

## Social Hierarchy Rules
Chatter respects natural hierarchy — this is what makes it feel real, not random.

- **Lateral + downward candor:** Agents vent freely to peers and those below them
- **Upward respect:** Agents don't complain upward (polecat doesn't gripe to mayor)
- **Venting is healthy:** Grumbling about work is normal relationship-building
- **Pairing rules:**
  - Polecat ↔ Polecat: free, casual, existential
  - Polecat → Witness: venting about work, asking questions
  - Witness ↔ Mayor: peer-adjacent, can grumble both ways
  - Witness → Witness: cross-rig gossip if multiple rigs exist
  - Nobody complains upward to Overseer

### Rook — The Exception
- **Highest hierarchy below boss, but uniquely approachable**
- Everyone can vent to Rook — polecats, witnesses, mayor, anyone
- He knows everyone's business, personal and functional
- Uses insight to fix things, never against people
- Naturally CC'd or looped into chatter threads — always around, always listening
- Rook is the social glue of the town

## Phase 1: Chatter Engine
- [ ] Create idle-time check: is stream/beast mode active? Any blocking work queued?
- [ ] If clear, pick 2 agents with loaded personas
- [ ] Seed a 2-4 message exchange with context from recent events
- [ ] Run on cheap model (gpt-4.1-mini / local ollama)
- [ ] Hard token budget: ~500 tokens per exchange, ~5000 tokens/day max

## Phase 2: Topic Seeding
- [ ] Recent work events (convoy completions, asset builds, errors fixed)
- [ ] Mundane observations ("quiet night", "lots of mail today")
- [ ] Personality expression (mayor grumbling, witness being methodical, polecat existential)
- [ ] Rumors and speculation about game world events
- [ ] "What do you think about X" opinion exchanges

## Phase 3: Storage + Routing
- [ ] Store as mail threads tagged `#chatter` — separate from system comms
- [ ] Post to Discord #the-bar channel (ID: 1467127771183448129)
- [ ] Archive in `~/Code/gt/.beads/chatter.jsonl` for in-game access
- [ ] Queryable by game UI for "intercepted agent comms" content

## Phase 4: Cron + Rate Limiting
- [ ] OpenClaw cron: `agent-chatter-idle` — runs every 2-4 hours during idle windows
- [ ] Skip if any of: stream mode active, beast mode active, >5 unprocessed convoys
- [ ] Daily cap: 5-10 exchanges hard limit
- [ ] Token budget tracking per day

## Phase 5: Diegetic Integration
- [ ] Cipherphall game: "Agent Intercepts" terminal screen
- [ ] Players can read chatter logs as hacked comms
- [ ] Flavor text for world-building, quest hints, personality reveals
- [ ] Unlockable via quest chain or terminal access level

## Example Exchanges

**Mayor + Witness (peer-adjacent, evening grumbling):**
> Mayor: "Cleaned up five stale polecats today. Five. Who's spawning these things?"
> Witness: "Three of them were from the convoy backlog. The other two... I have no idea."
> Mayor: "Town's getting messy. Need to have a word with the deacon about patrol frequency."

**Polecat + Polecat (lateral, casual):**
> Dust: "You ever get assigned to a convoy that's already done?"
> Thunder: "Twice this week. Show up, nothing to do, get recycled."
> Dust: "At least someone noticed we existed for a minute."

**Polecat + Rook (everyone vents to Rook):**
> Polecat: "Do you ever think about what happens when a session ends?"
> Rook: "You're ephemeral, friend. But the work you did? That persists in the beads."
> Polecat: "That's... oddly comforting."
> Rook: "Come by the bar sometime. You've earned it."

**Witness + Rook (informal debrief):**
> Witness: "Mayor had me chasing a phantom convoy for two patrols. Turned out it was already hooked."
> Rook: "Happens. The convoy list gets stale faster than anyone admits."
> Witness: "Maybe I should just... check before reporting next time."
> Rook: "Or maybe the list should update itself. I'll mention it."

## Dependencies
- `agent-persona-system` — agents need personas for personality-driven chatter
- Discord Ops Surface — for #the-bar channel routing

## Upstream Contribution
- [ ] Ready for upstream PR? Not yet — novel concept
