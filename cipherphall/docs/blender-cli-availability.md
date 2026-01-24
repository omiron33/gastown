# Blender CLI Availability (Cipherphall Asset Pipeline)

Status: Verified on this dev machine (agent note)  
Scope: image-to-3D pipeline + asset normalization tooling  

## Why this exists
Some pipeline steps may optionally use Blender in headless mode to:
- normalize transforms (scale / pivot)
- apply export settings consistently
- generate final GLB output

Implementation agents should treat Blender as **optional** for MVP, but we still want a clear “is it available?” answer to avoid hidden assumptions.

## Verification (this repo environment)
- `blender` is available on PATH at: `/usr/local/bin/blender`
- Version output (captured): Blender `5.0.1` (Release, Darwin)

## Expected CLI behaviors (agent notes)
- Version check:
  - `blender --version`
- Headless invocation:
  - `blender -b <blend-file> -P <script.py> -- <args>`

## Guardrails for agents
- Do not assume Blender exists in CI unless we install it there explicitly.
- Always fall back to a “no Blender” path when feasible:
  - normalize via glTF transforms in code, or
  - accept generator-provided GLBs and validate via manifest + in-world spawn.

## Related docs
- `docs/blender-version-addons.md`
- `docs/glb-export-settings.md`
- `plans/image-to-3d-pipeline-plan.md`
