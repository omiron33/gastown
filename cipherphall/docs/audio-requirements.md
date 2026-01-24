# Audio Requirements for Cipherphall

**Status:** Draft
**Created:** 2026-01-17
**Last Updated:** 2026-01-17

## Overview

This document outlines the sound effect requirements for Cipherphall's cyberdeck/terminal system. The game currently uses procedurally-generated Web Audio API tones via `useDeckSounds`, but would benefit from professionally-crafted CC0 audio samples for a more polished, Shadowrun-inspired cyberpunk aesthetic.

## Current State

### Existing Implementation

The `useDeckSounds` hook (`src/app/deck/useDeckSounds.ts`) provides procedural audio for the following events:

- **jackIn** - Connection to the Matrix (synth whoosh + static)
- **jackOut** - Disconnection (reverse whoosh)
- **keypress** - Mechanical click feedback
- **command** - Command execution confirmation
- **jobQueued** - Job added to queue
- **runStarted** - Agent run begins
- **iceAlert** - ICE encounter alarm
- **checkpoint** - Data cache/checkpoint save
- **runComplete** - Successful extraction
- **runFailed** - Flatline/failure
- **error** - Error/glitch sound
- **notification** - Subtle ping for alerts

### Integration Status

**NOT YET WIRED UP**: The `useDeckSounds` hook is defined and exported from `src/app/deck/index.ts`, but is not currently integrated into the DeckContext or TheDeck component. The hook needs to be:

1. Imported into `DeckContext.tsx`
2. Initialized in the `DeckProvider`
3. Called at appropriate action points (jackIn, jackOut, command execution, etc.)
4. Optionally passed through context for use in child components

### Ambient Audio

The game already has an `AmbientAudio` component in `WorldScene.tsx` (lines 1522-1532) that uses Web Audio API for procedural ambient sound. This demonstrates the game supports audio playback.

## Sound Requirements

### Priority 1: Core Terminal Interactions

These are the most critical for user feedback and immersion:

#### Jack In (Terminal Open)
- **Description:** Cyberdeck neural connection establishing - data burst, synth ramp-up, electric hum
- **Reference:** Shadowrun Returns jack-in, Deus Ex terminal access, Matrix digital connection
- **Duration:** 300-800ms
- **Volume:** Medium-high (0.15-0.2 gain)
- **Characteristics:**
  - Rising pitch sweep (200Hz → 800Hz)
  - Electronic/digital texture
  - Slight reverb tail
  - Satisfying "lock-in" click at end

#### Jack Out (Terminal Close)
- **Description:** Neural link severing, power-down sequence, reverse data burst
- **Reference:** Opposite of jack-in, clean disconnection
- **Duration:** 300-600ms
- **Volume:** Medium (0.12-0.15 gain)
- **Characteristics:**
  - Falling pitch sweep (800Hz → 200Hz)
  - Slight static crackle
  - Fade out smoothly

#### Keypress/Typing
- **Description:** Mechanical keyboard click, cyberdeck key response
- **Reference:** Mechanical keyboard switches (Cherry MX Blue), retro computer terminals
- **Duration:** 20-40ms
- **Volume:** Low (0.03-0.05 gain)
- **Characteristics:**
  - Sharp transient
  - Slight metallic resonance
  - Variation pack (3-5 samples) to avoid repetition fatigue

#### Command Execution
- **Description:** Confirmation beep, command accepted and processing
- **Reference:** Terminal command confirmation, system acknowledgment
- **Duration:** 80-120ms
- **Volume:** Medium-low (0.08-0.12 gain)
- **Characteristics:**
  - Two-tone chirp (880Hz → 1100Hz)
  - Clean sine/triangle wave feel
  - Professional "affirmative" tone

### Priority 2: Job/Run Lifecycle

#### Job Queued
- **Description:** Work unit added to queue, low-key confirmation
- **Duration:** 100-150ms
- **Volume:** Medium-low (0.1-0.12 gain)
- **Characteristics:**
  - Single low tone (440Hz)
  - Warm, non-intrusive

#### Run Started (Agent Launched)
- **Description:** Digital ignition, runner deployment, system activation
- **Reference:** Spacecraft launch sequence, program initialization
- **Duration:** 200-400ms
- **Volume:** Medium (0.1-0.15 gain)
- **Characteristics:**
  - Ascending three-note sequence (330Hz → 440Hz → 550Hz)
  - Energetic but professional
  - Slight whoosh/ignition feel

#### Run Complete (Success)
- **Description:** Victory chime, successful extraction, payday
- **Reference:** Mission success, XP gain, loot acquired
- **Duration:** 300-500ms
- **Volume:** Medium (0.1-0.15 gain)
- **Characteristics:**
  - Ascending major triad (C-E-G or similar)
  - Bright, satisfying
  - Optional subtle coin/credit jingle

#### Run Failed (Flatline)
- **Description:** Failure tone, runner flatlined, mission abort
- **Reference:** Game over, critical failure, medical flatline
- **Duration:** 300-600ms
- **Volume:** Medium (0.12-0.18 gain)
- **Characteristics:**
  - Descending pitch (220Hz → 55Hz)
  - Ominous, heavy
  - Slight distortion/static at end

### Priority 3: Alerts & Special Events

#### ICE Alert (Intrusion Countermeasure Electronics)
- **Description:** Alarm, security alert, danger warning
- **Reference:** Shadowrun ICE encounters, security breach alarm
- **Duration:** 300-500ms (3 pulses)
- **Volume:** Medium-high (0.15-0.18 gain)
- **Characteristics:**
  - Alternating two-tone alarm (800Hz ↔ 600Hz)
  - Urgent, attention-grabbing
  - Slight static/glitch texture

#### Checkpoint/Cache Saved
- **Description:** Data cached, progress saved, checkpoint stored
- **Reference:** Save game confirmation, data backup complete
- **Duration:** 100-200ms
- **Volume:** Low-medium (0.06-0.1 gain)
- **Characteristics:**
  - Soft two-tone chirp (660Hz → 880Hz)
  - Reassuring, subtle
  - Non-intrusive

#### Error/Glitch
- **Description:** System error, corrupted data, command failed
- **Reference:** Terminal error beep, system malfunction
- **Duration:** 150-250ms
- **Volume:** Medium (0.1-0.12 gain)
- **Characteristics:**
  - Static burst, digital glitch
  - Harsh but not painful
  - Low frequency component (150Hz)

#### Notification/Comm Feed
- **Description:** New message, alert, comm system ping
- **Reference:** IM notification, radio chirp, comm badge
- **Duration:** 60-100ms
- **Volume:** Low (0.06-0.08 gain)
- **Characteristics:**
  - High frequency ping (1320Hz)
  - Clean, professional
  - Easily distinguishable from other sounds

### Priority 4: Ambient & Looping (Future)

These are lower priority but would enhance immersion:

- **Matrix Hum** - Low-frequency ambient loop for when jacked in
- **Data Stream** - Subtle data flow sound for active runs
- **Background Terminal Noise** - Soft electronic hum/static

## Sound Sourcing Guidelines

### License Requirements

**ALL SOUNDS MUST BE CC0 (Public Domain) or have explicit commercial use permission.**

Acceptable licenses:
- CC0 (Public Domain Dedication)
- CC-BY (with attribution in credits)
- OpenGameArt.org licenses allowing commercial use

**NOT ACCEPTABLE:**
- Copyrighted samples
- CC-NC (non-commercial)
- Royalty-free libraries requiring per-project licensing

### Recommended Sources

#### 1. Kenney.nl - Interface Sounds
- **URL:** https://kenney.nl/assets?q=audio
- **Packs:**
  - "Interface Sounds" - UI clicks, beeps, confirmations
  - "Digital Audio" - Electronic/cyberpunk sounds
  - "Sci-Fi Sounds" - Futuristic effects
- **License:** CC0
- **Quality:** Professional, clean, well-organized
- **Priority:** HIGH - Start here first

#### 2. Freesound.org
- **URL:** https://freesound.org/
- **Search Strategy:**
  - Use filters: License = "Creative Commons 0" or "Public Domain"
  - Keywords: "cyberpunk", "terminal", "beep", "interface", "sci-fi", "digital"
  - Sort by: Downloads or Rating
- **License:** Filter for CC0/PD
- **Quality:** Varies - preview before downloading
- **Priority:** MEDIUM - Good variety but requires curation

#### 3. OpenGameArt.org
- **URL:** https://opengameart.org/art-search-advanced?keys=&field_art_type_tid%5B%5D=13
- **Search:** Audio → Sound Effects → Sci-Fi
- **License:** Filter for CC0 or CC-BY
- **Quality:** Community-contributed, variable quality
- **Priority:** MEDIUM - Good for specialized sounds

#### 4. BBC Sound Effects Archive
- **URL:** https://sound-effects.bbcrewind.co.uk/
- **License:** RemArc License (free for personal, educational, research & non-commercial use)
- **Quality:** Professional BBC recordings
- **Priority:** LOW - Licensing unclear for commercial game, use as reference only

### Sound Specifications

**Technical Requirements:**

- **Format:** WAV or OGG (WAV preferred for editing, OGG for final assets)
- **Sample Rate:** 44.1kHz or 48kHz
- **Bit Depth:** 16-bit minimum
- **Channels:** Mono preferred (smaller file size), stereo acceptable
- **Duration:** See individual sound requirements above
- **Normalization:** Peak normalize to -3dB to -6dB (avoid clipping, leave headroom)

**Aesthetic Guidelines:**

- **Genre:** Cyberpunk, Shadowrun, retrofuturistic
- **Era:** 1990s-2000s cyberpunk + modern digital sound design
- **Mood:** Professional, utilitarian, slightly gritty
- **Avoid:**
  - Overly polished/corporate sounds (unless for ICE/corp systems)
  - Fantasy/magic sounds
  - Cartoony/whimsical sounds
  - Low-quality/distorted recordings

## Integration Plan

### Phase 1: Download & Organize (Current Task)

1. **Create directory structure:**
   ```
   assets/audio/
   ├── deck/              # Cyberdeck/terminal sounds
   │   ├── jack-in.ogg
   │   ├── jack-out.ogg
   │   ├── keypress-01.ogg
   │   ├── keypress-02.ogg
   │   ├── keypress-03.ogg
   │   ├── command.ogg
   │   ├── ...
   ├── jobs/              # Job/run lifecycle sounds
   │   ├── job-queued.ogg
   │   ├── run-started.ogg
   │   ├── run-complete.ogg
   │   ├── run-failed.ogg
   ├── alerts/            # Alerts and warnings
   │   ├── ice-alert.ogg
   │   ├── error.ogg
   │   ├── notification.ogg
   └── ambient/           # Future: ambient loops
       └── (future)
   ```

2. **Download Priority 1 sounds from Kenney.nl and Freesound**
3. **Document attribution in `assets/audio/CREDITS.md`**

### Phase 2: Wire Up useDeckSounds Hook

**Goal:** Integrate the existing `useDeckSounds` hook into DeckContext so sounds play automatically.

**Files to modify:**
- `src/app/deck/DeckContext.tsx`
- `src/app/deck/useDeckSounds.ts` (extend to support sample playback)

**Implementation approach:**

1. **Extend `useDeckSounds` to support audio samples:**
   ```typescript
   // Add sample-based playback alongside procedural
   interface AudioSample {
     path: string;
     fallbackTone: SoundConfig;
   }

   const SOUND_SAMPLES: Partial<Record<DeckSoundType, AudioSample>> = {
     jackIn: {
       path: "/assets/audio/deck/jack-in.ogg",
       fallbackTone: { ... } // Keep procedural as fallback
     },
     // ...
   };
   ```

2. **Import and initialize in DeckContext:**
   ```typescript
   // In DeckProvider
   const { sounds, playSound } = useDeckSounds(true);

   // Call sounds at appropriate points:
   // - sounds.jackIn() when JACK_IN action dispatched
   // - sounds.jackOut() when JACK_OUT action dispatched
   // - sounds.command() when command executed
   // etc.
   ```

3. **Add sound toggle to settings (future):**
   - Allow users to enable/disable sound effects
   - Store preference in localStorage
   - Pass `enabled` prop to `useDeckSounds(enabled)`

### Phase 3: Comm Feed Integration

**Goal:** Add notification sounds to the Comm Feed / Street Feed system.

**Files:**
- Check for Comm Feed component (likely in `src/app/ops/` or `src/app/screens/`)
- Use `useDeckSounds()` and call `sounds.notification()` on new message

### Phase 4: Volume Balancing & Polish

- Test all sounds in-game for volume consistency
- Adjust gain values in `useDeckSounds` config
- Add subtle audio ducking (fade background when alerts play)
- Consider adding user-configurable master volume slider

## Volume & Timing Recommendations

### Volume Guidelines (Web Audio API Gain)

| Sound Type | Gain Range | Rationale |
|------------|------------|-----------|
| Keypress | 0.03-0.05 | Very subtle, frequent sound - must not be fatiguing |
| Notification | 0.06-0.08 | Gentle alert, non-intrusive |
| Command | 0.08-0.12 | Confirmation feedback, noticeable but polite |
| Jack In/Out | 0.12-0.18 | Important transition, deserves presence |
| Job Events | 0.1-0.15 | Medium importance, occasional |
| Alerts/Errors | 0.15-0.2 | High priority, attention-grabbing |

### Timing Considerations

- **Keypress:** Play on keydown (not keyup) for immediate feedback
- **Command:** Play after validation, before execution (feels responsive)
- **Jack In/Out:** Play at start of transition, before state change completes
- **Run Events:** Play immediately when backend event received
- **Alerts:** Can interrupt or layer over other sounds (use gain reduction if layering)

### Anti-Fatigue Strategies

- **Keypress variation:** Rotate through 3-5 samples to reduce repetition
- **Volume randomization:** ±5% gain variance on repeated sounds
- **Pitch variation:** Subtle pitch shift (±50 cents) on repetitive sounds
- **Cooldown:** Limit high-priority sounds to once per second max

## Testing Checklist

Before finalizing audio implementation:

- [ ] All sounds play at appropriate times
- [ ] Volume levels are balanced (no jarring loud sounds)
- [ ] Sounds are distinguishable from each other
- [ ] Keypress sounds don't cause fatigue during extended typing
- [ ] Sounds work in both dev and production builds
- [ ] Audio files are properly bundled with Tauri app
- [ ] Fallback behavior works if audio files fail to load
- [ ] Sound toggle setting (if implemented) works correctly
- [ ] No audio crackling/clipping at max volume
- [ ] Sounds enhance (not detract from) immersion

## Future Enhancements

- **Adaptive Audio:** Different sound sets for different Matrix zones (corporate, street, secure)
- **ICE Personalities:** Unique alert sounds for different ICE types
- **Fixer Voices:** Short voice samples for Ms. Claude / Mr. Codex (text-to-speech or actor-recorded)
- **Environmental Audio:** Ambient street noise, Matrix hum, server room sounds
- **Music Stems:** Dynamic music layers that respond to game state (combat, stealth, safe)
- **Positional Audio:** 3D audio for world-space terminals and NPCs

## Attribution

All sounds sourced must be documented in `assets/audio/CREDITS.md` with:

```markdown
# Audio Credits

## Cyberdeck Terminal Sounds

### jack-in.ogg
- **Source:** Kenney.nl - Interface Sounds Pack
- **Author:** Kenney
- **License:** CC0 (Public Domain)
- **URL:** https://kenney.nl/assets/interface-sounds

### keypress-01.ogg, keypress-02.ogg, keypress-03.ogg
- **Source:** Freesound.org
- **Author:** [Username]
- **License:** CC0
- **URL:** [Direct link to sound]
- **Modifications:** Pitch-shifted -2 semitones, normalized to -6dB

[etc...]
```

---

**Next Steps:**

1. Review this document with team/stakeholders
2. Download Priority 1 sounds (10-15 samples) from recommended sources
3. Create `assets/audio/` directory structure
4. Populate `assets/audio/CREDITS.md` with attribution
5. Test sounds in-game with procedural fallback
6. Iterate on volume/timing based on playtesting feedback
7. Wire up `useDeckSounds` to DeckContext (Phase 2)
8. Implement sound toggle setting (Phase 3)
9. Polish and balance (Phase 4)

**Document Owner:** Claude Agent (Worktree: feature/audio-polish)
**Review Date:** TBD
**Status:** Ready for sound sourcing
