# Audio Integration Plan

**Status:** Planning
**Phase:** 2 (after sounds are downloaded)
**Goal:** Wire up `useDeckSounds` hook to play sounds at appropriate times

---

## Current State

- ✅ `useDeckSounds` hook defined in `src/app/deck/useDeckSounds.ts`
- ✅ Hook exported from `src/app/deck/index.ts`
- ✅ Procedural Web Audio API tones configured
- ❌ **NOT integrated** - hook is not called anywhere
- ❌ **NOT wired up** - DeckContext doesn't play sounds on actions

---

## Phase 2: Wire Up Sound Effects

### Step 1: Extend `useDeckSounds` for Sample Playback

**File:** `src/app/deck/useDeckSounds.ts`

**Goal:** Support both procedural tones (fallback) and audio file samples (preferred).

**Changes needed:**

```typescript
// Add interface for sample-based sounds
interface AudioSample {
  path: string;
  fallbackTone?: SoundConfig | SoundConfig[];
}

// Add sample mapping (optional, can still use procedural)
const SOUND_SAMPLES: Partial<Record<DeckSoundType, AudioSample>> = {
  jackIn: {
    path: "/assets/audio/deck/jack-in.ogg",
    fallbackTone: [
      { frequency: 200, duration: 150, type: "sawtooth", gain: 0.15, ramp: true, secondFreq: 800 },
      { frequency: 1200, duration: 100, type: "square", gain: 0.08 },
    ],
  },
  jackOut: {
    path: "/assets/audio/deck/jack-out.ogg",
    fallbackTone: [
      { frequency: 800, duration: 150, type: "sawtooth", gain: 0.12, ramp: true, secondFreq: 200 },
    ],
  },
  keypress: {
    // Rotate through 3 variations
    path: "/assets/audio/deck/keypress-01.ogg", // or implement rotation
    fallbackTone: { frequency: 1800, duration: 30, type: "square", gain: 0.05 },
  },
  command: {
    path: "/assets/audio/deck/command-confirm.ogg",
    fallbackTone: [
      { frequency: 880, duration: 50, type: "sine", gain: 0.1 },
      { frequency: 1100, duration: 50, type: "sine", gain: 0.08 },
    ],
  },
  // ... etc for other sounds
};

// Extend hook with sample playback
export function useDeckSounds(enabled: boolean = true) {
  const audioContextRef = useRef<AudioContext | null>(null);
  const audioBuffersRef = useRef<Map<string, AudioBuffer>>(new Map());

  // Load audio sample (lazy loading)
  const loadSample = useCallback(async (path: string): Promise<AudioBuffer | null> => {
    if (audioBuffersRef.current.has(path)) {
      return audioBuffersRef.current.get(path)!;
    }

    try {
      const response = await fetch(path);
      const arrayBuffer = await response.arrayBuffer();
      const ctx = getAudioContext();
      const audioBuffer = await ctx.decodeAudioData(arrayBuffer);
      audioBuffersRef.current.set(path, audioBuffer);
      return audioBuffer;
    } catch (e) {
      console.warn(`Failed to load audio sample: ${path}`, e);
      return null;
    }
  }, [getAudioContext]);

  // Play audio sample
  const playSample = useCallback(
    async (path: string, gain: number = 0.5) => {
      if (!enabled) return;

      try {
        const buffer = await loadSample(path);
        if (!buffer) return;

        const ctx = getAudioContext();
        const source = ctx.createBufferSource();
        const gainNode = ctx.createGain();

        source.buffer = buffer;
        gainNode.gain.value = gain;

        source.connect(gainNode);
        gainNode.connect(ctx.destination);

        source.start();
      } catch (e) {
        console.debug("Sample playback failed:", e);
      }
    },
    [enabled, loadSample, getAudioContext]
  );

  // Update playSound to try sample first, fallback to tone
  const playSound = useCallback(
    async (soundType: DeckSoundType) => {
      if (!enabled) return;

      // Try sample first
      const sample = SOUND_SAMPLES[soundType];
      if (sample?.path) {
        const success = await playSample(sample.path, 0.5);
        if (success !== false) return; // Sample played successfully
      }

      // Fallback to procedural tone
      const config = sample?.fallbackTone || SOUND_CONFIGS[soundType];
      if (Array.isArray(config)) {
        let offset = 0;
        config.forEach((tone) => {
          playTone(tone, offset);
          offset += tone.duration / 1000;
        });
      } else {
        playTone(config);
      }
    },
    [enabled, playSample, playTone]
  );

  // Rest of hook implementation...
}
```

**Notes:**
- This allows gradual migration from procedural → samples
- If sample fails to load, falls back to procedural tone
- Lazy loading of samples (only load when first played)
- Could add preloading in future for critical sounds

---

### Step 2: Integrate into DeckContext

**File:** `src/app/deck/DeckContext.tsx`

**Goal:** Play sounds at appropriate action points.

**Changes needed:**

```typescript
import { useDeckSounds } from "./useDeckSounds";

export function DeckProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(deckReducer, initialState);

  // Initialize sound effects
  const { sounds, playSound } = useDeckSounds(true); // TODO: get from settings

  // ... existing hooks ...

  // Update jackIn to play sound
  const jackIn = useCallback(() => {
    sounds.jackIn(); // PLAY SOUND
    dispatch({ type: "JACK_IN" });
    dispatch({
      type: "ADD_LINE",
      line: {
        type: "system",
        content: "CONNECTING... Neural interface online. Welcome to the Matrix.",
      },
    });
    refreshData();
  }, [sounds, refreshData]);

  // Update jackOut to play sound
  const jackOut = useCallback(() => {
    sounds.jackOut(); // PLAY SOUND
    dispatch({
      type: "ADD_LINE",
      line: {
        type: "system",
        content: "DISCONNECTING... Neural link severed. Back to meatspace.",
      },
    });
    dispatch({ type: "JACK_OUT" });
  }, [sounds]);

  // ... rest of context ...
}
```

**Where to add sounds:**

| Action | Hook/Function | Sound | Notes |
|--------|--------------|-------|-------|
| Jack in | `jackIn()` | `sounds.jackIn()` | At start of function |
| Jack out | `jackOut()` | `sounds.jackOut()` | At start of function |
| Command executed | `handleCommand()` | `sounds.command()` | After validation, before dispatch |
| Job queued | `slotJob()` | `sounds.jobQueued()` | After successful queue |
| Run started | When backend event received | `sounds.runStarted()` | Via event listener |
| Run complete | When backend event received | `sounds.runComplete()` | Via event listener |
| Run failed | When backend event received | `sounds.runFailed()` | Via event listener |
| Error | `handleCommand()` errors | `sounds.error()` | When command invalid |
| Checkpoint | When checkpoint event received | `sounds.checkpoint()` | Via event listener |
| ICE alert | When ICE event received | `sounds.iceAlert()` | Via event listener |
| Notification | New message | `sounds.notification()` | When adding comm feed line |

**Example: handleCommand with sound:**

```typescript
const handleCommand = useCallback(
  async (input: string) => {
    const trimmed = input.trim();
    if (!trimmed) return;

    addCommand(trimmed);

    // Parse command
    const [command, ...args] = trimmed.split(/\s+/);

    switch (command.toLowerCase()) {
      case "/jack":
        if (args[0] === "in") {
          jackIn();
        } else if (args[0] === "out") {
          jackOut();
        } else {
          sounds.error(); // PLAY ERROR SOUND
          addLine({
            type: "output",
            content: "Usage: /jack in | /jack out",
          });
        }
        break;

      case "/slot":
        if (!args[0]) {
          sounds.error(); // PLAY ERROR SOUND
          addLine({
            type: "output",
            content: "Usage: /slot <job-id>",
          });
          return;
        }
        await slotJob(args[0]);
        sounds.jobQueued(); // PLAY SUCCESS SOUND
        break;

      // ... other commands ...

      default:
        sounds.command(); // PLAY GENERIC COMMAND SOUND
        // ... handle unknown command ...
    }
  },
  [sounds, addCommand, addLine, jackIn, jackOut, slotJob]
);
```

---

### Step 3: Add Keypress Sounds (Optional)

**File:** `src/app/deck/CommandLine.tsx`

**Goal:** Play subtle keypress sound on each keystroke.

**Changes needed:**

```typescript
import { useDeckSounds } from "./useDeckSounds";

export function CommandLine({ disabled, placeholder }: CommandLineProps) {
  const { sounds } = useDeckSounds();

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    // Play keypress sound on any key (except modifiers)
    if (e.key.length === 1 || e.key === "Backspace" || e.key === "Enter") {
      sounds.keypress();
    }

    // ... existing key handling ...
  };

  return (
    <input
      onKeyDown={handleKeyDown}
      // ... other props ...
    />
  );
}
```

**Anti-fatigue measures:**
- Keep volume very low (0.03-0.05 gain)
- Rotate through 3-5 samples if available
- Add slight pitch/volume randomization
- Consider skipping sound on rapid typing (if >10 keys/sec)

---

### Step 4: Backend Event Integration

**Goal:** Play sounds when backend events are received (run started, run complete, etc.).

**Approach:** Hook into Tauri event listener or backend polling.

**Likely location:** `src/app/tauri/client.ts` or event provider component.

**Example (conceptual):**

```typescript
// In TauriEventProvider or similar
const { sounds } = useDeckSounds();

useEffect(() => {
  const unlisten = listen("agent-run-started", (event) => {
    sounds.runStarted();
    // ... update state ...
  });

  return () => unlisten();
}, [sounds]);

useEffect(() => {
  const unlisten = listen("agent-run-completed", (event) => {
    sounds.runComplete();
    // ... update state ...
  });

  return () => unlisten();
}, [sounds]);

// etc.
```

**Note:** Exact implementation depends on current event architecture. May require passing `sounds` object through context or props.

---

## Phase 3: Polish & Settings

### Add Sound Settings Toggle

**Goal:** Let users enable/disable sound effects.

**Implementation:**

1. **Add to settings state** (e.g., localStorage or settings context):
   ```typescript
   const [soundEnabled, setSoundEnabled] = useState(() => {
     const saved = localStorage.getItem("cipherphall-sound-enabled");
     return saved !== null ? JSON.parse(saved) : true; // default enabled
   });

   const toggleSound = useCallback(() => {
     setSoundEnabled((prev) => {
       const next = !prev;
       localStorage.setItem("cipherphall-sound-enabled", JSON.stringify(next));
       return next;
     });
   }, []);
   ```

2. **Pass to `useDeckSounds`:**
   ```typescript
   const { sounds } = useDeckSounds(soundEnabled);
   ```

3. **Add UI toggle** (e.g., in settings screen or deck header):
   ```tsx
   <button onClick={toggleSound}>
     Sound: {soundEnabled ? "ON" : "OFF"}
   </button>
   ```

### Volume Balancing

After initial integration:

1. **Playtest** - Use the app for 5-10 minutes
2. **Identify issues:**
   - Too loud: Reduce gain in SOUND_CONFIGS or sample playback
   - Too quiet: Increase gain
   - Clipping: Lower gain, check normalization
   - Fatiguing: Lower keypress volume, add variation
3. **Iterate** - Adjust gain values and re-test
4. **Document** - Note final gain values in audio-requirements.md

### Master Volume (Future)

Add a global volume slider:

```typescript
const [masterVolume, setMasterVolume] = useState(0.7); // 0.0 - 1.0

// In playSample or playTone:
gainNode.gain.value = baseGain * masterVolume;
```

---

## Testing Checklist

After integration:

- [ ] Jack-in sound plays when typing `/jack in`
- [ ] Jack-out sound plays when typing `/jack out`
- [ ] Command sound plays on valid command execution
- [ ] Error sound plays on invalid command
- [ ] Keypress sounds play on typing (if implemented)
- [ ] Run lifecycle sounds play (queued, started, complete, failed)
- [ ] Alert sounds play (ICE, checkpoint, notification)
- [ ] Sounds don't overlap in jarring ways
- [ ] Volume levels are consistent
- [ ] Fallback tones work if samples fail to load
- [ ] Sound toggle setting works (on/off)
- [ ] No console errors related to audio
- [ ] Sounds work in both dev and production builds

---

## File Paths Reference

All audio file paths should be relative to the `public` or `assets` directory, depending on Tauri's asset serving configuration.

**Likely paths:**
- `/assets/audio/deck/jack-in.ogg`
- `/assets/audio/deck/jack-out.ogg`
- `/assets/audio/deck/keypress-01.ogg`
- `/assets/audio/jobs/job-queued.ogg`
- `/assets/audio/jobs/run-started.ogg`
- `/assets/audio/jobs/run-complete.ogg`
- `/assets/audio/jobs/run-failed.ogg`
- `/assets/audio/alerts/ice-alert.ogg`
- `/assets/audio/alerts/error.ogg`
- `/assets/audio/alerts/notification.ogg`

**Verify in Tauri:**
- Check `tauri.conf.json` for asset serving rules
- Test file access via `fetch()` in dev and production
- May need to use `convertFileSrc()` from Tauri API

---

## Gotchas & Tips

### Web Audio Context Autoplay Policy

Browsers block audio until user interaction. Fix:

```typescript
// Resume AudioContext on first user interaction
const handleFirstInteraction = () => {
  const ctx = audioContextRef.current;
  if (ctx && ctx.state === "suspended") {
    ctx.resume();
  }
};

useEffect(() => {
  window.addEventListener("click", handleFirstInteraction);
  window.addEventListener("keydown", handleFirstInteraction);
  return () => {
    window.removeEventListener("click", handleFirstInteraction);
    window.removeEventListener("keydown", handleFirstInteraction);
  };
}, []);
```

### Tauri Asset Loading

Tauri has specific rules for asset paths:

```typescript
import { convertFileSrc } from "@tauri-apps/api/tauri";

const assetPath = convertFileSrc("assets/audio/deck/jack-in.ogg");
const response = await fetch(assetPath);
```

**Test both:**
- Dev server: Assets served from `/assets/`
- Production build: Assets bundled with Tauri

### Performance

- **Lazy load samples** - Don't load all sounds on app start
- **Preload critical sounds** - Jack-in, jack-out, command (first use)
- **Limit concurrent sounds** - Max 3-4 sounds playing simultaneously
- **Reuse buffers** - Cache decoded AudioBuffers

---

## Next Steps

1. ✅ Document audio requirements (done)
2. ✅ Create audio directory structure (done)
3. ⏳ Download CC0 sounds (in progress / next task)
4. ⏳ Test sounds and select best candidates
5. ⏳ Extend `useDeckSounds` for sample playback (Phase 2 start)
6. ⏳ Integrate into DeckContext
7. ⏳ Add keypress sounds to CommandLine
8. ⏳ Wire up backend event sounds
9. ⏳ Add settings toggle
10. ⏳ Playtest and balance volumes
11. ⏳ Document final implementation

---

**Document Owner:** Claude Agent (Worktree: feature/audio-polish)
**Last Updated:** 2026-01-17
**Status:** Ready for Phase 2 implementation (after sounds downloaded)
