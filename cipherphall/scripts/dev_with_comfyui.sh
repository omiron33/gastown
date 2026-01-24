#!/usr/bin/env bash
set -euo pipefail

run_ssh=1
run_dev=1

for arg in "$@"; do
  case "$arg" in
    --no-ssh) run_ssh=0 ;;
    --no-dev) run_dev=0 ;;
    *) echo "Unknown arg: $arg" >&2; exit 1 ;;
  esac
done

ssh_cmd='ssh sjfis@100.116.109.96 "powershell -NoProfile -Command \"cd C:\\ComfyUI; & '\''C:\\Program Files\\Python311\\python.exe'\'' -u main.py --listen 0.0.0.0 --port 8188\""'

if [[ "$run_ssh" -eq 1 ]]; then
  if command -v osascript >/dev/null 2>&1; then
    osascript - "$ssh_cmd" <<'APPLESCRIPT'
on run argv
  set cmd to item 1 of argv
  tell application "Terminal"
    do script cmd
    activate
  end tell
end run
APPLESCRIPT
  else
    echo "osascript not available. Run this manually in another terminal:" >&2
    echo "$ssh_cmd" >&2
  fi
fi

if [[ "$run_dev" -eq 1 ]]; then
  pnpm dev
fi
