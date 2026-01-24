# World Visualization Scaffolding Audit

Date: 2026-01-12

## Rust scaffolding
- `src-tauri/src/world/scanner.rs` defines `RepoInfo` and `scan_repos()` with real git discovery.
- `src-tauri/src/world/layout.rs` defines `CityEntity` and deterministic layout generation.
- `src-tauri/src/world/mod.rs` exports `scanner` and `layout` modules.

## UI scaffolding
- `src/app/screens/WorldScreen.tsx` renders the R3F scene and overlay panels.
- React Three Fiber + Drei are installed and wired in `src/app/world`.

## State + events
- `src/app/state/adapters/world.ts` normalizes `WorldLayoutResult` into `WorldLayoutView` with default transforms and district aggregation.
- `src/app/state/store.tsx` listens for `world.scan.completed` and stores normalized world layout state.
- `src/app/tauri/types.ts` includes the `WorldLayoutResult` shape for world payloads.

## Dependencies
- `package.json` includes `three`, `@react-three/fiber`, and `@react-three/drei`.

## Gaps to address next
- Continue asset polish and replace placeholders as models land.
