# PerBot Dynamic Theming Engine Plan

---
title: "PerBot Dynamic Theming Engine"
formula: "perbot-theming-engine"
type: gastown-plan
version: 1
priority: 15
status: backlog
rig: perbot
convoy:
  name: "PerBot Theming"
  threat_level: "low"
phases:
  - id: phase-1
  - id: phase-2
    needs: [phase-1]
  - id: phase-3
    needs: [phase-2]
  - id: phase-4
    needs: [phase-3]
  - id: phase-5
    needs: [phase-4]
  - id: phase-6
    needs: [phase-5]
---

> Status: Backlog (Post-MVP)
> Priority: P5 (Low)
> Created: 2026-01-24
> Rig: perbot (pb- prefix)
>
> **Note:** Deprioritized to post-MVP phase alongside UI rebuild work. Focus on core PerBot functionality first.

## Reference Materials (docs/ui-redesign-assets/ in perbot rig)

**PRDs:**
- `perbot_ui_redesign_prd_v4_nebula_canvas.md` — Detailed Nebula Canvas UI spec (14k)
- `perbot_ui_redesign_prd.md` — Original UI redesign PRD (16k)
- `PRD.md` — Dynamic theming engine spec
- `agent_briefing_prompting_lora_routing.md` — LoRA routing + JSON prompt pipeline spec

**Analysis:**
- `docs/image-gen-strategy-matrix.md` — System-wide image gen strategy (local vs cloud, NSFW, LoRA support, costs)

**Screenshots:**
- `current-ui-settings.png` — Current perbot settings UI
- `cipherphall-tui-reference.png` — Cipherphall TUI for reference
- `unnamed*.jpg` — 7 themed UI mockups (Nebula, Architectural, Future War, etc.)

## Overview

Build a React-based "PerBot Prompt Studio" UI with hot-swappable themes. The architecture follows a "Layout-Fixed, Style-Fluid" pattern where the core workflow and spatial layout remain constant while themes radically alter the aesthetic (colors, gradients, backgrounds, typography).

**Key Concept:** Users can swap "Theme Packs" that transform the entire UI aesthetic without breaking muscle memory or workflow.

**Tech Stack:**
- React + TypeScript
- Three.js or CSS Mesh Gradients for backgrounds
- Framer Motion for theme transitions
- CSS Variables for theme binding
- JSON-driven theme configuration

## Phase 1: Theme System Foundation

Build the core theming infrastructure.

- [ ] Create `theme.json` schema and TypeScript types
- [ ] Implement `ThemeProvider` context with CSS variable injection
- [ ] Build theme loader that parses JSON → CSS variables
- [ ] Create `useTheme()` hook for component access
- [ ] Implement theme switching with 500ms lerp transitions (framer-motion)
- [ ] Set up theme storage (localStorage persistence)
- [ ] Create 3 starter themes: Nebula (default), Neuromancer, ApexForge

**Deliverables:**
- `src/lib/theme/ThemeProvider.tsx`
- `src/lib/theme/useTheme.ts`
- `src/lib/theme/types.ts`
- `src/lib/theme/themeLoader.ts`
- `src/themes/nebula.json`
- `src/themes/neuromancer.json`
- `src/themes/apex-forge.json`

## Phase 2: Glass-First Component Library

Build the base component system with glass morphism.

- [ ] Create `GlassPanel` base component with theme-aware borders
- [ ] Create `GlowButton` with gradient rotation on hover
- [ ] Create `Chip` component for tag clouds
- [ ] Create `TextareaAutosize` wrapper with glass styling
- [ ] Create `StepperItem` with active glow state
- [ ] Create `AspectPill` selector component
- [ ] Create `WarningOverlay` for adult content flags
- [ ] Create `ThumbnailCard` for queue items

**Deliverables:**
- `src/components/GlassPanel.tsx`
- `src/components/GlowButton.tsx`
- `src/components/Chip.tsx`
- `src/components/GlassTextarea.tsx`
- `src/components/StepperItem.tsx`
- `src/components/AspectPill.tsx`
- `src/components/WarningOverlay.tsx`
- `src/components/ThumbnailCard.tsx`

## Phase 3: Background System

Implement the dynamic background layer.

- [ ] Create `BackgroundCanvas` component supporting multiple types:
  - Three.js mesh gradients
  - Video backgrounds
  - Static images
  - CSS mesh gradients (fallback)
- [ ] Implement blur layer (`backdrop-filter: blur(20px)`)
- [ ] Create background presets for each theme
- [ ] Add background transition animations
- [ ] Optimize for performance (lazy loading, GPU acceleration)

**Deliverables:**
- `src/components/BackgroundCanvas.tsx`
- `src/components/BlurLayer.tsx`
- `src/lib/background/meshGradient.ts`
- `src/lib/background/videoBackground.ts`
- `assets/bg/` directory with background assets

## Phase 4: Main Layout & Regions

Assemble the Nebula layout structure.

- [ ] Create `Header` with logo, theme selector, LoRAs, aspect, settings
- [ ] Create `LeftStepper` panel (Concept → Subject → Style → Safety → Generate)
- [ ] Create `ThoughtCanvas` central region:
  - Headline text (theme-aware)
  - Prompt textarea
  - Chip cloud
  - Generate button
- [ ] Create `LivePreview` panel:
  - Image display with aspect ratio constraint
  - Metadata display
  - Warning overlay integration
- [ ] Create `Queue` bottom bar with thumbnail carousel
- [ ] Wire up responsive behavior

**Deliverables:**
- `src/layouts/NebulaLayout.tsx`
- `src/regions/Header.tsx`
- `src/regions/LeftStepper.tsx`
- `src/regions/ThoughtCanvas.tsx`
- `src/regions/LivePreview.tsx`
- `src/regions/Queue.tsx`

## Phase 5: Theme Packs & Polish

Create additional themes and polish interactions.

- [ ] Create "Future War" theme (Terminator aesthetic)
- [ ] Create "ErosEngine" theme (adult/desire aesthetic)
- [ ] Create "LustEngine" theme (refined magenta glass)
- [ ] Create "Architectural" theme (warm isometric)
- [ ] Add theme preview cards in theme selector
- [ ] Implement "Holy-Shit" polish animations:
  - Active step outer glow
  - Generate button pulse
  - Queue item hover effects
  - Theme swap celebration animation
- [ ] Create theme export/import functionality
- [ ] Add custom theme editor (stretch goal)

**Deliverables:**
- `src/themes/future-war.json`
- `src/themes/eros-engine.json`
- `src/themes/lust-engine.json`
- `src/themes/architectural.json`
- `src/components/ThemeSelector.tsx`
- `src/components/ThemePreviewCard.tsx`

## Phase 6: LoRA Routing Integration

Integrate the JSON-driven prompt pipeline with LoRA routing for local image generation (ComfyUI/Flux/SD).

**Core Pipeline:**
- [ ] Define `SceneSpec` JSON schema (user intent: subject, pose, lighting, camera, style)
- [ ] Build `SceneSpec` → `PromptPackage` transformer with validation + policy gates
- [ ] Implement deterministic prompt templates (concrete: pose/framing/lighting/lens/DoF)
- [ ] Add "poetic fluff kill switch" with concreteness scoring
- [ ] Create Model Profiles abstraction (Flux vs SDXL vs SD1.5 defaults)

**LoRA Library & Router:**
- [ ] Create `loras/index.json` schema (id, path, size_mb, family, tags, triggers, recommended_weights)
- [ ] Build LoRA Indexer job (pull Civitai metadata via API, populate local index)
- [ ] Implement LoRA router selecting 1-3 LoRAs based on intent:
  - Camera intent (iphone, 35mm, on-camera flash)
  - Lighting intent (warm practical, window light, low light)
  - Texture intent (skin detail, film grain)
- [ ] Output LoRA assignments into `PromptPackage.loras[]`

**ComfyUI Workflow Patching:**
- [ ] Build workflow parser to identify LoRA apply nodes in ComfyUI JSON
- [ ] Implement programmatic LoRA filename + weight injection before queue submission
- [ ] Add batch-run optimization (group generations by LoRA to minimize swap overhead)

**QA & Compliance:**
- [ ] Create golden `SceneSpec` test suite
- [ ] Implement `PromptPackage` snapshot tests
- [ ] Add compliance report generation (pass/fail + risk score)
- [ ] Red-team validation for hard-fail constraints (policy engine)

**Deliverables:**
- `src/lib/prompt/SceneSpec.ts` (schema + types)
- `src/lib/prompt/PromptPackage.ts` (output schema)
- `src/lib/prompt/templateComposer.ts` (deterministic prompt builder)
- `src/lib/prompt/policyEngine.ts` (validation + compliance)
- `src/lib/lora/loraIndex.ts` (library management)
- `src/lib/lora/loraRouter.ts` (intent-based selection)
- `src/lib/comfyui/workflowPatcher.ts` (LoRA injection)
- `loras/index.json` (local LoRA catalog)

## Technical Notes

### Z-Axis Layering Strategy

```
Layer 3: Content (high-contrast text, buttons, interactive elements)
Layer 2: Blur (backdrop-filter on all panels)
Layer 1: Background (Three.js canvas or video)
```

### Theme Variable Mapping

```css
:root {
  --primary-accent: theme.visual_dna.palette.primary_accent;
  --secondary-accent: theme.visual_dna.palette.secondary_accent;
  --surface-bg: theme.visual_dna.palette.surface_bg;
  --border-stroke: theme.visual_dna.palette.border_stroke;
  --text-main: theme.visual_dna.palette.text_main;
  --glow-color: theme.visual_dna.palette.glow_color;
  --glass-blur: theme.visual_dna.effects.glass_blur;
  --border-radius: theme.visual_dna.effects.border_radius;
  --font-heading: theme.visual_dna.effects.font_heading;
  --font-body: theme.visual_dna.effects.font_body;
}
```

### Animation Specs

- Theme swap: 500ms color lerp via framer-motion
- Button hover: 200ms gradient rotation
- Step activation: 300ms glow fade-in
- Queue scroll: 150ms ease-out

## Dependencies

- React 18+
- TypeScript
- Three.js (for mesh gradient backgrounds)
- Framer Motion (for animations)
- Tailwind CSS (optional, for utility classes)

## Blockers

- None — perbot rig is onboarded (prefix: pb)

## Reference Materials

- PRD: `perbot/docs/ui-redesign-assets/` (moved from cipherphall)
- perbot-ui-redesign-plan.md: `perbot/plans/perbot-ui-redesign-plan.md`
- Theme variants documented in perbot-ui-redesign PRD
