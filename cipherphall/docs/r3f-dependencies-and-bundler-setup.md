# R3F Dependencies and Bundler Setup

Date: 2026-01-11

## Current Bundler
- UI uses Vite 5 with `@vitejs/plugin-react` (see `package.json` + `vite.config.ts`).
- Project is ESM (`"type": "module"`) with TypeScript.
- No R3F-specific Vite config is present yet.

## Required R3F Runtime Dependencies
These are the minimum packages needed to render the world scene:
- `three`
- `@react-three/fiber`

## Recommended Supporting Dependencies
These are commonly used helpers for controls, loaders, and utilities:
- `@react-three/drei` (controls, GLTF helpers, helpers like `Grid`, `Text`)

## Optional Add-ons (evaluate once scope is clear)
- `@react-three/postprocessing` (bloom, outlines, SSAO)
- `@react-three/rapier` (physics, if needed for motion/collisions)

## Notes
- Current `package.json` does not include any R3F/Three.js packages.
- Vite should work with R3F out of the box; if GLB/DRACO decoding is required,
  we will add decoder assets and wire loader paths when implementing the scene.
