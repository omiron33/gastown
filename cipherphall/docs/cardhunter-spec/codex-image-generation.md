# Codex CLI Image Generation Architecture

> Status: Planned
> Applies to: Phase 6 (AI Standee Factory) + Existing Image-to-3D Pipeline
> Key Change: Replace direct OpenAI API calls with Codex CLI queries

---

## Overview

Instead of calling the OpenAI image generation API directly with an API key, both the existing image-to-3D pipeline and the new 2D standee/sprite factory should query **Codex CLI** using **GPT-5.2 thinking** to generate images.

This provides:
- Centralized API key management through Codex
- Access to GPT-5.2 thinking for better prompt engineering
- Consistent image generation across all pipelines
- Audit trail through Codex session logs

---

## Architecture Change

### Current Architecture (to be replaced)

```
Asset Pipeline
    ↓
openai.ts (direct API call)
    ↓
POST https://api.openai.com/v1/images/generations
    ↓
Base64 image saved to assets/generated/
```

### New Architecture (Codex CLI)

```
Asset Pipeline
    ↓
codexImageGenerator.ts (new)
    ↓
Codex CLI subprocess: `codex query --model gpt-5.2-thinking`
    ↓
Codex generates image via internal API
    ↓
Image saved to appropriate location
```

---

## Implementation Details

### 1. Codex CLI Wrapper Module

Create `src/app/imageTo3d/codexGenerator.ts`:

```typescript
// src/app/imageTo3d/codexGenerator.ts
// Codex CLI-based image generation

import { invoke } from "@tauri-apps/api/tauri";

export type CodexImageRequest = {
  prompt: string;
  style: "standee" | "prop" | "character" | "environment";
  outputPath: string;
  count?: number; // 1-4 candidates
  size?: "1024x1024" | "1536x1024" | "1024x1536";
  background?: "transparent" | "opaque";
};

export type CodexImageResult = {
  success: boolean;
  imagePaths: string[];
  metadataPath: string;
  codexSessionId: string;
  error?: string;
};

/**
 * Generate images using Codex CLI with GPT-5.2 thinking
 *
 * This replaces direct OpenAI API calls, routing through Codex
 * for better prompt engineering and centralized key management.
 */
export async function generateImageViaCodex(
  request: CodexImageRequest
): Promise<CodexImageResult> {
  return invoke<CodexImageResult>("generate_image_via_codex", { request });
}
```

### 2. Tauri Command Implementation

Add to `src-tauri/src/commands/mod.rs`:

```rust
#[tauri::command]
pub async fn generate_image_via_codex(
    request: CodexImageRequest,
    app: tauri::AppHandle,
) -> Result<CodexImageResult, String> {
    // Spawn Codex CLI subprocess
    let output = Command::new("codex")
        .args([
            "query",
            "--model", "gpt-5.2-thinking",
            "--output-format", "json",
            "--task", "image-generation",
            "--prompt", &build_image_prompt(&request),
            "--save-to", &request.output_path,
        ])
        .output()
        .await
        .map_err(|e| format!("Failed to spawn codex: {}", e))?;

    // Parse result and return paths
    parse_codex_image_output(output, &request.output_path)
}
```

### 3. Prompt Engineering via Codex

The key advantage of using Codex with GPT-5.2 thinking is better prompt engineering. The system prompt should instruct Codex to:

```
You are generating images for a Card Hunter-style cyberpunk game.

For STANDEE requests:
- Generate 2D character art suitable for cardboard standee cutouts
- Crisp edges, suitable for alpha extraction
- Consistent art style: low-poly aesthetic, cyberpunk palette
- Character should be facing forward or 3/4 view
- Include subtle cardboard texture hints at edges

For PROP requests:
- Generate 2D prop sprites
- Clear silhouette, no complex backgrounds
- Consistent scale and perspective with standees

Output the image to the specified path and return metadata.
```

---

## Integration Points

### A. Existing Image-to-3D Pipeline

**File to modify:** `src/app/imageTo3d/openai.ts`

Replace:
```typescript
export async function generateCandidateImages(...)
```

With:
```typescript
import { generateImageViaCodex } from "./codexGenerator";

export async function generateCandidateImages(
  prompt: string,
  settings: ImageGenerationSettings
): Promise<ImageCandidate[]> {
  const result = await generateImageViaCodex({
    prompt,
    style: "character", // or derive from context
    outputPath: `assets/generated/images/${timestamp}`,
    count: settings.candidateCount,
    size: settings.size,
    background: settings.background,
  });

  return result.imagePaths.map((path, i) => ({
    path,
    index: i,
    selected: false,
  }));
}
```

### B. New 2D Standee Factory (Phase 6)

**New file:** `src/app/factory/standeeGenerator.ts`

```typescript
import { generateImageViaCodex } from "../imageTo3d/codexGenerator";
import { STANDEE_STYLE_PROMPTS } from "./prompts";

export async function generateStandeeSprite(
  entityType: "player" | "npc" | "enemy" | "ice",
  name: string,
  description: string
): Promise<StandeeGenerationResult> {
  const prompt = buildStandeePrompt(entityType, name, description);

  const result = await generateImageViaCodex({
    prompt,
    style: "standee",
    outputPath: `assets/standees/${entityType}/${slugify(name)}`,
    count: 4, // Generate 4 candidates for review
    size: "1024x1024",
    background: "transparent",
  });

  return {
    candidates: result.imagePaths,
    metadata: result.metadataPath,
    codexSession: result.codexSessionId,
  };
}
```

---

## Standee-Specific Prompts

### Base Style Prompt

```
Cyberpunk 2D character standee for tabletop game.
Art style: Clean vector-like illustration with cel shading.
Perspective: Front-facing or slight 3/4 turn.
Background: Transparent (alpha channel).
Edge quality: Crisp, suitable for cutout.
Color palette: Neon accents (cyan, magenta, orange) on dark bases.
Details: Visible tech augmentations, glowing elements.
Scale: Full body, head to feet visible.
Cardboard aesthetic: Subtle paper texture at edges (optional).
```

### Entity Type Variations

**Player Classes:**
```
- Decker: Hooded figure, neural interface visible, data streams
- Fixer: Street-smart appearance, multiple gadgets, confident pose
- Architect: Technical gear, holographic displays, defensive stance
```

**Enemy Types:**
```
- Grunt: Basic corporate security, standard gear, aggressive pose
- Elite: Heavy augmentation, glowing implants, intimidating
- Boss: Oversized presence, unique visual identity, dramatic lighting
```

**NPC Types:**
```
- Vendor: Shop keeper aesthetic, merchandise visible
- Contact: Shadowy figure, partial concealment
- Civilian: Regular clothing, background character feel
```

---

## Migration Path

### Phase 1: Create Codex Wrapper (Week 1)
- [ ] Create `codexGenerator.ts` module
- [ ] Implement Tauri command for Codex subprocess
- [ ] Add error handling and timeout logic
- [ ] Test with simple image generation

### Phase 2: Migrate Image-to-3D (Week 2)
- [ ] Update `openai.ts` to use Codex wrapper
- [ ] Preserve existing settings and cost tracking
- [ ] Test full pipeline: image → Tripo mesh
- [ ] Deprecate direct API key usage

### Phase 3: Standee Factory (Phase 6 of Card Hunter)
- [ ] Implement standee-specific prompts
- [ ] Create standee generation UI
- [ ] Build review/approval workflow
- [ ] Integrate with standee manifest

---

## Configuration

### Environment Variables

Remove:
```
OPENAI_API_KEY=sk-...  # No longer needed directly
```

Add:
```
CODEX_CLI_PATH=/usr/local/bin/codex  # Path to Codex CLI
CODEX_MODEL=gpt-5.2-thinking         # Model to use for image gen
```

### Codex CLI Requirements

The system assumes Codex CLI is installed and configured:
```bash
# Verify Codex is available
codex --version

# Verify model access
codex models list | grep gpt-5.2
```

---

## Error Handling

### Codex CLI Errors

```typescript
type CodexError =
  | { type: "cli_not_found"; message: string }
  | { type: "model_unavailable"; message: string }
  | { type: "generation_failed"; message: string; details: string }
  | { type: "timeout"; duration: number }
  | { type: "quota_exceeded"; message: string };
```

### Fallback Strategy

If Codex CLI fails, the system should:
1. Log the error with full context
2. Notify user via UI
3. NOT fall back to direct API (maintain single source of truth)
4. Suggest checking Codex configuration

---

## Benefits

1. **Centralized Key Management**: API keys managed by Codex, not scattered in env vars
2. **Better Prompts**: GPT-5.2 thinking can iterate on prompts before generation
3. **Audit Trail**: All generations logged in Codex sessions
4. **Consistency**: Same model and settings across all pipelines
5. **Future-Proof**: Easy to upgrade models as Codex evolves

---

## Files to Create/Modify

### New Files
- `src/app/imageTo3d/codexGenerator.ts`
- `src/app/factory/standeeGenerator.ts`
- `src/app/factory/prompts.ts`
- `docs/cardhunter-spec/codex-image-generation.md` (this file)

### Modified Files
- `src/app/imageTo3d/openai.ts` → delegate to codexGenerator
- `src-tauri/src/commands/mod.rs` → add codex command
- `src/app/assetPipeline/catalogImageQueue.ts` → use new generator
