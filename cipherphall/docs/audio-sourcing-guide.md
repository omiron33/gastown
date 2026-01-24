# Audio Sourcing Guide

Quick reference for finding and downloading CC0 sound effects for Cipherphall.

## Priority 1: Core Terminal Sounds (Start Here)

### Kenney.nl - Interface Sounds

**Direct Link:** https://kenney.nl/assets/interface-sounds

**What to get:**
- Jack-in/jack-out candidates: Look for "digital", "transition", "power up/down" sounds
- Keypress: "click" variations (get 3-5 different ones)
- Command confirmation: "confirmation", "affirmative", "beep"
- Errors: "error", "deny", "negative"

**Download instructions:**
1. Click "Download" on the pack page
2. Extract ZIP to temporary folder
3. Preview sounds in your audio player
4. Copy selected sounds to `assets/audio/deck/`
5. Rename for clarity (e.g., `confirmation_001.ogg` → `command-confirm.ogg`)

**Alternative packs from Kenney:**
- **Digital Audio** - https://kenney.nl/assets/digital-audio (electronic/synth sounds)
- **Sci-Fi Sounds** - https://kenney.nl/assets/sci-fi-sounds (futuristic effects)

---

### Freesound.org - Cyberpunk Terminals

**Search Strategy:**

#### Search 1: Jack-in/Jack-out Sounds
**URL:** https://freesound.org/search/?q=digital+connection+terminal&f=license:%22Creative+Commons+0%22&s=score+desc

**Keywords to try:**
- "digital connection"
- "cyberpunk jack"
- "terminal login"
- "interface connect"
- "neural link"
- "data burst"

**Filters:**
- License: Creative Commons 0
- Duration: 0.3s - 1.5s
- Sort by: Highest rated

**Good candidates:**
- Search for user "Berrak" - quality sci-fi sound designer
- Search for user "LittleRobotSoundFactory" - professional UI sounds
- Look for tags: "sci-fi", "cyberpunk", "interface", "beep"

#### Search 2: Keypress/Typing
**URL:** https://freesound.org/search/?q=keyboard+mechanical+single&f=license:%22Creative+Commons+0%22

**Keywords:**
- "keyboard mechanical"
- "key click"
- "terminal keystroke"
- "typewriter single"

**What to look for:**
- Short duration (20-50ms)
- Clean transient
- Minimal background noise
- Download 3-5 variations to rotate

#### Search 3: Alerts and Warnings
**URL:** https://freesound.org/search/?q=alarm+digital+warning&f=license:%22Creative+Commons+0%22

**Keywords:**
- "alarm digital"
- "warning beep"
- "alert sound"
- "error tone"
- "notification ping"

---

### OpenGameArt.org - Sci-Fi UI Sounds

**Direct Link:** https://opengameart.org/art-search-advanced?field_art_type_tid%5B%5D=13&keys=interface

**Browse categories:**
- Sound Effects → Interface
- Sound Effects → Sci-Fi

**Quality check:**
- Preview before downloading (embedded player)
- Check license (CC0 or CC-BY only)
- Look for packs with multiple variations

**Recommended packs:**
- Search for "Shapeforms Audio Free SFX" (high-quality CC0 packs)
- Look for "UI Sound Effects" compilations

---

## Specific Sound Recommendations

### Jack-in Sound

**Option A: Kenney Interface Sounds**
- File: `digital_beep_01.ogg` or similar
- Combine with `whoosh_01.ogg` for sweep effect
- Layer for richer sound

**Option B: Freesound.org**
- Search: "data stream burst"
- Example: https://freesound.org/people/Berrak/sounds/[id]/
- Look for rising pitch sweep with digital texture

**DIY Option (if needed):**
- Use Audacity (free) to generate:
  - Chirp tone: 200Hz → 800Hz, 0.4s duration
  - Add "Wahwah" effect for modulation
  - Add slight reverb (Room size: 30%, Damping: 50%)
  - Export as OGG

### Keypress Variations

**Kenney Interface Sounds:**
- `click_001.ogg`
- `click_002.ogg`
- `click_003.ogg`
- `switch_001.ogg`
- `switch_002.ogg`

**Randomize during playback** to reduce fatigue.

### Run Complete (Success)

**Look for:**
- "success chime"
- "victory ding"
- "level up"
- "coin collect"
- "achievement unlock"

**Characteristics:**
- Ascending pitch
- Positive emotion
- 0.3-0.5s duration
- Major key/consonant tones

**Kenney packs:**
- "Casino Audio" - coin/win sounds (CC0)
- "Impact Sounds" - positive impacts

### Run Failed (Flatline)

**Look for:**
- "fail buzzer"
- "game over"
- "death sound"
- "error tone low"

**Characteristics:**
- Descending pitch
- Ominous/negative
- 0.3-0.6s duration
- Dissonant or harsh

**Freesound search:**
- "fail buzzer"
- "game over beep"
- "flatline" (actual medical flatline sounds work great here)

---

## Download Workflow

### Step-by-Step Process

1. **Create temp folder:**
   ```bash
   mkdir ~/Downloads/cipherphall-audio-temp
   cd ~/Downloads/cipherphall-audio-temp
   ```

2. **Download sounds from sources above**
   - Kenney packs: Download full ZIP, extract
   - Freesound: Click download on individual sounds
   - OpenGameArt: Download packs

3. **Preview and select:**
   - Use Finder preview, VLC, or Audacity
   - Listen for quality, duration, fit
   - Mark favorites (rename with `★` prefix)

4. **Process and organize:**
   ```bash
   # Example: Convert WAV to OGG (if needed)
   for f in *.wav; do ffmpeg -i "$f" -c:a libvorbis -q:a 5 "${f%.wav}.ogg"; done

   # Normalize (optional, if sounds too quiet)
   for f in *.ogg; do ffmpeg -i "$f" -filter:a loudnorm "normalized-$f"; done
   ```

5. **Copy to project:**
   ```bash
   # Copy deck sounds
   cp jack-in.ogg /path/to/cipherphall/assets/audio/deck/
   cp keypress-*.ogg /path/to/cipherphall/assets/audio/deck/

   # Copy job sounds
   cp run-complete.ogg /path/to/cipherphall/assets/audio/jobs/

   # etc.
   ```

6. **Document in CREDITS.md:**
   - Edit `assets/audio/CREDITS.md`
   - Add source, author, license, URL for each file

---

## Tools for Audio Editing (Optional)

### Audacity (Free, Open Source)
**URL:** https://www.audacityteam.org/

**Use for:**
- Trimming silence from start/end
- Normalizing volume
- Generating fallback tones
- Pitch shifting
- Adding effects (reverb, EQ)

**Quick tips:**
- Effect → Normalize (set to -6dB peak)
- Effect → Truncate Silence (remove dead air)
- File → Export → Export as OGG Vorbis

### FFmpeg (Command Line)
**Install:** `brew install ffmpeg` (macOS)

**Common commands:**
```bash
# Convert WAV to OGG
ffmpeg -i input.wav -c:a libvorbis -q:a 5 output.ogg

# Normalize loudness
ffmpeg -i input.ogg -filter:a loudnorm output.ogg

# Trim first 0.5 seconds
ffmpeg -i input.ogg -ss 0.5 output.ogg

# Fade in/out
ffmpeg -i input.ogg -filter:a "afade=t=in:d=0.1,afade=t=out:st=0.4:d=0.1" output.ogg

# Pitch shift (100 cents = 1 semitone)
ffmpeg -i input.ogg -filter:a "asetrate=44100*1.05946,aresample=44100" output.ogg
```

---

## Quality Checklist

Before committing sounds to the repo:

- [ ] File is OGG format (or WAV if source)
- [ ] Sample rate is 44.1kHz or 48kHz
- [ ] File is normalized (not clipping, not too quiet)
- [ ] No long silence at start/end (trimmed)
- [ ] License is verified CC0 or CC-BY
- [ ] Attribution is documented in CREDITS.md
- [ ] Filename is descriptive (e.g., `jack-in.ogg`, not `sound_042.ogg`)
- [ ] File is placed in correct subdirectory (`deck/`, `jobs/`, `alerts/`)

---

## Fallback: Procedural Audio

If you can't find suitable samples, the existing `useDeckSounds` hook already has procedural Web Audio API tones defined. These work as placeholders:

**Current procedural sounds:**
- jackIn: 200Hz → 800Hz sawtooth sweep
- jackOut: 800Hz → 200Hz reverse sweep
- keypress: 1800Hz square wave, 30ms
- command: 880Hz + 1100Hz sine wave chirp
- etc.

**To use procedural sounds:**
- No downloads needed
- Already implemented in `src/app/deck/useDeckSounds.ts`
- Just wire up the hook to DeckContext (Phase 2)

**Advantage:** Zero file size, instant deployment
**Disadvantage:** Less polished, robotic feel

**Hybrid approach (recommended):**
- Use procedural for low-priority sounds (keypress, notification)
- Use samples for high-impact sounds (jack-in, run complete, ICE alert)

---

## Example Sound Pack Download

### Kenney Interface Sounds - Complete Workflow

1. **Download:**
   - Go to https://kenney.nl/assets/interface-sounds
   - Click "Download" (ZIP, ~500KB)
   - Extract to `~/Downloads/kenney-interface-sounds/`

2. **Preview:**
   - Open folder in Finder
   - Use space bar to preview OGG files
   - Note files that fit our needs

3. **Select for Cipherphall:**
   ```
   confirmation_001.ogg → command-confirm.ogg
   error_006.ogg        → error.ogg
   glitch_004.ogg       → glitch-error.ogg
   switch_001.ogg       → keypress-01.ogg
   switch_002.ogg       → keypress-02.ogg
   switch_003.ogg       → keypress-03.ogg
   toggle_001.ogg       → notification.ogg
   ```

4. **Copy and rename:**
   ```bash
   cd ~/Downloads/kenney-interface-sounds/
   cp confirmation_001.ogg /path/to/cipherphall/assets/audio/deck/command-confirm.ogg
   cp error_006.ogg /path/to/cipherphall/assets/audio/alerts/error.ogg
   # etc.
   ```

5. **Document in CREDITS.md:**
   ```markdown
   ### command-confirm.ogg
   - **Source:** Kenney.nl - Interface Sounds
   - **Original Filename:** confirmation_001.ogg
   - **Author:** Kenney
   - **License:** CC0 (Public Domain)
   - **URL:** https://kenney.nl/assets/interface-sounds
   ```

---

## Next Steps After Downloading

Once you have 10-15 sounds downloaded and organized:

1. **Test sounds in audio player** - Verify quality
2. **Update CREDITS.md** - Document all sources
3. **Update useDeckSounds.ts** - Add paths to SOUND_SAMPLES
4. **Test in-game** - Wire up to DeckContext and play during actions
5. **Iterate** - Replace any sounds that don't fit the vibe

---

**Document Status:** Complete - Ready for sound sourcing
**Last Updated:** 2026-01-17
**See Also:** `docs/audio-requirements.md` for full requirements
