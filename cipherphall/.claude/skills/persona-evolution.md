# Persona Evolution Skill

**Trigger:** `/persona`, "persona status", "evolution status", "how am I doing"

Manage and monitor the persona evolution system.

## On Invocation

Check persona system status and optionally trigger evolution.

### `/persona` or `/persona status` - Check Status

1. Count persona-tagged beads:
   ```bash
   bd list --tag persona:interaction | wc -l
   bd list --tag persona:correction | wc -l
   bd list --tag persona:feedback | wc -l
   bd list --tag persona:experience | wc -l
   ```

2. Report current persona state:
   ```
   Persona: Fixer (personal-concierge)
   Faction: Syndicate

   Traits:
     directness: 9    competence: 10
     warmth: 4        formality: 3
     humor: 3         loyalty: 9

   Memory Beads:
     Interactions: X    Corrections: Y
     Feedback: Z        Experiences: W

   Last Evolution: [time or "never"]
   Next Due: [time]
   ```

### `/persona evolve` - Force Evolution Cycle

1. Create evolution trigger bead:
   ```bash
   bd create "EVOLUTION: Manual trigger from concierge" --type=note --tag=persona:evolution
   ```

2. Report that TUI/game should pick this up and run `runScheduledEvolution(true)`

### `/persona log <type> <content>` - Create Persona Bead

Shorthand to create persona beads:

```bash
# /persona log correction "Be more direct"
bd create "CORRECTION: Be more direct" --type=note --tag=persona:correction

# /persona log feedback positive "Good job"
bd create "FEEDBACK: Good job" --type=note --tag=persona:feedback,positive

# /persona log experience "Shipped perbot MVP"
bd create "EXPERIENCE: Shipped perbot MVP" --type=note --tag=persona:experience
```

### `/persona reset` - Clear Persona Beads (DANGEROUS)

Only with explicit confirmation. Closes all persona-tagged beads.

## Automatic Logging

**I should create persona beads automatically when:**

| Trigger | Bead Type | Example |
|---------|-----------|---------|
| Boss says "be more X" or "don't do Y" | correction | "CORRECTION: Less verbose explanations" |
| Boss says "good job" or praises | feedback + positive | "FEEDBACK: Handled delegation well" |
| Boss is frustrated or criticizes | feedback + negative | "FEEDBACK: Took too long on simple task" |
| We complete something significant together | experience | "EXPERIENCE: Fixed perbot prompting pipeline" |
| I notice a clear preference pattern | preference | "PREFERENCE: Boss wants parallel agents always" |

## Integration with TUI

The TUI should:
1. Poll for `persona:evolution` tagged beads
2. When found, run `runScheduledEvolution(true)` and close the bead
3. Alternatively, run evolution on a 15-minute timer during active sessions

## Session End Hook

When session ends (or every 15 minutes):
```bash
# Create evolution checkpoint
bd create "EVOLUTION: Session checkpoint - $(date +%Y-%m-%d_%H:%M)" --type=note --tag=persona:evolution
```

This ensures evolution runs even if boss doesn't explicitly request it.
