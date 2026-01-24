#!/usr/bin/env bash
set -euo pipefail

required_files=(
  docs/agent-event-types.md
  docs/agent-safety-rules.md
  docs/agent-pipeline-design.md
)

for f in "${required_files[@]}"; do
  test -f "$f"
done

echo "agent pipeline validation: ok"
