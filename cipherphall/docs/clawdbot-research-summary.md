# Clawdbot Research Summary

**Research Date:** January 27, 2026
**Status:** Active Development (464 open issues, 55k stars, 244 PRs)
**License:** MIT (Permissive Open Source)

## 1. Runtime Requirements & Mac Mini Compatibility

### Node.js Requirement
- Minimum: Node.js 22.12.0 or higher
- Package Manager: pnpm 10.23.0+ (npm and bun also supported)
- Current Test System: Node v24.12.0 on macOS 26.1 (arm64)

### Mac Mini Compatibility: EXCELLENT
- ARM64 (Apple Silicon) fully supported
- Successfully installed on Mac mini with launchd integration
- Gateway runs as persistent LaunchAgent service (confirmed stable with PID management)
- Minimal resource footprint (WebSocket-based, lightweight daemon)
- Voice/Talk mode capabilities supported on macOS
- Companion app available for macOS integration

### System Requirements
- 1GB+ free disk space for dependencies and workspace
- ~200MB runtime footprint
- Network: Local loopback (127.0.0.1:18789) or Tailscale for remote access
- LaunchAgent/systemd support for persistent daemon operation

## 2. Feature List & Usage Patterns

### Multi-Channel Communication (11 platforms)
- WhatsApp (via @whiskeysockets/baileys)
- Telegram, Slack, Discord, Signal, iMessage, BlueBubbles
- Google Chat, Microsoft Teams, Matrix, Zalo, WebChat
- Single unified Gateway controls all channels simultaneously

### Agent Capabilities
- AI-driven agent with Claude (Pro/Max) or OpenAI support
- Always-on speech via Voice Wake and Talk Mode (macOS/iOS/Android)
- Canvas visualization with A2UI for real-time interactive workflows
- Browser automation with dedicated Chrome/Chromium instances
- Session management with multi-agent support

### Built-in Tools (Production-grade)
- **Execution**: Shell commands, background processes, elevated access
- **Automation**: Browser control, screenshots, UI interaction, multi-profile support
- **Intelligence**: Web search/fetch, image analysis, document processing (PDF via PDFjs 5.4.530)
- **Communication**: Send/react/edit across all channels, threading support
- **Scheduling**: Cron jobs, wakeup triggers, webhook integration
- **File Operations**: Read, write, edit, apply patches on workspace files
- **Device Integration**: Camera, screen recording, location services via Node layer
- **Media**: Image processing (Sharp 5.34.5), Canvas rendering

### Security Features (Default Protection)
- DM pairing mode: Unknown senders receive pairing codes first
- Docker sandboxing available for non-main sessions (per-session containers)
- Explicit allowlist required for public access
- Token-based authentication support for Gateway
- Device pairing with approval store

### Admin Controls
- Tool profiles: minimal, coding, messaging, full
- Granular allow/deny lists per tool
- Provider-specific restrictions (model/provider scoping)
- Configuration via single JSON file (~/.clawdbot/clawdbot.json)

## 3. Key APIs & Extensibility

### Gateway API (WebSocket-based)
- **Protocol**: JSON-formatted text frames with typed requests/responses
- **Default Endpoint**: ws://127.0.0.1:18789 (local loopback)
- **Connection Pattern**: Clients send `connect` frame first, then request/response exchange
- **Authentication**: Optional token auth via CLAWDBOT_GATEWAY_TOKEN
- **Events Stream**: Domain events for agent ops, messages, presence, health, heartbeats, tasks

### Plugin System (In-process extensions)
- **Loading**: jiti-based TypeScript modules (trusted code, runs in-process)
- **Discovery**: Configured paths → workspace extensions → global extensions → bundled
- **Manifest**: Requires `clawdbot.plugin.json` in plugin root
- **Extension Points**:
  - RPC methods and HTTP handlers
  - Custom tools for agents
  - Auto-reply commands (no LLM needed)
  - CLI commands with JSON Schema UI hints
  - New messaging channels (full inbound/outbound)
  - Background services with lifecycle control
- **Config**: Per-plugin settings in `plugins.entries.<id>`, exclusive slots for unique providers
- **Distribution**: npm packages under @clawdbot/* namespace
- **Safety**: Config validation without code execution (via manifest + JSON Schema)

### Hook System (Event-driven automation)
- **Trigger Events**: Command events (/new, /reset, /stop), bootstrap, gateway lifecycle
- **Discovery**: Workspace hooks → user-installed → bundled
- **Implementation**: Minimal (HOOK.md + handler.ts)
- **Built-in Hooks**: session-memory, command-logger, boot-md, soul-evil
- **Capabilities**: Context snapshots, audit trails, workspace injection, tool result transforms

### Command-Line Interface
- 16 public exported functions for integration
- Config/session management APIs
- CLI utilities: promptYesNo, waitForever, runCommandWithTimeout, runExec
- Infrastructure helpers: ensureBinary, ensurePortAvailable, portError handling

## 4. Known Limitations & Maintenance Status

### Active Maintenance Indicators
- 464 open issues as of Jan 27, 2026 (actively tracked)
- Recent issue submissions indicate ongoing monitoring
- 244 open pull requests showing active development pipeline
- Multiple categorized issues (bugs, enhancements) with organized management

### Known Issues
- npm install failures with ETARGET for libsignal dependency (platform-specific)
- macOS menubar app pairing issues being addressed
- Linux Mint package management errors
- Docker build failures (.dockerignore configuration)
- Platform-specific limitations noted in Issues #75 (Linux/Windows apps)

### Missing/Planned Features
- LLM endpoint configuration (custom model support)
- Ollama backend support (local model inference)
- Git-like memory systems (advanced context management)

### Platform Status
- macOS: Fully supported (menubar app, LaunchAgent, voice features)
- iOS/Android: Companion apps available with voice integration
- Linux: Supported with some package management issues
- Windows: Under active development (Issue #75)

### Performance Characteristics
- Gateway latency: 19ms (local loopback verified in test setup)
- Token usage: 18% utilization on 400k context model (gpt-5.2)
- Concurrent skills: 19 available, 30 with missing dependencies
- Max message tokens: 400k context window (gpt-5.2 default)

## 5. Integration Architecture

### Component Model
```
Gateway (Central WebSocket Hub)
├── Messaging Channels (11 platforms)
├── Agent Runtime (Claude/OpenAI)
├── Plugin System (Custom extensions)
├── Tool Framework (14 categories)
├── Hook System (Event automation)
└── Canvas Server (UI rendering, port 18793)

Control Plane Clients
├── macOS/iOS/Android apps
├── CLI
├── Web UI
└── External integrations
```

### Current Installation State (from clawdbot-install-notes.md)
- Version: 2026.1.24-3
- Gateway: Running (PID 99572)
- Config: ~/.clawdbot/clawdbot.json
- Sessions: Active with default gpt-5.2 model
- Tailscale: Off (local-only mode)
- Memory plugin: Enabled but unavailable (needs MCP setup)

## 6. Integration Opportunities with Cipherphall

### Strengths for Integration
- MIT licensed (compatible with Cipherphall)
- Local-first architecture (no cloud dependency)
- WebSocket API (easy to integrate with Tauri backend)
- Plugin system for custom extensions
- Tool framework extensible with git/gastown integrations
- Hook system aligns with Gastown convoy/task patterns

### Potential Integration Points
- Gateway API for agent message routing
- Plugin system for Cipherphall-specific tools (quest system, asset pipeline integration)
- Hook system for Gastown convoy event triggers
- Tool extensions for diegetic terminal commands
- Session management for multi-agent coordination
