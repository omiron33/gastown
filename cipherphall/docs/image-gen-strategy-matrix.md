# Image Generation Strategy Matrix

> Comprehensive analysis of all image generation paths across scenarios, providers, and constraints.
> Last updated: 2026-01-24

---

## Executive Summary

| Scenario | Recommended Primary | Fallback | Why |
|----------|---------------------|----------|-----|
| **Cipherphall Assets** | Gemini Nano Banana Pro (batch) | Replicate Flux | Best cost/quality, no local GPU needed |
| **Uncensored/Adult** | Local ComfyUI + LoRAs | None (cloud won't do it) | Privacy + policy compliance |
| **Music Video Frames** | Replicate Flux.1-dev | Local Flux | Quality + consistency for video |
| **Custom LoRA Work** | Local ComfyUI | RunPod (GPU rental) | LoRA loading requires full control |
| **Quick Iteration** | Grok or Gemini Nano | OpenAI low | Speed over quality |

---

## Scenario Breakdown

### 1. Cipherphall Game Assets (Standees, Textures, Icons)

**Requirements:** Medium-high quality, batch volume (50-500 imgs), game-appropriate, no NSFW

| Provider | Cost/100 imgs | Quality | Batch? | LoRA? | Verdict |
|----------|---------------|---------|--------|-------|---------|
| Gemini Nano Banana (batch) | $1.95 | Good | ✓ | ✗ | **Best for drafts** |
| Gemini Nano Banana Pro (batch) | $6.70 | Excellent | ✓ | ✗ | **Best for production** |
| Replicate Flux.1-schnell | $0.30-1.00 | Very Good | ~ | ✗ | Fast iteration |
| Replicate Flux.1-dev | $2-5 | Excellent | ~ | ✗ | Hero assets |
| OpenAI gpt-image-1.5 low | $0.90 | Fair | ✗ | ✗ | Budget only |
| Local ComfyUI | $0 (electricity) | Variable | ✓ | ✓ | When GPU available |

**Recommendation:** Gemini Pro batch for most assets. Replicate Flux for key art. Local when GPU is free.

---

### 2. Uncensored/Adult Image Generation (Perbot)

**Requirements:** NSFW capable, privacy-critical, custom LoRAs, no cloud logging

| Provider | NSFW? | Privacy | LoRA? | Cost | Verdict |
|----------|-------|---------|-------|------|---------|
| **Local ComfyUI** | ✓ Full | ✓ Total | ✓ Full | $0 | **Only viable option** |
| RunPod (your container) | ✓ Your rules | ~ Logs exist | ✓ | ~$0.50/hr | Backup if no local GPU |
| Gemini | ✗ Blocked | ✗ | ✗ | — | Won't work |
| OpenAI | ✗ Blocked | ✗ | ✗ | — | Won't work |
| Grok | ✗ Mostly blocked | ✗ | ✗ | — | Won't work |
| Replicate | ~ Some models | ✗ Logged | ~ | — | Risky, inconsistent |

**Recommendation:** Local only. No cloud provider will reliably serve uncensored content. RunPod with your own container if you need remote GPU.

**Privacy Notes:**
- Cloud APIs log prompts and may retain images
- Local = zero external exposure
- RunPod logs exist but you control the container
- Never use cloud for content you wouldn't want leaked

---

### 3. Music Video Generation (Starter Frames)

**Requirements:** High consistency, style coherence across frames, potential img2img, high quality

| Provider | Quality | Consistency | img2img? | Cost/Frame | Verdict |
|----------|---------|-------------|----------|------------|---------|
| **Replicate Flux.1-dev** | Excellent | Good | ✓ | $0.02-0.05 | **Best cloud option** |
| **Local Flux** | Excellent | Excellent | ✓ | $0 | **Best if GPU available** |
| Gemini Pro | Very Good | Fair | ✗ | $0.067 | Inconsistent style |
| OpenAI | Good | Fair | ✗ | $0.133 | Not ideal for video |
| Runway/Pika | Video-native | — | — | $0.05+ | Consider for actual video |

**Recommendation:** Local Flux if possible (best consistency). Replicate Flux.1-dev if cloud needed. Consider Runway/Pika for actual video gen, not just frames.

---

### 4. Custom LoRA Workflows

**Requirements:** Load arbitrary LoRAs, swap on the fly, mix multiple LoRAs, full control

| Provider | LoRA Support | Swap Speed | Library Size | Cost | Verdict |
|----------|--------------|------------|--------------|------|---------|
| **Local ComfyUI** | ✓ Full | Instant | Unlimited | $0 | **Only full solution** |
| **RunPod Serverless** | ✓ Your container | Cold start | Limited by storage | ~$0.02/img | Cloud alternative |
| HuggingFace Endpoints | ~ Custom deploy | Slow | Fixed | $1.30/hr | Complex setup |
| Replicate | ✗ Fixed models | — | — | — | No custom LoRAs |
| Gemini/OpenAI/Grok | ✗ None | — | — | — | No LoRA support |

**LoRA Library Considerations:**
- Average LoRA: 50-500MB
- 100 LoRAs = 15-25GB storage
- Swap time local: <1 second
- Swap time cloud: depends on cold start

**Recommendation:** Local ComfyUI is the only real option for dynamic LoRA work. Cloud doesn't support it without custom containers.

---

## Master Comparison Grid

### Cost Analysis (Per Image @ 1024×1024)

| Provider | Model | Interactive | Batch | Setup Cost |
|----------|-------|-------------|-------|------------|
| OpenAI | gpt-image-1.5 low | $0.009 | — | $0 |
| OpenAI | gpt-image-1.5 high | $0.133 | — | $0 |
| Gemini | Nano Banana | $0.039 | $0.0195 | $0 |
| Gemini | Nano Banana Pro | $0.134 | $0.067 | $0 |
| Grok | grok-2-image | $0.07 | — | $0 |
| Replicate | Flux.1-schnell | ~$0.003 | — | $0 |
| Replicate | Flux.1-dev | ~$0.02-0.05 | — | $0 |
| HuggingFace | Flux.1-dev endpoint | ~$0.013/img | ~$0.007/img | $0 |
| RunPod | A100 hourly | ~$0.02/img | ~$0.01/img | $0 |
| Local | Any | $0 | $0 | GPU: $500-2000 |

### Quality Rankings (1-10)

| Provider | Photorealism | Illustration | Text Render | Prompt Adherence | Consistency |
|----------|--------------|--------------|-------------|------------------|-------------|
| Flux.1-dev | 9 | 9 | 8 | 9 | 8 |
| Gemini Pro | 8 | 8 | 7 | 8 | 7 |
| Grok | 8 | 7 | 6 | 7 | 6 |
| OpenAI high | 7 | 7 | 6 | 7 | 8 |
| Gemini Nano | 7 | 7 | 6 | 7 | 7 |
| Flux.1-schnell | 7 | 8 | 6 | 7 | 7 |
| OpenAI low | 5 | 5 | 4 | 5 | 6 |
| SD 1.5 | 5 | 6 | 3 | 5 | 5 |
| SDXL | 7 | 8 | 5 | 7 | 7 |

### Privacy & Control

| Provider | Prompt Logging | Image Retention | Your Data Used for Training | Full Control |
|----------|----------------|-----------------|----------------------------|--------------|
| **Local** | ✗ None | ✗ None | ✗ No | ✓ Total |
| RunPod | ~ Minimal | ~ Your storage | ✗ No | ✓ High |
| Replicate | ✓ Yes | ~ Temporary | ? Unclear | ~ Limited |
| HuggingFace | ✓ Yes | ~ Temporary | ? Unclear | ~ Limited |
| OpenAI | ✓ Yes | ✓ 30 days | ~ Opt-out available | ✗ None |
| Gemini | ✓ Yes | ✓ Yes | ✓ Yes (free tier) | ✗ None |
| Grok | ✓ Yes | ? Unknown | ? Unknown | ✗ None |

### Integration Complexity

| Provider | API Quality | Auth Complexity | SDK/Tooling | Batch Support | Error Handling |
|----------|-------------|-----------------|-------------|---------------|----------------|
| OpenAI | Excellent | Simple (API key) | Best-in-class | ✗ | Excellent |
| Gemini | Very Good | Simple (API key) | Good | ✓ Native | Good |
| Grok | Good | API key + quota | Basic | ✗ | Fair |
| Replicate | Very Good | Simple (API key) | Good | ~ Webhooks | Good |
| HuggingFace | Good | Token-based | Good | ✓ | Fair |
| Local ComfyUI | N/A | None | Complex | ✓ | DIY |

### Computing Overhead

| Option | Hardware Required | Setup Time | Maintenance | Always Available |
|--------|-------------------|------------|-------------|------------------|
| Cloud APIs | None | Minutes | None | ✓ |
| Replicate | None | Minutes | None | ✓ |
| HuggingFace Endpoints | None | Hours | Low | ✓ (if running) |
| RunPod Serverless | None | Hours | Medium | ✓ |
| RunPod Pod | None | Minutes | Low | When running |
| **Local (your Mac)** | M1/M2/M3 | Hours | Medium | When on |
| **Local (dedicated GPU)** | RTX 3090+ | Days | High | When on |

**Your Current Setup:**
- Mac with M-series chip: Can run SDXL/Flux slowly
- No dedicated GPU box (assumed)
- Cloud-first makes sense for volume

---

## Decision Matrix by Constraint

### "I need it cheap"
1. OpenAI low ($0.009) — lowest per-image, worst quality
2. Replicate Schnell ($0.003) — fast, decent quality
3. Gemini Nano batch ($0.0195) — best value for volume
4. Local — free if you have hardware

### "I need it fast"
1. Replicate Schnell — 1-2 seconds
2. Grok — 2-3 seconds
3. OpenAI — 3-5 seconds
4. Gemini — 5-10 seconds
5. Local Flux (M-series) — 30-60 seconds

### "I need the best quality"
1. Flux.1-dev (local or Replicate)
2. Gemini Nano Banana Pro
3. Midjourney (if willing to use Discord)
4. Grok (good aesthetics, less control)

### "I need privacy"
1. Local ComfyUI — only option for total privacy
2. RunPod with your container — you control logs
3. Everything else logs your prompts

### "I need custom LoRAs"
1. Local ComfyUI — only real option
2. RunPod with custom container — cloud alternative
3. Nothing else supports arbitrary LoRAs

### "I need NSFW"
1. Local ComfyUI — only option
2. RunPod (your container) — backup
3. Cloud APIs will refuse or ban you

---

## Recommended Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                    Image Generation Router                       │
├─────────────────────────────────────────────────────────────────┤
│                                                                  │
│  ┌──────────────┐    ┌──────────────┐    ┌──────────────┐      │
│  │  Cipherphall │    │    Perbot    │    │ Music Video  │      │
│  │    Assets    │    │   (Adult)    │    │   Frames     │      │
│  └──────┬───────┘    └──────┬───────┘    └──────┬───────┘      │
│         │                   │                   │               │
│         ▼                   ▼                   ▼               │
│  ┌──────────────┐    ┌──────────────┐    ┌──────────────┐      │
│  │ Gemini Batch │    │Local ComfyUI │    │Replicate Flux│      │
│  │   (Pro)      │    │  + LoRAs     │    │   .1-dev     │      │
│  └──────────────┘    └──────────────┘    └──────────────┘      │
│         │                   │                   │               │
│         ▼                   ▼                   ▼               │
│  ┌─────────────────────────────────────────────────────┐       │
│  │              Unified Artifact Storage                │       │
│  │         (metadata, cost tracking, ratings)           │       │
│  └─────────────────────────────────────────────────────┘       │
│                                                                  │
└─────────────────────────────────────────────────────────────────┘
```

---

## Action Items

### Immediate (Before Implementation)
- [ ] Run 10-prompt benchmark across Gemini Pro, Grok, Replicate Flux
- [ ] Test Gemini batch API end-to-end
- [ ] Verify local ComfyUI setup on your Mac
- [ ] Document actual costs vs advertised

### Short-term (Council Runner Phase 3)
- [ ] Build unified image router with backend selection
- [ ] Implement cost estimation before execution
- [ ] Create artifact storage with provider metadata

### Medium-term (Perbot LoRA Phase)
- [ ] Set up local ComfyUI with LoRA hot-swap
- [ ] Build LoRA library index
- [ ] Create SceneSpec → ComfyUI workflow pipeline

### Long-term (System-Wide)
- [ ] Evaluate dedicated GPU box vs continued cloud reliance
- [ ] Consider RunPod serverless for burst capacity
- [ ] Build cost dashboard across all projects

---

## Open Questions for Your Decision

1. **GPU Investment:** Worth buying a dedicated GPU box ($1500-3000) or stay cloud-first?
2. **Perbot Priority:** How soon do you need uncensored gen working? (Blocks on local setup)
3. **Quality Bar:** For cipherphall assets, is Gemini Nano good enough or must we use Pro?
4. **Batch Latency:** Gemini batch may take 5-30 minutes — acceptable for asset pipeline?
5. **LoRA Library:** How many LoRAs do you expect to maintain? (Affects storage planning)

---

## References

- [OpenAI Image API](https://platform.openai.com/docs/guides/images)
- [Gemini Image Generation](https://ai.google.dev/gemini-api/docs/image-generation)
- [Gemini Pricing](https://ai.google.dev/gemini-api/docs/pricing)
- [xAI Grok Image API](https://docs.x.ai/docs/guides/image-generations)
- [Replicate Flux Models](https://replicate.com/black-forest-labs)
- [RunPod Pricing](https://www.runpod.io/pricing)
- [ComfyUI](https://github.com/comfyanonymous/ComfyUI)
