# World Visualization Implementation Notes

## Repo Scanner
- Discover repos with git metadata.
- Compute activity metrics for mapping.
- Emit `RepoInfo` with mapping inputs:
  - `name`, `path`
  - `size_bytes`, `file_count`
  - `last_commit_epoch`
  - `recent_commit_count`, `total_commit_count`

## City Layout Generator
- Deterministic entity list from repo metrics.
- Emit transforms and district assignments.

## R3F Scene
- Render entities with placeholders.
- Camera controls per input spec.

## Spawn Logic
- Fixed hub spawn regardless of repo count.
