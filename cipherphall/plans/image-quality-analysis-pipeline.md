---
title: Image Quality Analysis Pipeline
status: active
priority: P1
formula: image-quality-analysis
convoy: pending
created: 2026-01-30
---

# Image Quality Analysis Pipeline

## Summary

Research and design an automated image quality analysis pipeline for cipherphall's asset generation system. This investigates open-source, locally-hostable image analysis models that can:

1. **Quality gate for generations**: Automatically detect bad/low-quality generated images and queue regenerations
2. **Upgrade pipeline analyzer**: When generating locally for free (ComfyUI/flux), analyze and perfect designs before spending money on HQ generation (OpenAI gpt-image-1.5)
3. **Asset consistency checker**: Verify generated assets match the cyberpunk art style, character descriptions, and standee requirements (transparent background, full body, clean silhouette)

## Background

### Current State

- **Multi-tier asset pipeline**: free local gen (ComfyUI flux1-schnell) → paid HQ gen (OpenAI gpt-image-1.5) → stickers → meshes
- **The gap**: No automated quality analysis between tiers. Currently manual visual inspection.
- **perbot precedent**: A previous project implemented image analysis for deducing bad photos - lessons can be extracted
- **Recent progress**: Significant advances in open-source vision/image analysis models (2024-2025)

### Problem Statement

Every bad generation that reaches the paid tier costs money. Every manual inspection takes time. We need automated quality gates that:
- Catch artifacts, composition issues, and style inconsistencies early
- Enable iteration at the free tier until designs are perfection-ready
- Validate final outputs against style guide and technical requirements
- Run locally without paid API dependencies (where possible)

## Outcomes

### Primary Deliverables

- [ ] **Research Report**: Comprehensive analysis of available image analysis models (open-source, local-hostable, 2024-2026 releases)
- [ ] **Architecture Design**: Integration plan for quality analysis in cipherphall's asset pipeline
- [ ] **Implementation Recommendation**: Specific model selection with hardware requirements, accuracy estimates, and integration approach
- [ ] **Gastown Formula**: Autonomous quality analysis as a cookable formula

### Success Criteria

- Can automatically detect failed generations (artifacts, wrong composition, style mismatch)
- Reduces manual inspection time by 70%+
- Prevents bad generations from reaching paid tiers
- Runs on existing hardware (consumer GPU or Apple Silicon)

## Execution Phases

### Phase 1: Research - Open Source Image Analysis Models 🟥

**Goal**: Survey the landscape of open-source image quality assessment models

**Tasks**:
- [ ] 1.1: Research CLIP-based aesthetic scorers (LAION aesthetic predictor, CLIP-IQA variants)
- [ ] 1.2: Research dedicated IQA models (Q-Align, LIQE, MUSIQ, TOPIQ, NIMA)
- [ ] 1.3: Research multi-modal vision models (LLaVA, CogVLM, Qwen-VL for image critique)
- [ ] 1.4: Search X/Twitter for 2025-2026 image analysis model releases and discussions
- [ ] 1.5: Document hardware requirements for each model (VRAM, CPU, Apple Silicon compatibility)
- [ ] 1.6: Compare accuracy benchmarks where available
- [ ] 1.7: Identify ComfyUI nodes for image analysis (if available)

**Research Questions**:
- What models can assess: composition, artifacts, style consistency, prompt adherence?
- What's the latency/throughput for batch analysis?
- Can models run quantized on consumer hardware?
- What's the training data - is it biased toward photography vs AI-generated art?

**Deliverable**: `docs/image-analysis-model-survey.md`

### Phase 2: Research - Existing Free Vision APIs 🟥

**Goal**: Evaluate what we already have access to via CLI

**Tasks**:
- [ ] 2.1: Test Claude 3.5 Sonnet vision capabilities for image quality assessment
- [ ] 2.2: Test Gemini vision API for aesthetic scoring and artifact detection
- [ ] 2.3: Test GPT-4V via OpenAI CLI (if available without separate billing)
- [ ] 2.4: Benchmark latency, cost, and accuracy for batch image analysis
- [ ] 2.5: Document rate limits and quotas
- [ ] 2.6: Compare qualitative analysis quality (can they detect cyberpunk style drift?)

**Research Questions**:
- Can existing vision LLMs replace specialized IQA models?
- What's the cost per image analysis?
- How accurate are they at detecting subtle artifacts?
- Can they assess style consistency against a reference set?

**Deliverable**: `docs/vision-api-benchmarks.md`

### Phase 3: Research - perbot Implementation Analysis 🟥

**Goal**: Extract lessons from perbot's image analysis system

**Tasks**:
- [ ] 3.1: Locate perbot codebase or documentation
- [ ] 3.2: Document what models/approaches perbot used
- [ ] 3.3: Document what worked well (accuracy, speed, reliability)
- [ ] 3.4: Document what didn't work (failure modes, edge cases)
- [ ] 3.5: Identify differences between photo analysis (perbot) and AI-art analysis (cipherphall)
- [ ] 3.6: Extract reusable code or architectural patterns

**Key Differences to Document**:
- Photos vs AI-generated art (different failure modes)
- Real-world artifacts vs generation artifacts
- Aesthetic assessment vs technical quality

**Deliverable**: `docs/perbot-analysis-extraction.md`

### Phase 4: Design - Quality Gate Architecture 🟥

**Goal**: Design how image analysis integrates into cipherphall's pipeline

**Tasks**:
- [ ] 4.1: Map integration points (after local gen, before HQ gen, after sticker gen)
- [ ] 4.2: Design scoring system (quality score, artifact flags, style conformance)
- [ ] 4.3: Define auto-regeneration triggers (score thresholds, max retries)
- [ ] 4.4: Design "free tier perfection" workflow (iterate locally → analyze → approve for HQ)
- [ ] 4.5: Design Tauri command interface for analysis (`analyze_image`, `batch_analyze`)
- [ ] 4.6: Design Gastown formula for autonomous batch quality checking
- [ ] 4.7: Design asset pipeline state updates (add `quality_score`, `analysis_result` fields)
- [ ] 4.8: Design reporting UI (quality dashboard, failed generation gallery)

**Architecture Questions**:
- Synchronous (block pipeline) or asynchronous (analyze in background)?
- Where does analysis state live (database, asset metadata, separate file)?
- How does regeneration loop work (incremental prompt refinement vs full regenerate)?
- How do we avoid infinite regeneration loops?

**Deliverable**: `docs/quality-gate-architecture.md`

### Phase 5: Design - Implementation Options Comparison 🟥

**Goal**: Compare approaches and recommend best path forward

**Options to Evaluate**:

**Option A: Local Open-Source Model**
- Pros: No API costs, low latency, full control, works offline
- Cons: Hardware requirements, model selection risk, maintenance burden
- Example stack: CLIP + aesthetic scorer + artifact detector

**Option B: Claude/Gemini Vision via CLI**
- Pros: Already available, no new infra, high-quality analysis, multi-modal reasoning
- Cons: API costs, rate limits, latency, requires internet
- Example: Claude vision with structured output for quality scores

**Option C: Hybrid Approach**
- Pros: Fast local screening + detailed cloud analysis, best of both worlds
- Cons: Complexity, two systems to maintain
- Example: Local CLIP for quick filtering, Claude for detailed critique on borderline cases

**Option D: ComfyUI Node-Based**
- Pros: Integrates with existing generation workflow, visual debugging
- Cons: Requires ComfyUI to be running, limited model selection
- Example: ComfyUI aesthetic scorer node + custom Python nodes

**Tasks**:
- [ ] 5.1: Cost analysis for each option (hardware, API, development time)
- [ ] 5.2: Accuracy/reliability estimates
- [ ] 5.3: Latency benchmarks (or projections)
- [ ] 5.4: Maintenance burden assessment
- [ ] 5.5: Risk analysis (model obsolescence, API changes, hardware constraints)
- [ ] 5.6: **Recommendation**: Select best option with justification

**Deliverable**: `docs/implementation-options-comparison.md`

### Phase 6: Implementation Plan 🟥

**Goal**: Detailed implementation roadmap for chosen approach

**Tasks**:
- [ ] 6.1: Specific model selection (name, version, repo link, license)
- [ ] 6.2: Hardware requirements and setup instructions
- [ ] 6.3: Integration points in cipherphall codebase (file-by-file)
- [ ] 6.4: Database schema changes (if needed)
- [ ] 6.5: Tauri command implementations (`analyze_image`, `batch_analyze`, `get_quality_report`)
- [ ] 6.6: Asset pipeline modifications (`assetPipeline/`, `AdminAssetPipelineScreen.tsx`)
- [ ] 6.7: Gastown formula definition (`formulas/image-quality-analysis.formula.toml`)
- [ ] 6.8: Testing strategy (unit tests, integration tests, validation dataset)
- [ ] 6.9: Validation approach (how do we know the analyzer is working correctly?)
- [ ] 6.10: Rollout plan (alpha test on subset → full pipeline integration)

**Deliverable**: `docs/image-quality-implementation-plan.md`

### Phase 7: Research Report Consolidation 🟥

**Goal**: Synthesize all research into actionable report for user decision

**Tasks**:
- [ ] 7.1: Consolidate all phase deliverables into single report
- [ ] 7.2: Executive summary (1-2 pages: problem, options, recommendation)
- [ ] 7.3: Technical deep-dive appendices
- [ ] 7.4: Cost-benefit analysis
- [ ] 7.5: Risk assessment
- [ ] 7.6: Next steps and decision points
- [ ] 7.7: Present to user for approval before implementation

**Deliverable**: `docs/image-quality-analysis-final-report.md`

### Phase 8: Implementation (BLOCKED - Requires Approval) 🟥

**Goal**: Implement chosen approach

**Prerequisites**:
- Phase 7 complete
- User approval of final report
- User selects implementation option

**Tasks** (placeholder - will be detailed after approval):
- [ ] 8.1: Set up model/API infrastructure
- [ ] 8.2: Implement Tauri commands
- [ ] 8.3: Integrate with asset pipeline
- [ ] 8.4: Build quality dashboard UI
- [ ] 8.5: Create Gastown formula
- [ ] 8.6: Write tests
- [ ] 8.7: Validate on production assets
- [ ] 8.8: Document usage and maintenance

**Note**: This phase will be broken into a separate implementation plan after research approval.

## Parallel / Unblock Options

### Parallelization Strategy

**Phases 1, 2, 3 (Research) can run in parallel** via separate worktrees or agents:
- [ ] Worktree A: Phase 1 - Open-source model research (X search, GitHub trending, papers)
- [ ] Worktree B: Phase 2 - Free vision API benchmarking (Claude, Gemini testing)
- [ ] Worktree C: Phase 3 - perbot codebase extraction (if accessible)

**Phases 4, 5 (Design) are sequential** - require research completion

**Phase 6 (Implementation Plan) depends on Phase 5** recommendation

**Phase 7 (Report) blocks Phase 8** - user approval gate

### Gastown Integration

This plan is designed for convoy execution:
- Research phases parallelizable via Task agents with `subagent_type=Explore`
- X/Twitter research via OpenClaw (user's X account access)
- Vision API testing via Bash agents with Claude/Gemini CLI
- Design phases can be collaborative (concurrent document editing)

### Delegation Notes

**For research phases (1-3)**:
- Use OpenClaw for X/Twitter search (search terms: "image quality assessment", "aesthetic scorer", "CLIP IQA", "vision model 2025", etc.)
- Use Explore agents for GitHub/arXiv/HuggingFace searches
- Benchmark vision APIs with real cipherphall standee images (sample from `assets/standees/`)

**For design phases (4-6)**:
- Review existing asset pipeline code (`src/app/assetPipeline/`)
- Review Tauri command patterns (`src-tauri/src/commands/`)
- Review existing formulas (`formulas/`) for reference

## Task Backlog

### Immediate (Phase 1-3 Research)
1. Open-source model landscape survey
2. Free vision API benchmarking
3. perbot analysis extraction

### Near-term (Phase 4-5 Design)
4. Quality gate architecture design
5. Implementation options comparison

### Future (Phase 6-8 Implementation)
6. Detailed implementation plan
7. Final report consolidation
8. Implementation (blocked on approval)

## Validation Checklist

**Research Quality**:
- [ ] Surveyed at least 10 image analysis models with detail
- [ ] Tested at least 2 free vision APIs with real images
- [ ] Extracted concrete lessons from perbot (or documented unavailability)

**Design Quality**:
- [ ] Architecture addresses all three use cases (quality gate, upgrade analyzer, consistency checker)
- [ ] Integration points clearly mapped to existing codebase
- [ ] Cost analysis includes both development and operational costs

**Report Quality**:
- [ ] Executive summary accessible to non-technical stakeholders
- [ ] Technical details sufficient for implementation
- [ ] Clear recommendation with justification
- [ ] Risk assessment covers failure modes

## Notes

### Key Constraints
- Must run on existing hardware (no cloud GPU requirements)
- Prefer open-source to avoid API lock-in
- Must handle AI-generated art (not just photography)
- Must integrate with existing Tauri + R3F stack

### Open Questions
- What's the ground truth for validation? (human labeling of good/bad generations?)
- How do we handle subjective aesthetic judgments? (style consistency vs personal preference)
- What's the acceptable false positive/negative rate?

### Related Work
- `docs/asset-style-guide-mvp.md` - Defines cyberpunk art style requirements
- `src/app/assetPipeline/` - Existing pipeline implementation
- `assets/standees/` - Sample images for testing

## References
- [LAION Aesthetics Predictor](https://github.com/LAION-AI/aesthetic-predictor)
- [CLIP-IQA](https://github.com/IceClear/CLIP-IQA)
- [Q-Align](https://github.com/Q-Future/Q-Align)
- perbot codebase (location TBD)
