# World Rescan Diffing & Merge Behavior

## Goals
- Preserve player/quest state on rescan.
- Update layout deterministically based on repo metrics.

## Merge Strategy
- Reuse existing entity entries by `id` when present in new layout.
- Replace transform and state for entities that changed tiers.
- Remove entities no longer present in new scan.
- Preserve hub spawn marker and selected district when possible.

## Data Flow
1. Scan repos -> build layout.
2. Diff new layout vs current layout by entity id.
3. Apply merge to world state without clearing quest/progression slices.
