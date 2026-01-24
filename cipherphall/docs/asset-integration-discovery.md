# Asset Integration Discovery Notes

## Folder Audit
- Manifest located at `assets/manifests/assets.json`.
- Exported assets stored under `assets/exported/glb` (GLB) and `assets/exported/gltf` (GLTF).

## Loader Requirements
- World scene requires asset category mapping for building/prop/npc/ice.
- Placeholder rendering needed when assets missing.

## Test Scene Requirements
- Test scene should report asset counts by category.
- Validate manifest file paths resolve on disk.
