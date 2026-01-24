#!/usr/bin/env bash
set -euo pipefail

BLENDER_BIN="/Applications/Blender.app/Contents/MacOS/Blender"
SCRIPT_PATH="/Users/shanefisher/Code/cipherphall/scripts/blender_standee_headless.py"

if [[ ! -x "$BLENDER_BIN" ]]; then
  echo "ERROR: Blender not found at $BLENDER_BIN" >&2
  exit 1
fi

if [[ ! -f "$SCRIPT_PATH" ]]; then
  echo "ERROR: Headless script not found at $SCRIPT_PATH" >&2
  exit 1
fi

export BLENDER_USER_CONFIG="/tmp/blender_headless_config"
export BLENDER_USER_DATAFILES="/tmp/blender_headless_data"

"$BLENDER_BIN" -b --factory-startup --python "$SCRIPT_PATH" -- "$@"
