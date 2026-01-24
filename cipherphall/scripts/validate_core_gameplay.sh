#!/usr/bin/env bash
set -euo pipefail

required_files=(
  docs/quest-data-model.md
  docs/onboarding-flow-state-machine.md
  docs/combat-rules.md
  docs/ice-taxonomy-behaviors.md
  docs/ether-run-progression.md
  docs/terminal-minigame-ux.md
  docs/item-skill-schema.md
  docs/loot-cred-reward-tables.md
)

for f in "${required_files[@]}"; do
  test -f "$f"
done

echo "core gameplay validation: ok"
