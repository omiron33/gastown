# Council Runner - Multi-Provider Prompt Runner Plan

---
title: "Council Runner - Multi-Provider Prompt Runner"
formula: "council-runner"
type: gastown-plan
version: 1
priority: 45
status: backlog
rig: council-runner (future)
convoy:
  name: "Council Runner"
  threat_level: "standard"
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
---

> Status: Backlog (Future Rig)
> Priority: P3
> Created: 2026-01-24
> Rig: council-runner (not yet onboarded)

## Reference Materials (plans/backlog/council-runner/)

**PRDs:**
- `PRD.md` — Multi-Provider Prompt Runner PRD v0.3 (16k)

**Analysis:**
- `docs/image-gen-strategy-matrix.md` — Comprehensive image gen strategy covering all scenarios, costs, privacy, LoRA support

## Overview

A **local-first Next.js app** that runs the same prompt through multiple AI backends and compares outputs side-by-side. Council-style execution for prompt engineering and model comparison.

**Core Concept:** One prompt → many providers → side-by-side comparison with unified metadata, cost tracking, and artifact management.

**Tech Stack:**
- Next.js (React)
- SQLite (Prisma) for persistence
- SSE for streaming
- Provider adapters for CLI and API backends

## Supported Providers

### Text/LLM Backends
| Provider | Type | Streaming | Notes |
|----------|------|-----------|-------|
| Claude CLI | CLI | ✓ | Local execution |
| Codex CLI | CLI | ✓ | Local execution |
| Gemini CLI | CLI | ✓ | Local execution |
| Grok (xAI) | API | ✓ | Direct API adapter |
| Ollama | CLI | ✓ | Local LLM |

### Image Backends
| Provider | Model | Cost/Image | Notes |
|----------|-------|------------|-------|
| OpenAI | gpt-image-1.5 | $0.009-$0.133 | Quality tiers |
| Gemini | gemini-2.5-flash-image | ~$0.039 | Nano Banana |
| Gemini | gemini-3-pro-image-preview | ~$0.134 | Nano Banana Pro, 1K/2K/4K |
| xAI Grok | grok-2-image | $0.07 | No size control |
| Local | ComfyUI/SD | varies | User configured |

## Phase 1: Project Setup & Provider Detection

- [ ] Initialize Next.js project with TypeScript
- [ ] Set up SQLite with Prisma schema
- [ ] Create provider adapter interface
- [ ] Implement CLI detection (claude, codex, gemini, ollama)
- [ ] Create Providers screen with:
  - Installed/Missing status
  - Auth OK/Unknown status
  - Test button
  - Enable toggle

**Deliverables:**
- `src/lib/providers/adapter.ts` — Provider interface
- `src/lib/providers/detect.ts` — CLI detection
- `src/app/providers/page.tsx` — Providers screen
- `prisma/schema.prisma` — Database schema

## Phase 2: Text Prompt Runner

- [ ] Create prompt editor with:
  - System prompt (optional)
  - Variables (key/value replacement)
  - Temperature/top_p controls
  - Max tokens control
- [ ] Implement parallel execution orchestration
- [ ] Build CLI adapters (spawn with args, no shell eval)
- [ ] Build Grok API adapter
- [ ] Create Runner screen with side-by-side panes
- [ ] Implement SSE streaming for live output
- [ ] Add cancel per-provider and cancel-all

**Deliverables:**
- `src/lib/providers/claude.ts`
- `src/lib/providers/codex.ts`
- `src/lib/providers/gemini.ts`
- `src/lib/providers/grok.ts`
- `src/lib/providers/ollama.ts`
- `src/lib/orchestrator.ts`
- `src/app/runner/page.tsx`

## Phase 3: Tool Execution & Image Generation

- [ ] Create tool abstraction layer
- [ ] Implement `image.generate` request schema
- [ ] Build image backend adapters:
  - OpenAI gpt-image-1.5
  - Gemini Nano Banana / Pro
  - Grok image
  - Local endpoint
- [ ] Create Image Compare screen:
  - Prompt box + config
  - Backend selector
  - Grid results (2-6 tiles)
  - Click-to-zoom, download, metadata
- [ ] Add cost estimation before execution
- [ ] Store artifacts with metadata

**Deliverables:**
- `src/lib/tools/router.ts`
- `src/lib/tools/image.ts`
- `src/app/image-compare/page.tsx`
- Artifact storage system

## Phase 4: History & Persistence

- [ ] Implement run history storage
- [ ] Create History screen with filters
- [ ] Build run detail view (text + images)
- [ ] Add export functionality (zip bundle):
  - Prompt + configs JSON
  - Per-provider outputs
  - Artifacts folder
  - Rating data
- [ ] Optional rating panel for images:
  - Prompt adherence (1-5)
  - Text rendering (1-5)
  - Aesthetic (1-5)
  - Notes field
  - "Winner" tag

**Deliverables:**
- `src/app/history/page.tsx`
- `src/lib/export.ts`
- Rating UI components

## Phase 5: Polish & Worktree Integration

- [ ] Text diff view (compare any two outputs)
- [ ] Prompt presets/profiles
- [ ] Benchmark prompt suites
- [ ] Worktree-aware execution:
  - Detect git worktrees
  - Run prompts in worktree context
  - Track which worktree produced which output
- [ ] Council mode UI:
  - Select multiple providers as "council members"
  - Aggregate/vote on outputs
  - Synthesize consensus response
- [ ] Settings screen with credential management

**Deliverables:**
- Diff view component
- Worktree detection
- Council aggregation logic
- Settings page

## Technical Notes

### Provider Adapter Interface

```typescript
export interface ProviderAdapter {
  id: string;
  displayName: string;
  kind: "cli" | "api";
  capabilities: {
    streaming: boolean;
    toolCalls: boolean;
    images: boolean;
  };
  test(): Promise<void>;
  run(req: ProviderRunRequest, emit: (e: ProviderRunEvent) => void): Promise<void>;
}
```

### Safe CLI Execution

- Use `spawn(cmd, args, { env })` — never shell strings
- Add timeouts and cancellation
- Capture stdout/stderr incrementally
- Explicit allowlist of executable paths

### Storage Schema

```
Provider
Run
ProviderRun
ToolInvocation
Artifact
Rating
```

## Blockers

- **Rig not onboarded** — council-runner repo needs to be created and added as a Gastown rig
- Use `gt rig create council-runner /path/to/repo --prefix cr` once repo exists

## Integration with Gastown

- Could integrate with Gastown convoys for batch prompt runs
- Provider runs could be logged as beads
- Worktree support aligns with Gastown's parallel execution model

## Cost/Quality Analysis (System-Wide Image Generation)

This analysis informs both council-runner and cipherphall's asset pipeline. Goal: identify best backend for high-volume asset generation without local GPU dependency.

### Integration Complexity (Engineering Reality)

| Backend | API Quality | Auth | Controls | Best For |
|---------|-------------|------|----------|----------|
| **Gemini Nano Banana** | Clean REST, clear params | API key | Size, aspect, batch mode | Background gen, cost pipelines, side-by-side UI |
| **Grok Image** | xAI ecosystem | API key + quota gating | Fewer knobs (no size/quality) | Rapid iteration, expect regressions |
| **OpenAI gpt-image-1.5** | Best tooling ergonomics | API key | Quality tiers, sizes | Stable/predictable, weakest visual fidelity |
| **HuggingFace Inference** | Serverless endpoints | API token | Model-dependent | Big models (Flux), pay-per-use |
| **Replicate** | Simple REST | API token | Model-dependent | Easy Flux/SDXL access, per-second billing |
| **RunPod/Modal** | GPU rental | Account | Full control | Batch jobs, custom pipelines |

### Cost Matrix (Per Image @ ~1024×1024)

| Backend | Model | Interactive | Batch | Notes |
|---------|-------|-------------|-------|-------|
| OpenAI | gpt-image-1.5 low | $0.009 | — | Cheapest "premium", but lowest quality |
| OpenAI | gpt-image-1.5 high | $0.133 | — | Parity with Gemini Pro |
| **Gemini** | Nano Banana | $0.039 | **$0.0195** | 50% batch discount, big win for pipelines |
| **Gemini** | Nano Banana Pro | $0.134 | **$0.067** | 50% batch discount, high fidelity |
| Grok | grok-2-image | $0.07 | — | No batch, no size control |
| HuggingFace | Flux.1-dev | ~$0.01-0.05 | ~$0.005-0.02 | Serverless inference, varies by load |
| Replicate | Flux.1-schnell | ~$0.003 | — | Per-second billing, fast |
| Replicate | Flux.1-dev | ~$0.02-0.05 | — | Higher quality, slower |
| RunPod | A100 hourly | ~$0.01-0.02/img | ~$0.005/img | $1.99/hr, amortized over batch |

### Quality Rankings (Subjective, High-Fidelity Use Cases)

1. **Flux.1-dev** (HuggingFace/Replicate) — Best overall quality, prompt adherence, text rendering
2. **Gemini Nano Banana Pro** — Excellent quality, good text, native API
3. **Grok grok-2-image** — Strong aesthetics, less control
4. **OpenAI gpt-image-1.5 high** — Stable but weaker at high fidelity
5. **Gemini Nano Banana** — Good for volume, lower fidelity than Pro
6. **OpenAI gpt-image-1.5 low** — Budget option, noticeable quality drop

### Batch Generation Recommendations (Cipherphall Asset Pipeline)

For generating 50-500 assets (standees, textures, concept art):

| Volume | Recommended | Cost (100 imgs) | Why |
|--------|-------------|-----------------|-----|
| Quick iteration | Gemini Nano Banana batch | ~$1.95 | Fast, cheap, good enough for drafts |
| Production quality | Gemini Nano Banana Pro batch | ~$6.70 | Best cost/quality ratio with batch discount |
| Maximum quality | Flux.1-dev via Replicate | ~$2-5 | Best results, slightly more complex |
| Budget constrained | OpenAI low + Replicate Schnell | ~$0.90-1.20 | Mix cheap options |

### Cloud GPU Offloading (Flux/SDXL at Scale)

For big models without local hardware:

| Service | Model | Setup | Cost | Throughput |
|---------|-------|-------|------|------------|
| **HuggingFace Inference Endpoints** | Flux.1-dev | Deploy endpoint | ~$1.30/hr (A10G) | ~100 imgs/hr |
| **Replicate** | Flux.1-dev | Zero setup | ~$0.02-0.05/img | On-demand |
| **RunPod Serverless** | Any | Container config | ~$0.01-0.02/img | Auto-scale |
| **Modal** | Any | Python decorator | ~$0.01/img | Easy Python integration |
| **Banana.dev** | Any | Container | ~$0.01-0.02/img | Cold starts |

**Recommendation for Cipherphall:**
- **Primary:** Gemini Nano Banana Pro batch for most assets (best API, 50% batch discount)
- **High-fidelity:** Replicate Flux.1-dev for hero assets, key art
- **Fallback:** Local ComfyUI when available

### Diagnosis Tasks (Pre-Implementation)

Before finalizing image backend selection:

- [ ] Run 10-prompt benchmark across all backends (same prompts)
- [ ] Measure: latency, actual cost, image dimensions, prompt adherence (1-5), text quality (1-5)
- [ ] Test Gemini batch API end-to-end (queue → poll → retrieve)
- [ ] Test Replicate Flux.1-dev latency and cold start times
- [ ] Document actual costs vs listed prices (watch for hidden fees)
- [ ] Create cost calculator: input volume → output recommendations

### Open Questions for User Decision

1. **Quality vs Cost tradeoff:** For standees/NPCs, is Nano Banana good enough or do we need Pro?
2. **Batch latency tolerance:** Gemini batch may take minutes — acceptable for asset pipeline?
3. **Flux priority:** Worth the complexity for cipherphall, or overkill for game assets?
4. **Local fallback:** Should we require local ComfyUI as backup, or go cloud-only?
