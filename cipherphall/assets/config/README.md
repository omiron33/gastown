# Art Style Configuration

This directory contains theme-specific art style configs used by the AI prompt generation pipeline.

## Files

- `art-style.toml` — Active theme config (currently: Cipherphall Cyberpunk)

## Creating a Custom Theme

1. Copy `art-style.toml` to a new file (e.g., `art-style-fantasy.toml`)
2. Update `[meta]` section with your theme ID and name
3. Rewrite the style rules and art direction for your aesthetic
4. Update `prompts/standees/batch.json` → `defaults.theme` to match your `theme_id`
5. Restart the app — the pipeline will use your new style rules

## Config Sections

### `[standee]`

- `orchestration_rules`: Injected into GPT-5.2 orchestration prompt. Guides the AI art director when designing structured JSON prompts.
- `art_direction`: Appended to the final image prompt sent to the image generation API. Enforces visual consistency.

### `[sticker]`

- `orchestration_rules`: Injected into GPT-5.2 sticker orchestration prompt.
- `art_direction`: Appended to the final sticker prompt sent to the image API.

## Supported Themes

| Theme ID | File | Description |
|----------|------|-------------|
| `cipherphall-cyberpunk` | `art-style.toml` | Anime chibi cyberpunk with thick linework and deep cel-shading |
