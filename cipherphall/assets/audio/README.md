# Audio Assets

This directory contains sound effects for Cipherphall's cyberdeck and terminal systems.

## Directory Structure

```
audio/
├── deck/       # Cyberdeck/terminal interaction sounds (jack-in, keypress, etc.)
├── jobs/       # Job/run lifecycle sounds (queued, started, completed, failed)
├── alerts/     # Alert and warning sounds (ICE, errors, notifications)
├── ambient/    # Ambient loops and background sounds (future)
├── CREDITS.md  # Attribution for all audio files
└── README.md   # This file
```

## File Format Standards

- **Format:** OGG Vorbis (for web/Tauri compatibility)
- **Sample Rate:** 44.1kHz or 48kHz
- **Bit Depth:** 16-bit
- **Channels:** Mono preferred (stereo acceptable)
- **Normalization:** Peak normalized to -6dB (headroom for mixing)

## Licensing

All sounds must be:
- CC0 (Public Domain), OR
- CC-BY (with attribution in CREDITS.md), OR
- Explicit commercial use permission

See `docs/audio-requirements.md` for full sourcing guidelines.

## Integration

Sounds are loaded and played via the `useDeckSounds` hook in `src/app/deck/useDeckSounds.ts`.

**Current status:** Hook defined but not yet wired up to DeckContext. Integration planned for Phase 2.

## Adding New Sounds

1. Download CC0/CC-BY sound from approved source
2. Convert to OGG if needed: `ffmpeg -i input.wav -c:a libvorbis -q:a 5 output.ogg`
3. Normalize to -6dB: `ffmpeg -i input.ogg -filter:a loudnorm output.ogg`
4. Place in appropriate subdirectory
5. Document in `CREDITS.md`
6. Update `useDeckSounds.ts` to reference the new file

## Recommended Sources

- **Kenney.nl** - https://kenney.nl/assets?q=audio (CC0, high quality)
- **Freesound.org** - https://freesound.org/ (filter for CC0)
- **OpenGameArt.org** - https://opengameart.org/ (sci-fi sound effects)

See `docs/audio-requirements.md` for detailed sound requirements and sourcing strategy.
