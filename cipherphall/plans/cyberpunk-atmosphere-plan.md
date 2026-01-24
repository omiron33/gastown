---
title: Cyberpunk Atmosphere System
formula: cyberpunk-atmosphere
type: plan
version: 1
convoy:
  name: "Cyberpunk Atmosphere"
phases:
  - id: phase-1
  - id: phase-2
  - id: phase-3
  - id: phase-4
  - id: phase-5
  - id: phase-6
  - id: phase-7
  - id: phase-8
  - id: phase-9
  - id: phase-10
---

# Cyberpunk Atmosphere System

> Status: Active

## Overview

Add immersive atmospheric effects to bring the cyberpunk world to life. This includes particle systems (data streams, neon dust, rain), post-processing effects (glitch, scanlines, bloom), environmental fog/haze, and integration with existing systems like gear (legendary auras) and world events.

## Vision

Transform the sterile 3D world into a living, breathing cyberpunk city:
- **Rain** patters on neon-lit streets, reflections shimmer
- **Data streams** flow visibly between network nodes
- **Holographic glitches** flicker when near corrupted zones
- **Legendary gear** emanates particle auras in 3D space
- **Fog and haze** create depth and mystery in dark alleys
- **Ambient particles** (dust, embers, code fragments) drift through the air

---

## Technical Architecture

### System Overview

```
┌─────────────────────────────────────────────────────────────────────────┐
│                      Atmosphere System                                   │
│                                                                         │
│  ┌─────────────────────────────────────────────────────────────────┐    │
│  │  AtmosphereProvider (React Context)                             │    │
│  │                                                                 │    │
│  │  State:                                                         │    │
│  │    weather: "clear" | "rain" | "storm" | "fog"                  │    │
│  │    timeOfDay: number (0-24)                                     │    │
│  │    districtMood: "neutral" | "danger" | "safe" | "corrupted"    │    │
│  │    particleDensity: number (0-1, performance scaling)           │    │
│  │    effectsEnabled: { rain, fog, glitch, particles, bloom }      │    │
│  │                                                                 │    │
│  │  Actions:                                                       │    │
│  │    setWeather(weather) → void                                   │    │
│  │    setDistrictMood(mood) → void                                 │    │
│  │    triggerGlitch(intensity, duration) → void                    │    │
│  │    spawnParticleBurst(position, type) → void                    │    │
│  └─────────────────────────────────────────────────────────────────┘    │
│                                    │                                    │
│                                    ▼                                    │
│  ┌─────────────────────────────────────────────────────────────────┐    │
│  │  R3F Scene Integration                                          │    │
│  │                                                                 │    │
│  │  <Canvas>                                                       │    │
│  │    <AtmosphereEffects />        // Post-processing wrapper      │    │
│  │    <WeatherSystem />            // Rain, fog, storm             │    │
│  │    <AmbientParticles />         // Dust, embers, code bits      │    │
│  │    <DataStreamNetwork />        // Visible data flows           │    │
│  │    <GearAuraSystem />           // 3D legendary effects         │    │
│  │    {/* existing scene */}                                       │    │
│  │  </Canvas>                                                      │    │
│  └─────────────────────────────────────────────────────────────────┘    │
└─────────────────────────────────────────────────────────────────────────┘
```

### drei Components Used

| Component | Purpose |
|-----------|---------|
| `Sparkles` | Ambient floating particles (dust, embers) |
| `Trail` | Motion trails for fast-moving objects |
| `Cloud` | Volumetric fog/haze layers |
| `Stars` | Night sky with twinkling (repurposed for data bits) |
| `Float` | Gentle bobbing motion for holographic elements |
| `MeshDistortMaterial` | Glitch distortion on surfaces |
| `useTexture` | Rain/snow sprite textures |

### Custom Systems

| System | Implementation |
|--------|---------------|
| Rain | Custom `Points` with velocity + splash particles |
| Data Streams | `Line` or `Tube` with animated dash offset |
| Glitch Effect | Post-processing shader (chromatic aberration + noise) |
| Fog Volumes | `Fog` or custom volumetric shader |
| Gear Auras | `Sparkles` attached to player with rarity colors |

---

## Outcomes

- [ ] Weather system with rain, fog, and storm states
- [ ] Ambient particle layer (neon dust, code fragments, embers)
- [ ] Data stream visualization between network nodes
- [ ] Post-processing effects (bloom, glitch, scanlines)
- [ ] Gear aura system for legendary/epic items in 3D
- [ ] District mood system affecting atmosphere
- [ ] Performance-scaled particle density
- [ ] Settings UI for effect toggles
- [ ] Critical atmosphere assets (particle textures, noise maps, LUTs) are manually created/curated and integrated so effects render in-engine.

---

## Execution Phases

### Phase 1 – Manual Critical Atmosphere Assets + Foundation & Context {#phase-1} 🟥
Manual asset phase. If a required atmosphere asset is missing, default to `ast_placeholder_token_a` (standee token placeholder).

**Goal:** Set up atmosphere state management and basic integration.

- [ ] Define critical atmosphere asset list (particle textures, noise maps, LUTs, skybox gradients).
- [ ] Manually create/curate MVP atmosphere textures and LUTs.
- [ ] Register critical atmosphere assets in the asset tree and validate in a test scene.
- [ ] Create `src/app/atmosphere/AtmosphereContext.tsx`:
  - AtmosphereState type definition
  - AtmosphereProvider component
  - useAtmosphere() hook
  - Default state (clear weather, neutral mood)
- [ ] Create `src/app/atmosphere/types.ts`:
  - WeatherType enum
  - DistrictMood enum
  - ParticleConfig types
  - EffectSettings type
- [ ] Create `src/app/atmosphere/constants.ts`:
  - Weather presets (particle counts, colors)
  - Mood color palettes
  - Performance tier configs
- [ ] Add AtmosphereProvider to App.tsx
- [ ] Create settings slice for effect toggles
- [ ] Add atmosphere section to admin/debug panel

**Acceptance Criteria:**
- Context provides atmosphere state
- Can toggle weather via admin panel
- Settings persist across sessions

### Phase 2 – Ambient Particles {#phase-2} 🟥

**Goal:** Add floating ambient particles that set the cyberpunk mood.

- [ ] Create `src/app/atmosphere/components/AmbientParticles.tsx`:
  - Use drei `Sparkles` for base implementation
  - Configurable density, size, color
  - Multiple particle types (dust, embers, code)
- [ ] Create particle presets:
  - `neonDust`: Cyan/magenta tiny particles, slow drift
  - `codeFragments`: Green matrix-style falling bits
  - `embers`: Orange/red rising particles (danger zones)
  - `dataSparkles`: White/blue rapid flickers (tech areas)
- [ ] Implement density scaling based on:
  - Performance tier setting
  - Distance from camera
  - Current weather state
- [ ] Add particle spawn regions:
  - Global ambient layer
  - Localized zones (near terminals, data nodes)
  - Height-based layers (ground fog vs high dust)
- [ ] Optimize with instancing and frustum culling

**Acceptance Criteria:**
- Particles visible in world scene
- Different presets for different areas
- Minimal performance impact (<2ms frame time)
- Density adjustable in settings

### Phase 3 – Weather System {#phase-3} 🟥

**Goal:** Implement dynamic weather with rain, fog, and storms.

- [ ] Create `src/app/atmosphere/components/WeatherSystem.tsx`:
  - Weather state machine
  - Transition animations between states
  - Child component switching
- [ ] Create `src/app/atmosphere/components/RainEffect.tsx`:
  - Custom `Points` geometry for raindrops
  - Velocity-based movement (gravity + wind)
  - Splash particles on ground collision
  - Configurable intensity (drizzle → downpour)
- [ ] Create `src/app/atmosphere/components/FogEffect.tsx`:
  - drei `Cloud` components for volumetric look
  - Ground-level fog planes
  - Density variation by area
  - Color tinting (neon reflections)
- [ ] Create `src/app/atmosphere/components/StormEffect.tsx`:
  - Heavy rain + wind
  - Lightning flashes (ambient light pulses)
  - Thunder audio cue integration point
- [ ] Add weather transition system:
  - Gradual fade between states
  - Random weather changes (optional)
  - Quest/event triggered weather

**Acceptance Criteria:**
- Rain falls realistically with splashes
- Fog creates depth and atmosphere
- Weather transitions smoothly
- Can trigger weather via events

### Phase 4 – Post-Processing Effects {#phase-4} 🟥

**Goal:** Add screen-space effects for cyberpunk aesthetics.

- [ ] Install `@react-three/postprocessing` if not present
- [ ] Create `src/app/atmosphere/components/AtmosphereEffects.tsx`:
  - EffectComposer wrapper
  - Conditional effect rendering
  - Performance mode (disable heavy effects)
- [ ] Implement bloom effect:
  - Neon glow enhancement
  - Threshold tuning for signs/lights
  - Intensity based on time of day
- [ ] Implement glitch effect:
  - Chromatic aberration
  - Noise/static overlay
  - Screen tear lines
  - Triggered by corruption/damage
- [ ] Implement scanlines effect:
  - CRT-style horizontal lines
  - Subtle by default, intense in terminals
  - Optional (can disable in settings)
- [ ] Implement vignette:
  - Subtle edge darkening
  - Intensify during danger/damage
- [ ] Create effect presets:
  - `clean`: Minimal effects (performance)
  - `cinematic`: Full effects (default)
  - `retro`: Heavy scanlines, VHS feel
  - `corrupted`: Glitchy, unstable

**Acceptance Criteria:**
- Bloom enhances neon without washing out
- Glitch triggers on demand
- Scanlines optional and subtle
- Presets easily switchable

### Phase 5 – Data Stream Visualization {#phase-5} 🟥

**Goal:** Show visible data flows between network nodes.

- [ ] Create `src/app/atmosphere/components/DataStreamNetwork.tsx`:
  - Reads POI network topology
  - Renders streams between connected nodes
  - Animates data flow direction
- [ ] Create `src/app/atmosphere/components/DataStream.tsx`:
  - drei `Line` or `Tube` geometry
  - Animated dash pattern (flowing effect)
  - Color coding by data type:
    - Blue: Normal traffic
    - Green: Player data
    - Red: Hostile/ICE
    - Gold: High-value
- [ ] Add particle "packets" along streams:
  - Small spheres traveling the path
  - Speed indicates bandwidth
  - Burst on arrival at node
- [ ] Integrate with quest/event system:
  - Highlight quest-relevant streams
  - Show data theft in progress
  - Visualize hack attempts
- [ ] Add hover interaction:
  - Show stream info on mouse over
  - Click to inspect (future)

**Acceptance Criteria:**
- Data streams visible between key POIs
- Animated flow looks like data transfer
- Colors indicate stream type
- Performance acceptable with 10+ streams

### Phase 6 – Gear Aura System (3D) {#phase-6} 🟥

**Goal:** Show 3D particle effects for equipped legendary/epic gear.

- [ ] Create `src/app/atmosphere/components/GearAuraSystem.tsx`:
  - Reads equipped gear from GearContext
  - Spawns auras based on rarity
  - Attaches to player position
- [ ] Create aura presets by rarity:
  - `epic`: Purple swirling particles, subtle
  - `legendary`: Orange flames/sparks, dramatic
  - `set_bonus`: Special effect when full set equipped
- [ ] Create `src/app/atmosphere/components/GearAura.tsx`:
  - Base aura component
  - Configurable color, intensity, pattern
  - Uses `Sparkles` or custom Points
- [ ] Add aura variations by slot:
  - Head: Halo/crown effect
  - Weapons: Trail on swing (future)
  - Back: Cape/wing particles
  - General: Body outline glow
- [ ] Implement "inspect mode" aura:
  - Enhanced effect when viewing gear screen
  - Rotating showcase particles
- [ ] Performance optimization:
  - Reduce particles at distance
  - Disable in combat (optional)
  - LOD for multiple players (future)

**Acceptance Criteria:**
- Legendary gear has visible 3D aura
- Epic gear has subtle effect
- Effects follow player movement
- No performance regression

### Phase 7 – District Mood System {#phase-7} 🟥

**Goal:** Atmosphere changes based on location and events.

- [ ] Define mood zones in POI data:
  - Add `atmosphereMood` field to POI type
  - Map districts to default moods
  - Allow quest overrides
- [ ] Create mood presets:
  - `neutral`: Standard ambient particles
  - `safe`: Warm tones, calm particles
  - `danger`: Red tints, ember particles, faster movement
  - `corrupted`: Glitch effects, unstable particles
  - `tech`: Blue data streams, code fragments
- [ ] Implement mood transitions:
  - Smooth blend between zones
  - Event-triggered instant changes
  - Persistence of story-based changes
- [ ] Add mood-reactive elements:
  - Ambient particle type changes
  - Post-processing adjustments
  - Fog color shifts
  - Weather tendency (danger = storms)
- [ ] Integrate with quest system:
  - Quest stages can set mood
  - Boss encounters trigger danger
  - Completion returns to normal

**Acceptance Criteria:**
- Different areas feel different
- Mood changes are noticeable but not jarring
- Quest events can override mood
- Player perceives danger/safety atmospherically

### Phase 8 – Performance & Settings {#phase-8} 🟥

**Goal:** Optimize for all hardware and provide user controls.

- [ ] Create performance tiers:
  - `low`: No particles, no post-processing
  - `medium`: Reduced particles, basic bloom
  - `high`: Full particles, full effects
  - `ultra`: Maximum density, all effects
- [ ] Implement auto-detection:
  - Check GPU capabilities
  - Monitor frame rate
  - Auto-downgrade if needed
- [ ] Create settings UI:
  - Effect toggles (rain, fog, particles, bloom, glitch)
  - Quality preset selector
  - Individual density sliders
  - "Apply" and "Reset" buttons
- [ ] Add debug overlays:
  - Particle count display
  - Effect cost breakdown
  - FPS impact graph
- [ ] Optimize particle systems:
  - Object pooling for particles
  - Frustum culling
  - Distance-based LOD
  - Batch similar particles
- [ ] Memory management:
  - Dispose unused geometries
  - Texture atlasing for particles
  - Limit max concurrent effects

**Acceptance Criteria:**
- Game runs at 60fps on medium hardware
- Low preset runs on integrated graphics
- Settings changes apply immediately
- No memory leaks over long sessions

### Phase 9 – Audio Integration Points {#phase-9} 🟥

**Goal:** Prepare hooks for audio system integration.

- [ ] Define audio trigger interface:
  - `onRainStart()`, `onRainStop()`
  - `onThunderStrike(intensity)`
  - `onGlitchTrigger(duration)`
  - `onMoodChange(from, to)`
- [ ] Add event emitter to AtmosphereContext:
  - Emit events for audio system to consume
  - Include relevant parameters (intensity, position)
- [ ] Document audio requirements:
  - Rain ambience (loop)
  - Thunder cracks (one-shot, intensity variants)
  - Wind/storm ambience
  - Glitch SFX (electronic distortion)
  - Zone transition stings
- [ ] Create placeholder audio triggers:
  - Console.log for now
  - Easy to hook into future audio system

**Acceptance Criteria:**
- Events fire at appropriate times
- Parameters provide enough info for audio
- No audio system required yet
- Documentation for audio implementer

### Phase 10 – Polish & Testing {#phase-10} 🟥

**Goal:** Final polish and comprehensive testing.

- [ ] Visual polish:
  - Tune particle colors for cohesion
  - Adjust effect intensities
  - Ensure no visual conflicts
- [ ] Test all weather combinations:
  - Clear → Rain → Storm → Fog → Clear
  - All transitions smooth
  - No stuck states
- [ ] Test mood transitions:
  - All zone types
  - Quest-triggered changes
  - Rapid switching
- [ ] Performance testing:
  - Measure FPS impact per effect
  - Test on low-end hardware
  - Long session stability
- [ ] Integration testing:
  - Gear auras with equipped items
  - Data streams with POI system
  - Moods with quest system
- [ ] Documentation:
  - Effect creation guide
  - Performance tuning guide
  - Designer documentation (moods, presets)

**Acceptance Criteria:**
- All effects visually polished
- No performance regressions
- All integrations working
- Documentation complete

---

## Effect Catalog

### Particle Types

| Name | Color | Size | Speed | Use Case |
|------|-------|------|-------|----------|
| Neon Dust | Cyan/Magenta | Tiny (0.02) | Slow drift | General ambient |
| Code Fragments | Green | Small (0.05) | Fall + drift | Tech/hacker zones |
| Embers | Orange/Red | Medium (0.08) | Rise | Danger zones, fire |
| Data Sparkles | White/Blue | Tiny (0.01) | Fast flicker | Near terminals |
| Rain Drops | Light blue | Elongated | Fast fall | Weather |
| Fog Wisps | Gray/White | Large (0.5) | Very slow | Ground fog |
| Corruption | Purple/Black | Variable | Erratic | Glitched areas |

### Post-Processing Presets

| Preset | Bloom | Glitch | Scanlines | Vignette | Notes |
|--------|-------|--------|-----------|----------|-------|
| Clean | Off | Off | Off | Subtle | Performance mode |
| Cinematic | Medium | Off | Off | Medium | Default |
| Retro | Low | Low | Heavy | Heavy | CRT monitor feel |
| Corrupted | High | High | Medium | Off | Danger/damage |
| Terminal | Off | Off | Heavy | Off | Inside terminals |

### Weather Configurations

| Weather | Rain | Fog | Lightning | Wind | Ambient Light |
|---------|------|-----|-----------|------|---------------|
| Clear | None | None | None | Calm | Normal |
| Drizzle | Light | Light | None | Light | Dim |
| Rain | Medium | Medium | Rare | Medium | Dark |
| Storm | Heavy | Heavy | Frequent | Strong | Very Dark |
| Fog | None | Dense | None | Calm | Dim |

---

## Dependencies

| Dependency | Type | Notes |
|------------|------|-------|
| `@react-three/drei` | Existing | Sparkles, Cloud, Line, Trail |
| `@react-three/postprocessing` | Add | Bloom, Glitch, Vignette |
| `three` | Existing | Points, Fog, custom shaders |
| GearContext | Existing | For gear aura integration |
| POI system | Existing | For data stream topology |
| Quest system | Existing | For mood/weather triggers |

---

## Task Backlog (Future)

- [ ] Volumetric lighting (god rays through fog)
- [ ] Wet surface reflections during rain
- [ ] Footstep splash particles
- [ ] Breath vapor in cold zones
- [ ] Holographic advertisement flickers
- [ ] Vehicle exhaust trails
- [ ] Neon sign buzzing/flicker
- [ ] Environmental destruction particles
- [ ] Player ability effects
- [ ] Combat hit particles
- [ ] Low priority: additional atmosphere texture/FX variants via `plans/standee-asset-pipeline-rebuild-plan.md`.

---

## Parallel / Unblock Options

- **Phase 2 (Ambient Particles)** can start immediately
- **Phase 4 (Post-Processing)** independent of particles
- **Phase 5 (Data Streams)** needs POI topology only
- **Phase 6 (Gear Auras)** needs GearContext only
- **Phase 7 (Moods)** can start with hardcoded zones
- **Phase 9 (Audio)** just defines interfaces, no dependency

---

## Notes & Blockers

- 2026-01-13: Plan created
- Consider GPU detection for auto-quality settings
- Rain puddle reflections would need planar reflection or SSR (expensive)
- May need to disable particles during performance-critical moments (boss fights?)
- Audio system integration is future work (Phase 9 just prepares hooks)
