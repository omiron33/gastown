# Questline Design Interview (Working Notes)

Purpose: capture design decisions made in conversation so implementation agents understand intent and tone, not just the final template fields.

Last updated: 2026-01-13

---

## Session 1 — Onboarding Arc + Q001 (Clear)

### Tone / genre
- Neuromancer / Shadowrun baseline.
- High fantasy + tech combined (magic described as protocols; protocols feel like rituals).

### Player start
- The player wakes up unknown.

### Onboarding arc goal
- Chain: Clear → Collect → Retrieve.
- The final element of the onboarding arc is that the player has basic access to core systems and can begin exploring freely.

### Q001 “Clear” key decisions
- Location: must involve entering an interior.
- Jack-in interior: Ops.
- Jack-in device: standing terminal.
- Ether representation: physically represented; player appears as a digital avatar rather than their human body.
- Ether avatar: glyph-wrapped silhouette.
- Resolution: combat.
- Primary failure mode: Trace reaches 100% (not HP).
- Risk tier controls real difficulty knobs:
  - enemy count
  - enemy aggression
  - trace meter speed
  - time limit
- Fail-forward path: alternate lead opens; mandatory recovery branch.
  - Alternate lead: cleansing ritual in the Clinic.
  - Source: unknown whisper contact.
- Success reward flavor: a sigil/program.
  - Sigil theme: Quieting.
  - Mechanic concept: convert trace spikes into mana (mana is spent for a powerful “spell-protocol” effect).
- Rook thesis line: “Magic’s just a protocol you don’t understand yet. Treat it with respect.”

### Open questions
- Exact mana usage for Quieting sigil (shield vs cast vs finisher vs movement).
- Exact tuning values (time limit direction vs difficulty) should be confirmed in playtests.

---

## Session 2 — Q002 (Collect) + Q003 (Retrieve) Anchors

### Q002 “Collect” key decisions
- What is being collected: data shards.
- Primary location: Clinic interior.
- Quest-giver: Dr. Lira Voss.
- Core loop: scan → locate → pickup (clean, teachable).
- Branching: “taint” accumulates and affects Q003 (carry-over consequence).

### Q003 “Retrieve” key decisions
- Token type: access token.
- Location: Ether vault (Ops).
- Antagonist pressure: corp presence / Vale shadow (not necessarily a boss, but a watcher).
- Onboarding completion unlocks:
  - agent runs
  - class selection
  - district gate travel
  - inventory/loadout becomes meaningful

---

## Session 3 — Presentation Ownership (Whisper vs Contacts)

### Whisper contact truth
- The whisper contact is an Ether entity (not a human).
- It asks for a promise (a debt) in exchange for help.

### Lira’s stance
- Lira is aware of the whisper and warns the player not to trust it.
- “Taint” definition: residue from Ether contact that makes you easier to trace (and feels like a curse).

### Corp shadow (Vale)
- During onboarding, Vale remains anonymous telemetry (no direct personal appearance).

### Streetdeck + class selection order
- Q003 does not grant the Streetdeck outright.
- Q003 grants permission/eligibility + enough creds; the player must still buy the Streetdeck.
- Class selection is presented by the whisper contact (in-Ether), not by Rook or Lira.

---

## Session 4 — Whisper Entity Definition

### Identity
- Name: `NULL`
- Nature: Ether entity (not human)

### Voice
- Speaking style: short imperative lines (“Promise.” “Choose.” “Pay.”)

### The price
- Promise demanded: “Spare a watcher.” (mercy debt; shapes corp arc later)

### Class bias
- Neutral presenter (offers class shapes without obvious favoritism)

---

## Session 5 — Class Pitch Set (NULL)

### Presentation choice
- Base pitch set: “Street ops” tone (Shadowrun-leaning).
- Do not append an explicit “promise fragment echo” to each pitch.
- Player-facing class labels remain: Decker / Fixer / Architect.

### Pitch lines (NULL voice; imperative)
- Decker:
  - “Breach. Extract. Vanish.”
  - “Trace is a leash. Cut it.”
- Fixer:
  - “Know who pays.”
  - “Never fight for free.”
- Architect:
  - “Own the grid.”
  - “Turn terrain into weapon.”

---

## Session 6 — Class Mechanics + Starter Skills

### Class mechanic identities
- Decker: burst extraction + stealth/veil.
- Fixer: rewards economy + smuggling loadouts.
- Architect: constructs + defensive play.

### Streetdeck relationship
- Classes influence Streetdeck via a mix of unique program types, unique modules/slot effects, and unique vendor/contact access (all-of-the-above).

### Starter skills (first unlock after Q003 class choice)
These are the “first taste” abilities; names are stable and can be adjusted for balance later.

- Decker — `Veil Protocol`
  - Concept: short-duration stealth window in the Ether; reduces trace visibility and enables cleaner extraction repositioning.
  - Why: directly reinforces “Breach. Extract. Vanish.” and makes burst extraction safer.

- Fixer — `Smuggler Slot`
  - Concept: unlock a temporary extra loadout slot / hot-swap pocket; enables carrying one additional tool/program into runs.
  - Why: makes inventory/loadout immediately meaningful and supports economy/logistics play.

- Architect — `Aegis Construct`
  - Concept: summon a defensive construct that draws pressure/aggro and mitigates incoming trace spikes for a short window.
  - Why: embodies defensive play and introduces construct gameplay early.

---

## Session 7 — Act 2 Entry (Post-Onboarding)

### Structure choice
- First post-onboarding quest is a shared contract with class-specific solutions.

### Inciting problem
- A high-value job appears; each class can approach it differently (stealth/burst, economy/loadout, constructs/defense).

### Quest giver
- Mission Board terminal (diegetic job board), not an NPC.

### Success unlock
- First class deck/module upgrade (class-specific, unlocking a new capability).

### Promise payoff timing
- “Spare a watcher” pays off immediately in the first Act 2 quest (hidden door/route is available if the promise was honored).

### Tone
- Keep fantasy subtle; corporate language reads like magic, but the world stays grounded.

### Act 2 Contract 001 (details)
- Archetype: sabotage.
- Structure: physical prep → Ether execution → physical exfil.
- Mission Board style: cold contract text (corp-ish).
- High value: rewards include a universal class-synergistic module upgrade.
- Promise payoff (“Spare a watcher”): unlocks a hidden Ether room containing the module, effectively reducing difficulty/time pressure.

Additional constraints chosen:
- Physical prep requires a Vendor stop (acquire a kit) before the hub Anchor housing can be opened.
- Ether disable is done via a planted logic bomb and a timed escape.
- Exfil includes a simultaneous multi-sentry fight (wave) before exit is allowed.
- Vendor kit in-world name: “Breaker bundle”.
- Exfil wave framing: last-stand arena at the exit door.
