#!/usr/bin/env bash
set -euo pipefail

required_files=(
  docs/postgres-schema-mvp.md
  docs/rust-data-access-layer.md
  docs/db-bootstrap-flow.md
)

for f in "${required_files[@]}"; do
  test -f "$f"
done

echo "persistence validation: ok"
