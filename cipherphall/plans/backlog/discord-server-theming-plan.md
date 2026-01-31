---
name: discord-server-theming
status: planned
owner: mayor
origin: boss-directed
priority: 3
merge_policy: merge-ok
depends_on:
  - discord-ops-surface-implementation
---

# Discord Server Theming (No Nitro)

## Summary

Polish the "omi" Discord server's visual identity using all free-tier customization options. Synthwave/cyberpunk aesthetic matching the Cipherphall ops board theme.

## What's Available Without Nitro

### Server-Level
- [ ] Server icon (512x512 PNG) — synthwave Cipherphall logo or Rook avatar
- [ ] Server banner — NOT available without Nitro (Level 2 boost required)
- [ ] Server description/about

### Channel-Level
- [ ] Channel topics — every channel gets a themed one-liner topic
- [ ] Channel descriptions where supported

### Role Colors
- [ ] Create 5 colored roles (Rook=#00FFC8, Molty=#FF00FF, System=#39FF14, Alert=#FF3333, Digest=#FFD700)
- [ ] Assign bot to Rook role
- [ ] Requires bot re-invite with Manage Roles scope (done separately)

### Custom Emoji (50 free slots)
- [ ] Upload themed emoji set:
  - `:rook:` — Rook avatar
  - `:molty:` — Molty avatar
  - `:convoy:` — truck icon
  - `:bead:` — bead icon
  - `:pulse_green:` — green dot
  - `:pulse_red:` — red dot
  - `:pulse_orange:` — orange dot
  - `:cipherphall:` — game logo
  - `:gastown:` — gastown icon
  - `:signal:` — signal wire icon
- [ ] Use emoji in embed footers and channel topics

### Stickers (5 free slots)
- [ ] Upload 5 custom stickers (320x320 PNG, <500KB):
  - Rook "Handled." reaction sticker
  - Molty musing sticker
  - "Beast Mode" activation sticker
  - "FAFO" warning sticker
  - "In the pipe." confirmation sticker

### Welcome Screen (if available at free tier)
- [ ] Configure welcome screen with channel descriptions
- [ ] Point new users to #signal-wire

## Assets to Generate

All assets should follow the synthwave/cyberpunk color palette from discord-ops-surface plan.

| Asset | Size | Format | Description |
|-------|------|--------|-------------|
| Server icon | 512x512 | PNG | Cipherphall logo, neon cyan on dark |
| 10 emoji | 128x128 | PNG | Clean icons, high contrast on dark |
| 5 stickers | 320x320 | PNG | Character art + text, transparent bg |

## Implementation

1. Generate all image assets (server icon, emoji, stickers)
2. Upload server icon via Discord API or manual
3. Create roles with colors (after bot re-invite)
4. Upload emoji via Discord API
5. Upload stickers via Discord API
6. Update all channel topics with themed descriptions
7. Set server description

## Definition of Done

Server looks polished and themed when opened. Synthwave colors, custom emoji in posts, personality-driven stickers, all channels have descriptive topics.
