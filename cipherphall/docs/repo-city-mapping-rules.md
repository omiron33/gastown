# Repo-to-City Mapping Rules

## District Assignment
- Each repo becomes a district node in the city grid.
- District type is derived from repo signals:
  - High activity (recent commits) -> Core/Industrial.
  - Medium activity -> Residential/Market.
  - Low activity -> Derelict/Decay.

## Building Types
- Repo size drives building mass:
  - Small repo -> Low-rise blocks.
  - Medium repo -> Mid-rise blocks.
  - Large repo -> Tower or cluster.

## Density Rules
- Commit frequency increases prop density (lights, signals, NPCs).
- Dormant repos reduce density and add decay props.

## Spawn Points
- Each district has:
  - 1 spawn marker (entry)
  - 1 quest marker (objective)
  - Optional 1 NPC marker based on quest state

## Notes
- Mapping rules are deterministic to keep city stable across scans.
- Quest state adds temporary markers without changing base layout.

