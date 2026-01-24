#!/usr/bin/env bash
set -euo pipefail

scripts=(
  scripts/validate_core_gameplay.sh
  scripts/validate_persistence.sh
  scripts/validate_world_visualization.sh
  scripts/validate_agent_pipeline.sh
  scripts/validate_assets.sh
)

for s in "${scripts[@]}"; do
  bash "$s"
done

echo "all validations: ok"
