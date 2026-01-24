# Runtime Asset Loader Interfaces

## Interfaces
- `load_manifest(path) -> Manifest`
- `load_asset(id) -> GLBHandle`
- `get_asset_meta(id) -> Meta`
- `register_asset(id, path, meta)`

## Notes
- Loader uses manifest as source of truth.
- Missing assets fall back to placeholders.

