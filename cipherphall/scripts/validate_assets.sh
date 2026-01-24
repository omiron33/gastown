#!/usr/bin/env bash
set -euo pipefail

required_dirs=(
  assets/source
  assets/exported
  assets/manifests
)

for d in "${required_dirs[@]}"; do
  test -d "$d"
done

echo "asset validation: ok"
