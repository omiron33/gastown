#!/usr/bin/env bash
set -euo pipefail

required_files=(
  docs/repo-city-mapping-rules.md
  docs/world-state-schema.md
  docs/r3f-rendering-architecture.md
  docs/input-navigation-overlays.md
)

for f in "${required_files[@]}"; do
  test -f "$f"
done

echo "world visualization validation: ok"
