# Asset Integration Architecture Notes

## Loader API
- `loadAssetManifest()` fetches the manifest at runtime.
- `groupAssetsByCategory()` provides summaries for test scenes.

## Placeholder Strategy
- When manifest load fails, UI surfaces error and renders zero assets.
- World scene continues to render with placeholder geometry.

## Validation
- Manifest validation script checks file existence.
- Asset test scene lists counts per category.
