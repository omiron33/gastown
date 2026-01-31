# PRD: Multi‑Provider Prompt Runner (Next.js)

**Document status:** Draft  
**Version:** 0.3  
**Date:** 2026-01-24  
**Owner:** Shane (Product/Engineering)

---

## 1. Summary

Build a **local-first Next.js app** that lets a user run the **same prompt** through multiple backends and compare outputs side-by-side.

### 1.1 Text/LLM backends (v1)

- **Claude CLI** (local execution)
- **Codex CLI** (local execution; uses local Codex login)
- **Gemini CLI** (local execution)
- **Grok (xAI) API** (direct API adapter)
- **Local LLM CLI** (e.g., Ollama)

The app standardizes what it captures per run: **final output**, **streaming output (where supported)**, **latency**, **token/usage (best-effort)**, **errors**, and **artifacts**.

### 1.2 Tool execution layer (v1 focus: image generation)

Provide a unified internal tool surface—starting with `image.generate`—that can be invoked:

- Directly by the user (explicit image run)
- Indirectly by a model output (“tool call”), where supported

Supported image backends:

- **OpenAI**: `gpt-image-1.5` (quality tiers, sizes)
- **Google Gemini**
  - **Nano Banana**: `gemini-2.5-flash-image` (1024px-class generation, fast/cheap)
  - **Nano Banana Pro**: `gemini-3-pro-image-preview` (1K/2K/4K, “thinking”, high fidelity)
- **xAI Grok**: `grok-2-image` / `grok-2-image-1212` (image endpoint, fixed feature set)
- **Local image**: user-configured endpoint/CLI (ComfyUI / SD / custom)

### 1.3 Why now (practical)

Prompt iteration is slow when:
- Providers live in separate UIs/CLIs,
- Params drift (temperature, system prompts, tool rules),
- Images and other artifacts aren’t tracked,
- It’s hard to compare both quality and cost.

This app aims to restore a reliable, repeatable “lab bench” workflow.

---

## 2. Problem Statement

When comparing prompts and model behavior, it’s tedious to:
- Copy/paste prompts across multiple tools,
- Keep settings consistent,
- Track what changed between runs,
- Compare artifacts (images) meaningfully,
- Understand *cost deltas* between backends.

---

## 3. Goals

### 3.1 Product goals
1. **One prompt → many providers** with a single run action.
2. **Side-by-side comparison** with consistent metadata.
3. **Local-first & predictable**: no mandatory hosted backend.
4. **Tool-aware**: normalize and execute `image.generate` across providers.
5. **Cost-aware**: estimate and show image cost per backend before execution.

### 3.2 Image quality comparison goals (new in v0.3)
1. Provide a dedicated **Image Compare mode**:
   - Run the same image prompt against multiple image backends
   - View results in a grid with zoom, download, and metadata
2. Capture **prompt adherence / text rendering** notes via lightweight human rating.
3. Support A/B evaluation of the working hypothesis:
   - “Nano Banana / Nano Banana Pro may outperform GPT Image 1.5 for some prompts.”

### 3.3 Success metrics (v1)
- Setup-to-first-run < 10 minutes for a typical dev machine
- < 1 click to re-run the last prompt across the same provider set
- Side-by-side run completion for 5 providers under a single orchestration
- Image runs show cost estimate before execution; actual cost recorded after

---

## 4. Non-Goals (v1)

- Hosting this as a SaaS (local-first only)
- Building a full prompt marketplace
- Guaranteed perfect token accounting across all CLIs (best-effort only)
- Replacing provider-native safety systems (but app will offer optional guardrails)

---

## 5. Target Users & Use Cases

### 5.1 Primary persona: developer / prompt engineer
- Quickly compare “how each model answers”
- Keep a local history of runs, settings, and outputs
- Generate images from the same prompt across multiple image models and compare

### 5.2 Secondary persona: researcher / evaluator
- Build repeatable prompt suites (“bench prompts”)
- Record structured ratings (prompt adherence, text-in-image, style fidelity)
- Export runs for later analysis

---

## 6. User Journeys

### 6.1 First run setup
1. Install app and open **Providers**
2. App detects installed CLIs (claude, codex, gemini, ollama)
3. User adds **xAI API key** for Grok (optional but supported)
4. User tests providers (smoke test prompts)

### 6.2 Prompt comparison run (text)
1. User writes a prompt
2. Clicks **Run all enabled**
3. Sees streaming output per provider pane where supported
4. Saves run to history automatically

### 6.3 Tool call execution (image generation)
1. User either:
   - Explicitly runs an image prompt in Image Compare mode, or
   - Runs a text prompt that results in a tool request
2. Tool router chooses a backend (or runs multiple in compare mode)
3. App shows **cost estimate**, then executes and stores images + metadata

### 6.4 History and export
- User filters runs by prompt text, tags, provider, date
- Exports a run bundle: prompt, configs, raw outputs, artifacts, metadata

---

## 7. Functional Requirements

### 7.1 Provider management
- **FR-1** Detect installed CLI tools (path, version) for:
  - Claude CLI
  - Codex CLI
  - Gemini CLI
  - Local LLM CLI (Ollama or user-configured command)
- **FR-2** Support enabling/disabling providers
- **FR-3** Per-provider model selection:
  - CLI providers: allow “free text model name” + optional known list
  - Grok API: choose from common defaults (`grok-4`, `grok-4-fast-*`, etc.) and allow free text model id
- **FR-4** Provider test button runs a smoke prompt and records latency/errors
- **FR-5** Grok auth:
  - Accept API key via Settings UI and store locally (encrypted)
  - Also allow env var override: `XAI_API_KEY`

### 7.2 Prompt input & run configuration
- **FR-6** Prompt editor supports:
  - System prompt (optional)
  - Variables (simple key/value replacement)
  - Temperature/top_p (where supported)
  - Max tokens (where supported)
- **FR-7** Per-provider overrides (optional): model, temperature, etc.

### 7.3 Execution orchestration
- **FR-8** Run concurrently across selected providers
- **FR-9** Cancel per-provider and cancel-all
- **FR-10** Persist all raw outputs (stdout/stderr for CLIs)

### 7.4 Tool calls & artifacts (image generation first)
- **FR-11** Tool abstraction: `image.generate` request schema:
  - prompt: string
  - n: number (default 1)
  - size: enum (if supported)
  - quality: enum (if supported)
  - aspect_ratio: enum (if supported)
  - seed: optional (best-effort; provider dependent)
- **FR-12** Tool router supports these backends:
  - OpenAI `gpt-image-1.5` (`/v1/images/generations`)
  - Gemini:
    - `gemini-2.5-flash-image`
    - `gemini-3-pro-image-preview` with `imageSize` (1K/2K/4K) and `aspectRatio`
  - Grok:
    - endpoint `/v1/images/generations`
    - model `grok-2-image` (alias) or pinned `grok-2-image-1212`
    - note: no `quality/size/style` support today; store actual output dimensions
  - Local endpoint/CLI (user configured)
- **FR-13** Store artifacts with:
  - binary image file
  - provider/model
  - request params
  - response metadata (including revised prompt where provided)
  - computed cost estimate + actual billed cost if available

### 7.5 Image Compare mode (new)
- **FR-14** Dedicated screen:
  - One image prompt → run across selected image backends
  - Result grid view (2–6 tiles depending on enabled backends)
  - Click-to-zoom, download, copy prompt, view metadata
- **FR-15** Optional rating panel (per image):
  - Prompt adherence (1–5)
  - Text rendering quality (1–5)
  - Aesthetic/overall (1–5)
  - Notes field
- **FR-16** “Winner” tag for quick personal benchmarking

### 7.6 Output comparison UI (text)
- **FR-17** Side-by-side panes with:
  - streaming text output (when supported)
  - final output
  - metadata row (duration, tokens if known)
  - tool call / artifact section
- **FR-18** Diff view (v1.1): compare any two outputs

### 7.7 History, storage, and export
- **FR-19** Store runs in SQLite (Prisma recommended)
- **FR-20** Export a run bundle (zip):
  - prompt + configs JSON
  - per-provider outputs
  - artifacts folder
  - rating data (if present)

### 7.8 Settings and credentials
- **FR-21** Credential types:
  - CLI login presence detection (Codex, Claude)
  - API keys: OpenAI (for `gpt-image-1.5`), Gemini, xAI
- **FR-22** Store secrets encrypted at rest (OS keychain preferred; fallback local encryption)
- **FR-23** Provide per-provider “data egress” warning:
  - “This provider will send prompt content to a cloud API.”

---

## 8. Non-Functional Requirements

### 8.1 Security
- **NFR-1** No secrets in git; `.env` supported for local dev
- **NFR-2** Encrypted local storage for API keys
- **NFR-3** Safe CLI execution:
  - never eval user input in a shell string
  - use `spawn` with argument arrays
  - explicit allowlist of executable paths

### 8.2 Performance & reliability
- **NFR-4** Concurrent runs should not freeze UI (stream updates incrementally)
- **NFR-5** Graceful failure per provider (one failure doesn’t stop others)

### 8.3 Compatibility
- **NFR-6** macOS + Linux first; Windows best-effort with caveats
- **NFR-7** Node LTS compatibility

---

## 9. Proposed UX / Screens

### 9.1 Navigation
Top nav:
- Runner
- Image Compare
- Providers
- History
- Settings

### 9.2 Providers screen
Provider cards:
- Installed / Missing status (for CLIs)
- Auth OK / Unknown status
- Test button
- Model selection
- Enable toggle

### 9.3 Runner screen (text)
- Left: prompt + config
- Right: output panes (2–5)

### 9.4 Image Compare screen
- Prompt box + image config (n, aspect ratio, size/quality where supported)
- Backend selector (OpenAI / Gemini Nano / Gemini Pro / Grok / Local)
- Grid results + metadata + rating

### 9.5 History screen
- Filters
- Run detail view showing both text outputs and image artifacts

---

## 10. Technical Design

### 10.1 High-level architecture

```
Browser UI (Next.js React)
        |
        |  HTTP (SSE/WebSocket for streaming)
        v
Next.js Server Runtime (Node)
  - Provider Adapter Layer
  - Tool Execution Layer
  - Storage Layer (SQLite)
        |
        +--> Local CLIs (claude/codex/gemini/ollama)
        |
        +--> External APIs (OpenAI, Gemini, xAI)
        |
        +--> Local tools (image gen endpoint/CLI)
```

### 10.2 Provider adapter interface (TypeScript)

```ts
export type ProviderRunRequest = {
  runId: string;
  providerId: string;
  model?: string;
  system?: string;
  prompt: string;
  params?: Record<string, unknown>;
};

export type ProviderRunEvent =
  | { type: "start"; ts: number }
  | { type: "delta"; ts: number; text: string }
  | { type: "final"; ts: number; text: string; usage?: Record<string, number> }
  | { type: "tool_call"; ts: number; tool: string; args: unknown }
  | { type: "error"; ts: number; message: string; data?: unknown }
  | { type: "end"; ts: number; exitCode?: number };

export interface ProviderAdapter {
  id: string;
  displayName: string;
  kind: "cli" | "api";
  capabilities: {
    streaming: boolean;
    toolCalls: boolean; // best-effort
    images: boolean;    // for direct image endpoints or tool routing
  };
  test(): Promise<void>;
  run(req: ProviderRunRequest, emit: (e: ProviderRunEvent) => void): Promise<void>;
}
```

### 10.3 CLI execution (safe patterns)
- Use `spawn(cmd, args, { env })`
- Add timeouts and cancellation
- Capture stdout/stderr incrementally; store raw logs

### 10.4 Grok API adapter (xAI)
- Auth: `XAI_API_KEY` or encrypted Settings storage
- Text endpoint: `https://api.x.ai/v1/responses` (Responses API)
- Optionally support OpenAI-SDK compatibility mode for chat-like flows
- Record usage object when returned

### 10.5 Tool execution layer: `image.generate`

Backends:

1. **OpenAI**
   - Endpoint: `/v1/images/generations`
   - Params: `quality` (low/medium/high), `size` (1024², etc.), `n`
2. **Gemini**
   - `gemini-2.5-flash-image`: fixed token budget; outputs at 1024px-class sizes
   - `gemini-3-pro-image-preview`: `imageSize` (1K/2K/4K) + `aspectRatio`
   - Note: Gemini images include a SynthID watermark
3. **xAI Grok**
   - Endpoint: `https://api.x.ai/v1/images/generations`
   - Params: `n` (1–10), `response_format` (`url` or `b64_json`)
   - Not supported: `quality`, `size`, `style`
   - Store `revised_prompt` returned by API
4. **Local**
   - HTTP endpoint or CLI, user-configured
   - Must return image bytes or URL to fetch

### 10.6 Storage schema (SQLite)

Entities:
- `Provider`
- `Run`
- `ProviderRun`
- `ToolInvocation`
- `Artifact`
- `Rating` (image rating)

Minimal Artifact fields:
- `artifact_id`
- `run_id`
- `provider_id`
- `type` (image/text/other)
- `mime_type`
- `path`
- `width`/`height` (for images)
- `cost_estimate_usd`
- `cost_actual_usd` (nullable)
- `metadata_json` (includes revised_prompt, params, etc.)

### 10.7 API routes (Next.js)
- `POST /api/run` start orchestration
- `GET /api/run/:id/stream` SSE events
- `POST /api/tool/image.generate` direct tool invocation
- `GET /api/artifact/:id` serve artifact bytes
- `GET /api/history` list runs

---

## 11. MVP Definition (v0 → v1)

### v0 (prototype)
- Prompt editor + run all
- Parallel runs for 2 providers (Local LLM + one CLI)
- Basic output panes
- Minimal history (JSON)

### v1 (usable daily)
- All 5 providers supported (Claude CLI, Codex CLI, Gemini CLI, Grok API, Local LLM)
- Providers screen with detection + testing
- Streaming + cancel
- SQLite persistence + history
- Tool call cards + artifacts
- Image Compare mode across at least:
  - OpenAI `gpt-image-1.5`
  - Gemini Nano Banana (`gemini-2.5-flash-image`)
  - Gemini Nano Banana Pro (`gemini-3-pro-image-preview`)
  - Grok image (`grok-2-image`)

### v1.1 (quality)
- Text diff view
- Prompt presets/profiles
- Benchmark prompt suites + export
- Optional “auto-score” hooks (pluggable graders)

---

## 12. Cost & Pricing Assumptions

The app is **tool-cost-aware**. For `image.generate`, show a **best-effort estimate** before execution and store it with the artifact.

### 12.1 Standardized cost display
- Display **per-image output cost** as primary (USD).
- Note input tokens may add small additional costs (provider-dependent).

### 12.2 Reference costs for a 1024×1024-style single image

| Backend | Model | Setting / Size | Output cost (USD) | Notes |
|---|---|---:|---:|---|
| OpenAI | `gpt-image-1.5` | `quality=low`, 1024×1024 | $0.009 | Per-image pricing. |
| OpenAI | `gpt-image-1.5` | `quality=high`, 1024×1024 | $0.133 | Per-image pricing. |
| Gemini (Nano Banana) | `gemini-2.5-flash-image` | 1024×1024 (1:1) | $0.039 | Per-image equivalent for outputs up to 1024×1024. |
| Gemini (Nano Banana Pro) | `gemini-3-pro-image-preview` | 1K (1024×1024) | $0.134 | Per-image equivalent for 1K/2K. |
| xAI Grok | `grok-2-image-1212` | (no size control) | $0.07 | Pricing is per image; store actual resolution. |

### 12.3 Practical comparisons (1024×1024-style)
- Gemini Pro 1K ($0.134) ~ OpenAI `gpt-image-1.5` high ($0.133) (near parity).
- Grok image ($0.07) sits between Gemini Nano ($0.039) and Gemini Pro / OpenAI high (~$0.134).
- OpenAI `gpt-image-1.5` low ($0.009) remains the cheapest of the compared “premium” backends.

### 12.4 Optional optimization: Gemini Batch
- Gemini lists Batch rates for image output:
  - Nano Banana: $0.0195 per image
  - Nano Banana Pro: $0.067 per 1K/2K image
- Batch is better suited for queued workloads than interactive compare UX.

### 12.5 Source links (implementation + audits)
- OpenAI `gpt-image-1.5` model pricing: https://platform.openai.com/docs/models/gpt-image-1.5
- Gemini API pricing (includes Nano Banana + Pro per-image equivalents): https://ai.google.dev/gemini-api/docs/pricing
- Gemini image generation docs (aspect ratios, token tables, SynthID note): https://ai.google.dev/gemini-api/docs/image-generation
- xAI API models & image pricing: https://x.ai/api
- xAI image generations guide (endpoint, params, revised_prompt): https://docs.x.ai/docs/guides/image-generations

---

## 13. Risks & Mitigations

| Risk | Impact | Mitigation |
|---|---|---|
| CLI outputs change / break parsing | brittle UI | store raw stdout/stderr; prefer JSON modes; parsing best-effort only |
| Provider pricing changes | stale estimates | keep pricing table as “reference”; allow config override; show “last updated” |
| Image backends differ in watermarking | comparison confusion | display watermark note (Gemini SynthID); store metadata; provide toggle to show/hide watermark warning |
| Grok image endpoint lacks size/quality controls | less apples-to-apples | record actual image dimensions + file size; normalize display; allow “closest match” comparison notes |
| Unsafe image requests (e.g., non-consensual explicit content) | legal/safety risk | optional “Safe Mode” on by default: warn, log, and block known disallowed categories; provide audit trail for local usage |
| Local tool execution risks | security | explicit allowlist; no shell eval; sandbox local endpoints; least-privileged file writes |

---

## 14. Open Questions

1. Which CLI flags provide **structured output** (JSON) for Claude/Codex/Gemini?
2. Best default “system prompt” for consistent behavior across providers?
3. Should the app support provider-side “tools” (xAI server-side tools, etc.) or keep tools local-only in v1?
4. Should Image Compare enforce **same aspect ratio** across backends (recommended), or allow mismatch?
5. For quality benchmarking: store user ratings only, or also support automated graders?

---

## 15. Appendix: Example tool call convention (text-mode fallback)

If a provider doesn’t support native tool calls, it can still request a tool via a tagged block:

```text
[TOOL_CALL]
tool=image.generate
args={"prompt":"A 1990s product photo of a toaster on a white seamless background","n":1,"aspect_ratio":"1:1"}
[/TOOL_CALL]
```

The runner parses this block, executes the tool via the configured backend(s), and attaches artifacts to the run.

---

## 16. Build Notes (practical defaults)

- Start with **SSE** for streaming (simple + works well with Next.js).
- Keep provider adapters dumb; centralize orchestration and storage.
- For image compare, prioritize:
  - consistent aspect ratio selection
  - cost estimate + display
  - fast artifact browsing and download
