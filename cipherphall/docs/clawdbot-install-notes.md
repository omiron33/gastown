# Clawdbot Installation Notes

## System Information

- **Host**: Mac mini (Shanes-Mac-mini)
- **OS**: macOS 26.1 (arm64)
- **Node**: v24.12.0
- **Package Manager**: pnpm 10.27.0

## Installation

Clawdbot was already installed globally via npm/pnpm:

```bash
# Install (if not already installed)
pnpm add -g clawdbot@latest

# Run onboarding wizard with daemon installation
clawdbot onboard --install-daemon
```

## Current Version

```
clawdbot --version
2026.1.24-3
```

## Configuration

- **Config file**: `~/.clawdbot/clawdbot.json`
- **Credentials dir**: `~/.clawdbot/credentials/`
- **Agent workspace**: `~/.clawdbot/agents/main/`
- **Sessions store**: `~/.clawdbot/agents/main/sessions/sessions.json`

## Gateway Status

- **URL**: `http://127.0.0.1:18789` (local loopback)
- **WebSocket**: `ws://127.0.0.1:18789`
- **Service**: LaunchAgent installed, loaded, running (pid 99572)
- **Default model**: gpt-5.2 (400k ctx)

## Health Check

```bash
clawdbot status    # Full status
clawdbot doctor    # Health diagnostics
clawdbot health    # Quick health check
```

## Post-Installation Fixes

1. **OAuth directory missing** - Created `~/.clawdbot/credentials/`
2. Ran `clawdbot doctor --fix` to apply configuration updates

## Verification

1. Gateway is running and reachable (19ms latency)
2. Dashboard accessible at http://127.0.0.1:18789/
3. Agent session active with gpt-5.2 model
4. 1 active session (72k/400k tokens, 18% usage)

## Skills & Plugins

- **Skills eligible**: 19
- **Skills missing requirements**: 30
- **Plugins loaded**: 1 (memory-core)
- **Plugins disabled**: 27

## Notes

- Tailscale mode: off (local-only)
- Memory plugin: enabled but unavailable
- No channels currently configured
- DM pairing policy in effect for security

## Useful Commands

```bash
# Start/stop gateway
clawdbot gateway --port 18789 --verbose

# Send message via agent
clawdbot agent --message "Hello" --thinking high

# Check logs
clawdbot logs --follow

# Security audit
clawdbot security audit --deep
```

## Date

Installed/verified: 2026-01-26
