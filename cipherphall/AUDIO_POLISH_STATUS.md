# Audio Polish - Work Status

**Branch:** `feature/audio-polish`
**Worktree Path:** `/Users/shanefisher/Code/cipherphall-audio`
**Last Updated:** 2026-01-17

---

## Completed Work

### Phase 1: Documentation & Infrastructure ✅

**Created comprehensive documentation:**

1. **`docs/audio-requirements.md`** (436 lines)
   - Complete sound effect specifications for all deck/terminal interactions
   - Priority 1-4 categorization (12 distinct sounds)
   - Volume and timing recommendations
   - Aesthetic guidelines (cyberpunk/Shadowrun theming)
   - Sound sourcing guidelines (CC0/CC-BY licensing)
   - Integration plan overview
   - Testing checklist
   - Future enhancements roadmap

2. **`docs/audio-sourcing-guide.md`** (359 lines)
   - Step-by-step download instructions for CC0 sounds
   - Specific search queries for Freesound.org
   - Direct links to Kenney.nl sound packs
   - Audio editing tools and FFmpeg commands
   - Quality checklist before committing sounds
   - Complete example workflow (Kenney Interface Sounds pack)

3. **`docs/audio-integration-plan.md`** (527 lines)
   - Technical implementation plan for Phase 2
   - Code examples for extending `useDeckSounds` hook
   - Sample playback with fallback to procedural tones
   - DeckContext integration points
   - Keypress sound implementation
   - Backend event integration strategy
   - Settings toggle and volume balancing
   - Testing checklist and gotchas

**Created asset infrastructure:**

4. **`assets/audio/` directory structure**
   ```
   audio/
   ├── deck/       # Terminal interaction sounds
   ├── jobs/       # Run lifecycle sounds
   ├── alerts/     # Warnings and notifications
   ├── ambient/    # Future: ambient loops
   ├── README.md   # Asset standards and integration status
   └── CREDITS.md  # Attribution template
   ```

5. **`assets/audio/README.md`** (55 lines)
   - Directory structure explanation
   - File format standards (OGG, 44.1kHz, normalized to -6dB)
   - Licensing requirements
   - Integration status
   - Instructions for adding new sounds
   - Recommended sources

6. **`assets/audio/CREDITS.md`** (65 lines)
   - Attribution template for CC0/CC-BY sounds
   - Placeholder structure for documenting sources
   - Example attribution format

---

## Current State Analysis

### Existing Audio Implementation

**Hook exists but NOT wired up:**
- `src/app/deck/useDeckSounds.ts` - Fully implemented with procedural Web Audio API tones
- Exported from `src/app/deck/index.ts`
- Defines 12 sound events: jackIn, jackOut, keypress, command, jobQueued, runStarted, iceAlert, checkpoint, runComplete, runFailed, error, notification
- **NOT integrated** into DeckContext or TheDeck component

**Ambient audio precedent:**
- `WorldScene.tsx` has `AmbientAudio` component using Web Audio API
- Demonstrates the game supports audio playback

---

## Next Steps

### Phase 2: Download Sounds (Manual Task)

**Priority 1 - Core Terminal Interactions:**
1. Download Kenney.nl "Interface Sounds" pack (CC0)
   - URL: https://kenney.nl/assets/interface-sounds
   - Select: confirmation beeps, clicks, errors, switches
2. Search Freesound.org for cyberpunk-specific sounds (CC0)
   - Jack-in: "digital connection terminal"
   - Jack-out: "disconnect power down"
   - ICE alert: "alarm digital warning"
3. Organize into `assets/audio/deck/`, `assets/audio/jobs/`, `assets/audio/alerts/`
4. Document in `assets/audio/CREDITS.md`

**Estimated time:** 30-60 minutes (manual download and curation)

### Phase 3: Integrate useDeckSounds Hook (Code Task)

**Goal:** Wire up sounds to play automatically during deck actions.

**Files to modify:**
1. `src/app/deck/useDeckSounds.ts` - Extend for sample playback
2. `src/app/deck/DeckContext.tsx` - Initialize hook, call sounds on actions
3. `src/app/deck/CommandLine.tsx` - Add keypress sounds (optional)
4. Event handlers - Wire up run lifecycle sounds

**Implementation plan:** See `docs/audio-integration-plan.md`

**Estimated time:** 2-3 hours (coding + testing)

### Phase 4: Polish & Settings (Code Task)

1. Add sound toggle setting (localStorage + UI)
2. Playtest and balance volumes
3. Add master volume slider (optional)
4. Testing checklist completion

**Estimated time:** 1-2 hours

---

## Sound Inventory (To Be Downloaded)

### Priority 1: Core Terminal (Essential)
- [ ] `deck/jack-in.ogg` - Cyberdeck connection
- [ ] `deck/jack-out.ogg` - Cyberdeck disconnection
- [ ] `deck/keypress-01.ogg` - Typing variation 1
- [ ] `deck/keypress-02.ogg` - Typing variation 2
- [ ] `deck/keypress-03.ogg` - Typing variation 3
- [ ] `deck/command-confirm.ogg` - Command executed

### Priority 2: Job Lifecycle (Important)
- [ ] `jobs/job-queued.ogg` - Work unit added to queue
- [ ] `jobs/run-started.ogg` - Agent run begins
- [ ] `jobs/run-complete.ogg` - Successful extraction
- [ ] `jobs/run-failed.ogg` - Flatline/failure

### Priority 3: Alerts (Important)
- [ ] `alerts/ice-alert.ogg` - ICE encounter alarm
- [ ] `alerts/error.ogg` - System error/glitch
- [ ] `alerts/notification.ogg` - Comm feed ping
- [ ] `alerts/checkpoint.ogg` - Data cache saved

### Priority 4: Ambient (Future)
- [ ] `ambient/matrix-hum.ogg` - Background loop (low priority)

**Total:** 14 sounds (10 essential, 4 future)

---

## Technical Notes

### Current Hook Capabilities
- ✅ Procedural tone generation via Web Audio API
- ✅ Multi-tone sequences (e.g., jackIn plays 2 tones)
- ✅ Pitch ramping (frequency sweeps)
- ✅ Gain/volume control per sound
- ✅ Enable/disable toggle
- ❌ Audio sample playback (needs implementation)
- ❌ Sample caching/preloading (needs implementation)

### Integration Points Identified
| Action | File | Function | Sound to Play |
|--------|------|----------|---------------|
| Jack in | DeckContext.tsx | `jackIn()` | `sounds.jackIn()` |
| Jack out | DeckContext.tsx | `jackOut()` | `sounds.jackOut()` |
| Command executed | DeckContext.tsx | `handleCommand()` | `sounds.command()` |
| Invalid command | DeckContext.tsx | `handleCommand()` | `sounds.error()` |
| Job queued | DeckContext.tsx | `slotJob()` | `sounds.jobQueued()` |
| Run started | Backend event | Event listener | `sounds.runStarted()` |
| Run complete | Backend event | Event listener | `sounds.runComplete()` |
| Run failed | Backend event | Event listener | `sounds.runFailed()` |
| Keypress | CommandLine.tsx | `onKeyDown` | `sounds.keypress()` |

---

## Resources

**Documentation:**
- See `docs/audio-requirements.md` for full specifications
- See `docs/audio-sourcing-guide.md` for download instructions
- See `docs/audio-integration-plan.md` for code implementation

**Sound Sources (CC0):**
- Kenney.nl: https://kenney.nl/assets?q=audio
- Freesound.org: https://freesound.org/ (filter CC0)
- OpenGameArt.org: https://opengameart.org/art-search-advanced?field_art_type_tid%5B%5D=13

**Tools:**
- Audacity (audio editing): https://www.audacityteam.org/
- FFmpeg (command-line conversion): `brew install ffmpeg`

---

## Recommendations for Next Session

### Option A: Continue in This Worktree (Audio Download)
1. Download Priority 1 sounds (10-15 samples) from Kenney.nl
2. Preview and select best candidates
3. Organize into `assets/audio/` subdirectories
4. Document in `CREDITS.md`
5. Test sounds in audio player
6. Commit sounds to `feature/audio-polish` branch

### Option B: Merge Documentation, Continue Later
1. Merge current `feature/audio-polish` branch to main (docs + structure)
2. Download sounds manually later (not blocking other work)
3. Create new branch for Phase 3 (sound integration) when ready

### Option C: Parallel Work (Different Feature)
1. Leave this worktree as-is (documentation complete)
2. Main repo can continue other features
3. Return to audio work when ready to download/integrate

---

## Deliverables Summary

**Committed to `feature/audio-polish` branch:**
- ✅ 3 comprehensive documentation files (1,322 lines total)
- ✅ Asset directory structure
- ✅ README and attribution template
- ✅ Clear next steps and implementation plan

**Ready for:**
- Manual sound download and curation (Phase 2)
- Code integration (Phase 3)
- Merge to main (documentation is valuable even without sounds)

**Blockers:**
- None - documentation is complete and ready for use
- Sound download is manual task (not code-blocking)

---

**Status:** Phase 1 Complete ✅
**Next:** Phase 2 (Sound Download) or merge docs to main
**Branch Ready to Merge:** Yes (docs provide value immediately)
