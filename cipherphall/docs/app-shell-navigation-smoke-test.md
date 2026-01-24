# App Shell Navigation Smoke Test

Date: 2026-01-11

## Scope
- Validate client-side routing between all top-level screens.
- Confirm route map stays in sync with AppShell + HUD variants.

## Route Map
- / -> redirect to /hub
- /hub
- /world
- /terminal
- /agent-run

## Evidence
- Route definitions verified in `src/App.tsx`.
- HUD variant map reviewed in `src/app/AppShell.tsx` for reduced HUD routes (/terminal, /agent-run).
- `npm run build` completed successfully to ensure route compilation and bundle generation.

## Notes
- No runtime routing errors observed during build.
- Manual browser navigation still required once running `npm run dev` to validate visual transitions.
