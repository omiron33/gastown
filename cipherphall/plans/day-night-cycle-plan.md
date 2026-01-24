---
title: Day/Night Cycle System
formula: day-night-cycle
type: plan
version: 1
convoy:
  name: "Day/Night Cycle"
phases:
  - id: phase-1
  - id: phase-2
  - id: phase-3
  - id: phase-4
  - id: phase-5
  - id: phase-6
  - id: phase-7
---

# Day/Night Cycle System

> Status: Planned

## Overview

A binary day/night cycle with ambient visual changes and stealth gameplay modifiers. Uses hybrid time flow (slow real-time + wait + mission skips) and integrates with the Cyberpunk Atmosphere system for weather effects.

## Core Design

### Summary
- **Periods**: Binary (Day / Night)
- **Visuals**: Ambient-only (sky color, fog, neon intensity)
- **Gameplay**: Stealth modifier (night = easier infiltration)
- **Time Flow**: Hybrid (slow real-time + wait option + mission skips)
- **Weather**: Integrates with Cyberpunk Atmosphere system

### Time Periods

| Period | Hours | Sky Color | Fog | Neon | Stealth Bonus |
|--------|-------|-----------|-----|------|---------------|
| **Day** | 06:00 - 18:00 | Overcast gray/blue | Light | Dim (30%) | 0% |
| **Night** | 18:00 - 06:00 | Dark purple/black | Heavy | Full (100%) | +25% |

### Transition Effects
- **Dusk** (17:30 - 18:30): 1-hour gradual shift
- **Dawn** (05:30 - 06:30): 1-hour gradual shift
- Sky lerps between day/night colors
- Fog density smoothly changes
- Neon signs fade in/out

---

## Time Flow Mechanics

### Real-Time Scaled
```typescript
const TIME_CONFIG = {
  realSecondsPerGameHour: 120,  // 2 real minutes = 1 game hour
  dayLengthGameHours: 12,       // 6:00 - 18:00
  nightLengthGameHours: 12,     // 18:00 - 6:00
  // Full day/night cycle = 48 real minutes
};
```

### Wait/Skip Options

| Action | Time Skip | Trigger |
|--------|-----------|---------|
| **Wait** | Player chooses hours | UI button / terminal |
| **Sleep** | Skip to next period | Bed/rest location |
| **Fast Travel** | +1-2 hours | Travel between districts |
| **Mission Complete** | Variable | Quest scripts |

### Time Pause
- Time pauses during: Dialogs, Menus, Combat, Ether Run
- Time flows during: Exploration, Stealth, Waiting

---

## Stealth Integration

### Detection Modifiers

| Factor | Day | Night |
|--------|-----|-------|
| Base visibility | 100% | 75% |
| NPC sight range | 100% | 70% |
| Sound detection | 100% | 100% |
| Witness likelihood | High | Low |

### Stealth Mechanics

```typescript
type StealthModifiers = {
  visibilityMultiplier: number;    // Day: 1.0, Night: 0.75
  detectionRangeMultiplier: number; // Day: 1.0, Night: 0.70
  witnessChance: number;           // Day: 0.8, Night: 0.3
  alarmResponseTime: number;       // Day: fast, Night: slow
};
```

### Night-Specific Opportunities
- **Fewer guards**: Some posts unmanned at night
- **Locked doors**: Some areas only accessible at night
- **Dark zones**: Areas with no light = near-invisible
- **Neon cover**: Bright signs create light/shadow pockets

### Day-Specific Challenges
- **More witnesses**: Civilians report crimes
- **Full staffing**: All guard posts manned
- **Open businesses**: More NPCs in areas
- **Clear visibility**: No hiding in shadows

---

## Visual System

### Sky Rendering

| Period | Sky Color (Top) | Sky Color (Horizon) | Stars |
|--------|-----------------|---------------------|-------|
| Day | #4a5568 (gray) | #718096 (light gray) | None |
| Night | #1a1a2e (dark blue) | #16213e (purple) | Subtle |
| Dusk | Lerp | Lerp | Fade in |
| Dawn | Lerp | Lerp | Fade out |

### Fog Settings

| Period | Fog Color | Near | Far | Density |
|--------|-----------|------|-----|---------|
| Day | #a0aec0 | 50 | 200 | 0.3 |
| Night | #2d3748 | 30 | 150 | 0.6 |

### Neon Signs
- Day: 30% emissive intensity
- Night: 100% emissive intensity + bloom
- Transition: Smooth lerp over 1 hour

### Ambient Light

| Period | Ambient Color | Intensity |
|--------|---------------|-----------|
| Day | #e2e8f0 | 0.8 |
| Night | #4a5568 | 0.3 |

---

## Atmosphere Integration

### Hooks to Atmosphere System

```typescript
// TimeContext notifies AtmosphereContext
interface TimeToAtmosphereEvents {
  onPeriodChange: (period: "day" | "night") => void;
  onHourChange: (hour: number) => void;
  onTransitionProgress: (progress: number) => void;
}

// Atmosphere responds with visual updates
interface AtmosphereTimeResponse {
  setSkyColors: (top: string, horizon: string) => void;
  setFogSettings: (near: number, far: number, density: number) => void;
  setNeonIntensity: (intensity: number) => void;
  setAmbientLight: (color: string, intensity: number) => void;
}
```

### Weather + Time Combinations

| Weather | Day Effect | Night Effect |
|---------|------------|--------------|
| Clear | Bright overcast | Stars visible, neon bright |
| Rain | Darker, reflections | Very dark, neon reflections |
| Fog | Dense, low visibility | Near zero visibility |
| Storm | Dark as night | Pitch black + lightning |

---

## UI Components

### Time Display (HUD)

```
┌──────────────────┐
│  ☀ 14:32  Day   │  ← Small corner display
└──────────────────┘

┌──────────────────┐
│  ☽ 22:15  Night │  ← Night version
└──────────────────┘
```

### Wait Interface

```
┌─────────────────────────────────────┐
│          WAIT                       │
│                                     │
│  Current: 14:32 (Day)               │
│                                     │
│  Wait until:                        │
│  [ ] +1 hour  (15:32)               │
│  [ ] +3 hours (17:32)               │
│  [●] Nightfall (18:00)              │
│  [ ] Dawn (06:00)                   │
│                                     │
│  [ Cancel ]  [ Wait ]               │
└─────────────────────────────────────┘
```

---

## State Management

### Time State

```typescript
type TimeState = {
  // Current time
  gameHour: number;          // 0-23
  gameMinute: number;        // 0-59
  period: "day" | "night";

  // Transition
  isTransitioning: boolean;
  transitionProgress: number; // 0-1

  // Flow control
  isPaused: boolean;
  timeScale: number;         // 1.0 normal, 0 paused

  // Stats
  daysPassed: number;
  totalHoursPlayed: number;
};
```

### Time Actions

```typescript
type TimeActions = {
  tick: (deltaMs: number) => void;
  waitHours: (hours: number) => void;
  waitUntilPeriod: (period: "day" | "night") => void;
  setTimeScale: (scale: number) => void;
  pauseTime: () => void;
  resumeTime: () => void;
};
```

---

## Execution Phases

### Phase 1 – Core Types & State {#phase-1} 🟥
- [ ] Create `src/app/time/types.ts` with all interfaces
- [ ] Create `src/app/time/TimeContext.tsx` (provider + hook)
- [ ] Create `src/app/time/constants.ts` (time config)
- [ ] Implement game clock with real-time scaling
- [ ] Add period detection (day/night)
- [ ] Export barrel file

### Phase 2 – Time Flow Control {#phase-2} 🟥
- [ ] Implement time tick in game loop
- [ ] Add pause/resume for dialogs, combat, menus
- [ ] Implement wait action (skip hours)
- [ ] Implement sleep action (skip to period)
- [ ] Add mission time skip hooks
- [ ] Create fast travel time cost

### Phase 3 – Atmosphere Integration {#phase-3} 🟥
- [ ] Connect TimeContext to AtmosphereContext
- [ ] Implement sky color transitions
- [ ] Implement fog setting changes
- [ ] Implement neon intensity changes
- [ ] Implement ambient light changes
- [ ] Test smooth day/night transitions

### Phase 4 – Stealth Modifiers {#phase-4} 🟥
- [ ] Create stealth modifier interface
- [ ] Implement visibility multiplier by period
- [ ] Implement detection range modifier
- [ ] Implement witness chance modifier
- [ ] Connect to future combat/stealth system
- [ ] Add night-only access points (data)

### Phase 5 – UI Components {#phase-5} 🟥
- [ ] Create `TimeDisplay.tsx` (HUD clock)
- [ ] Create `WaitDialog.tsx` (wait interface)
- [ ] Create `SleepPrompt.tsx` (rest locations)
- [ ] Add day/night icon indicators
- [ ] Style with cyberpunk aesthetic
- [ ] Add to main HUD

### Phase 6 – World Integration {#phase-6} 🟥
- [ ] Add time display to terminal UI
- [ ] Create rest points in world (beds, chairs)
- [ ] Add time-locked doors/areas (data flags)
- [ ] Integrate with quest time requirements
- [ ] Add time to save game data
- [ ] Test persistence across sessions

### Phase 7 – Polish & Testing {#phase-7} 🟥
- [ ] Tune transition durations
- [ ] Balance stealth modifiers
- [ ] Test all time flow scenarios
- [ ] Performance optimization
- [ ] Add subtle audio cues (dawn/dusk)
- [ ] Documentation

---

## File Structure

```
src/app/time/
├── index.ts
├── types.ts
├── constants.ts
├── TimeContext.tsx
│
├── components/
│   ├── TimeDisplay.tsx
│   ├── WaitDialog.tsx
│   └── SleepPrompt.tsx
│
├── hooks/
│   ├── useGameTime.ts
│   └── useStealthModifiers.ts
│
└── integration/
    ├── atmosphereSync.ts
    └── questTimeHooks.ts
```

---

## Critical Files to Reference

| File | Purpose |
|------|---------|
| `src/app/atmosphere/AtmosphereContext.tsx` | Integration target |
| `src/app/world/WorldScene.tsx` | Sky/lighting hooks |
| `src/app/combat/` | Stealth modifier consumer |
| `src/app/state/` | Save/load integration |

---

## Verification

1. **Unit Tests**
   - Time tick accuracy
   - Period detection
   - Transition calculations
   - Stealth modifier values

2. **Integration Tests**
   - Atmosphere responds to time
   - Wait/sleep functions work
   - Time persists in saves
   - Pause/resume correct

3. **Manual Testing**
   - Full day/night cycle (48 min real-time)
   - Visual transitions smooth
   - Stealth feels different day vs night
   - UI clear and readable

---

## Asset Requirements

### 2D Icons

| Icon | Usage |
|------|-------|
| `icon_sun` | Day indicator |
| `icon_moon` | Night indicator |
| `icon_clock` | Time display |
| `icon_wait` | Wait action |
| `icon_sleep` | Sleep action |

### Audio (Optional)

| Sound | Trigger |
|-------|---------|
| `sfx_dawn` | Day begins |
| `sfx_dusk` | Night begins |
| `sfx_clock_tick` | Wait time passing |

---

## Parallel / Unblock Options

- **Phase 1-2** can start immediately
- **Phase 3** requires Atmosphere system (parallel dev possible)
- **Phase 4** requires Combat/Stealth system (stub for now)
- **Phase 5-6** independent UI work

---

## Notes & Blockers

- 2026-01-14: Plan created
- Depends on Cyberpunk Atmosphere for visual integration
- Stealth modifiers need Combat System to fully test
- Consider adding "time-sensitive" quest flags
- May want clock in diegetic terminal UI as well
