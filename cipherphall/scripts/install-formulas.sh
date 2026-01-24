#!/usr/bin/env bash
set -euo pipefail

repo_root=$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)
formulas_dir="$repo_root/formulas"

if [[ ! -d "$formulas_dir" ]]; then
  echo "formulas directory not found: $formulas_dir" >&2
  exit 1
fi

if [[ -z "${CIPHERPHALL_GASTOWN_TOWN_ROOT:-}" ]]; then
  town_root="${GT_TOWN_ROOT:-$HOME/Code/gt}"
else
  town_root="$CIPHERPHALL_GASTOWN_TOWN_ROOT"
fi

dest="$town_root/.beads/formulas"

mkdir -p "$dest"

found=0
for formula in "$formulas_dir"/*.formula.toml; do
  if [[ -f "$formula" ]]; then
    cp -v "$formula" "$dest/"
    found=1
  fi
done

if [[ $found -eq 0 ]]; then
  echo "no formulas found in $formulas_dir" >&2
  exit 1
fi

echo "Installed Cipherphall formulas to $dest"
