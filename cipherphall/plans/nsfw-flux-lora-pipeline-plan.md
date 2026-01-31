# NSFW Flux LoRA Pipeline Plan

**Status:** archived (feature-flagged OFF)
**Priority:** P0

> **Note:** All NSFW functionality is now behind the `ENABLE_NSFW` feature flag
> (default: `false`). To re-enable, set `ENABLE_NSFW = true` in:
> - `src/app/imageTo3d/backend.ts` (TypeScript frontend)
> - `src-tauri/src/commands/mod.rs` (Rust backend, `const ENABLE_NSFW: bool`)
**Rig:** perbot + omipc
**Created:** 2026-01-24
**Updated:** 2026-01-24

## Definition of Done

**Phase 1 DoD:** First successful uncensored image generated via perbot → ComfyUI with Flux + NSFW Master Flux LoRA

**Phase 2 DoD:** Kick off persona generation workflow to completion - train custom LoRA for character consistency, generate images with trained persona

## Summary

Wire up the NSFW Flux LoRA pipeline end-to-end, then extend with persona LoRA training for character consistency across generations.

## Context

- **omipc ComfyUI:** Running on 100.116.109.96:8188 (RTX 3080 Ti, 12GB VRAM)
- **Flux checkpoint:** `fluxedUpFluxNSFW_70FP16.safetensors` installed
- **LoRAs:** NSFW_master.safetensors installed and working ✅
- **perbot:** Has workflow patcher (`src/lib/lora/workflow.ts`) ready for LoRA injection
- **Flux Trainer:** ComfyUI-FluxTrainer installed (needs restart to load nodes)
- **Persona Training:** Training dirs ready at `C:\ComfyUI\training\personas\`

---

## MILESTONE 1: Basic NSFW Generation (DoD: First uncensored image)

### Phase 1.1: Download LoRA to omipc ✅
- [x] Get CivitAI API token configured in perbot `.env.local`
- [x] Download NSFW Master Flux `.safetensors` (model version 746602)
- [x] Transfer to omipc: `C:\ComfyUI\models\loras\`
- [x] Verify LoRA appears in ComfyUI object_info

**Validation:** ✅ LoRA visible in object_info

### Phase 1.2: Create Flux + LoRA Workflow ✅
- [x] Create base Flux txt2img workflow JSON for omipc
- [x] Test base workflow generates (without LoRA)
- [x] Add LoraLoader node configuration
- [x] Set strength_model: 0.8, strength_clip: 0.8
- [x] Save as reusable workflow template in perbot

**Validation:** ✅ Visual workflow saved to `flux_nsfw_lora.json` in ComfyUI workflows

### Phase 1.3: Wire perbot → ComfyUI ✅
- [x] Ensure perbot can reach ComfyUI at `NEXT_PUBLIC_QUEUE_API_BASE`
- [x] Update perbot DB entry for NSFW Master Flux with correct `file_path`
- [x] Mark LoRA as `available: true` in DB
- [x] Test workflow patcher injects LoRA correctly

**Validation:** ✅ DB updated, LoRA available

### Phase 1.4: End-to-End Test ✅
- [x] Create test prompt: "photorealistic nude woman, explicit details, uncensored"
- [x] Queue via perbot UI or API
- [x] Verify image generates without censorship artifacts
- [x] Confirm LoRA trigger words injected

**Validation:** ✅ Generated `nsfw_test_00001_.png` (922KB, 1024x1024)

**🎯 MILESTONE 1 COMPLETE** ✅

---

## MILESTONE 2: Persona Generation Workflow (DoD: Train + generate with custom persona)

### Phase 2.1: Install Flux Trainer on omipc ✅
- [x] Install ComfyUI Flux Trainer via ComfyUI Manager
- [x] Verify CUDA 11.8+ and torch 2.0+ for 3080 Ti
- [x] Create training directories (`C:\ComfyUI\training\personas\`, `outputs\`)
- [x] Install Python dependencies (accelerate, bitsandbytes, etc.)
- [x] Restart ComfyUI to load FluxTrainer nodes ✅ (2026-01-27)

**Validation:** ✅ FluxTrainer nodes loaded: TrainLoraNode, MakeTrainingDataset, SaveTrainingDataset, LoadTrainingDataset
**Example workflow:** `C:\ComfyUI\custom_nodes\ComfyUI-FluxTrainer\example_workflows\flux_lora_train_example01.json`

### Phase 2.2: Prepare Persona Dataset
- [ ] Create dataset folder structure on omipc: `C:\ComfyUI\training\personas\<name>\`
- [ ] Collect/generate 10-50 diverse images of target persona
- [ ] Caption images with BLIP or manual (face, body, pose descriptions)
- [ ] Validate images: various angles, poses, explicit variations
- [ ] Create trigger word: `persona_<name>`

**Validation:** Dataset folder has 10+ captioned images

### Phase 2.3: Train Persona LoRA
- [ ] Configure training params:
  - Base model: fluxed_up_7.1_fp16 or Chroma
  - Resolution: 512-768 (fit 12GB VRAM)
  - Batch size: 1-2
  - Epochs: 5-10
  - Steps: 2000-3000
  - Learning rate: 1e-4
  - Optimizer: AdamW8bit
- [ ] Start training (expect 30-60 mins on 3080 Ti)
- [ ] Monitor with nvidia-smi for OOM
- [ ] Save trained LoRA to `C:\ComfyUI\models\loras\persona_<name>.safetensors`

**Validation:** Training completes, LoRA file exists (100-500MB)

### Phase 2.4: Test Persona Consistency
- [ ] Load persona LoRA in ComfyUI workflow
- [ ] Generate 5+ variations with different prompts:
  - Different poses
  - Different scenes/backgrounds
  - Different clothing/states
  - Explicit NSFW scenes
- [ ] Evaluate 90%+ likeness consistency across generations
- [ ] Stack with NSFW Master Flux for explicit content

**Validation:** Generated images show unmistakable character consistency

### Phase 2.5: Wire Persona Training to perbot
- [ ] Add persona training API endpoint in perbot
- [ ] Create training queue/status tracking
- [ ] Add trained persona to LoRA library (source: "custom")
- [ ] Enable persona selection in generation UI

**Validation:** Can trigger persona training from perbot, use result in generations

**🎯 MILESTONE 2 COMPLETE when Phase 2.5 passes**

---

## MILESTONE 3: UI Integration (Post-MVP)

### Phase 3.1: LoRA Selection UI ✅
- [x] LoRA browser at /persona works with available LoRAs
- [x] Selected LoRAs applied to generation runs
- [x] LoRA strength slider in UI
- [x] Multiple LoRA stacking (up to 3)

### Phase 3.2: Persona Management UI 🟡
- [x] Persona creation wizard (modal form)
- [ ] Dataset upload/management
- [ ] Training progress monitoring
- [x] Persona library browser (card-based selector)

---

## Technical Notes

### omipc paths
```
ComfyUI checkpoints: C:\ComfyUI\models\checkpoints\
ComfyUI LoRAs: C:\ComfyUI\models\loras\
ComfyUI output: C:\ComfyUI\output\
Training datasets: C:\ComfyUI\training\personas\
```

### CivitAI Download URLs
```
NSFW Master Flux: https://civitai.com/api/download/models/746602?token=YOUR_TOKEN
Pony NSFW Style: https://civitai.com/api/download/models/756686?token=YOUR_TOKEN
```

### Persona LoRA Training Params (3080 Ti optimized)
```toml
base_model = "fluxed_up_7.1_fp16.safetensors"
resolution = 512  # or 768 if VRAM allows
batch_size = 1
epochs = 5-10
steps = 2000-3000
learning_rate = 1e-4
optimizer = "AdamW8bit"
trigger_word = "persona_<name>"
expected_time = "30-60 minutes"
output_size = "100-500MB"
```

### Alternative: Kohya_ss GUI
If ComfyUI Flux Trainer has issues:
```bash
git clone https://github.com/bmaltais/kohya_ss
cd kohya_ss
# Follow Windows setup instructions
# Same training params, native Windows support
```

### Workflow Patcher Integration
The existing `patchWorkflowWithLoras()` in `src/lib/lora/workflow.ts`:
- Finds UNETLoader (Flux) or CheckpointLoaderSimple
- Chains LoraLoader nodes (supports persona + NSFW stacking)
- Rewires model/clip references
- Injects trigger words into prompt

### LoRA DB Entry Update
```sql
-- For downloaded LoRA
UPDATE perbot_loras
SET available = true, file_path = 'NSFW_master.safetensors'
WHERE name = 'NSFW MASTER FLUX';

-- For trained persona
INSERT INTO perbot_loras (name, trigger_words, base_model, source, file_path, ...)
VALUES ('Persona: <name>', ARRAY['persona_<name>'], 'flux', 'custom', 'persona_<name>.safetensors', ...);
```

---

## Backlog (Post-MVP)

1. **Pony NSFW Style LoRA** - Second required LoRA for stylized content
2. **SDXL/Pony models** - Per PRD backlog for better anatomy
3. **Chroma checkpoint** - Alternative uncensored base model
4. **Hunyuan DiT** - DiT-based alternative per PRD
5. **Remaining 8 LoRAs** - From seeded library
6. **InstantID for SDXL** - Better character consistency on Pony
7. **IPAdapter** - Reference image control post-training
8. **DMD2** - Speed optimization via LoRA stacking

---

## Risks

| Risk | Mitigation |
|------|------------|
| CivitAI auth requires browser login | Try API token first, manual download fallback |
| VRAM OOM during training | Lower resolution (512), batch 1, fp8 base |
| Training drift (persona doesn't look right) | More images (30-50), better captions, lower LR |
| Workflow JSON format changes | Pin ComfyUI version, test after updates |

---

## Success Criteria

### Milestone 1 (Basic Generation)
- ✅ Flux base model running
- ✅ NSFW Master Flux LoRA applied
- ✅ Uncensored explicit output
- ✅ Triggered via perbot pipeline

### Milestone 2 (Persona Generation)
- ✅ Flux Trainer installed and working
- ✅ Persona LoRA trained in 30-60 mins
- ✅ 90%+ likeness consistency across 5+ scenes
- ✅ Persona + NSFW LoRA stacking works
- ✅ Can trigger training from perbot
