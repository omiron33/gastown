#!/bin/bash
# gen-standees.sh
# Shell wrapper for the Codex-driven standee generator
#
# Usage:
#   ./scripts/gen-standees.sh [options]
#
# Options:
#   --input <path>     Input batch JSON (default: prompts/standees/batch.json)
#   --output <path>    Output directory (default: assets/standees)
#   --character <id>   Generate only specific character by ID
#   --dry-run          Show prompts without generating images
#   --use-direct-api   Force direct API instead of Codex image tool
#   --verbose          Verbose logging
#
# Examples:
#   ./scripts/gen-standees.sh --dry-run
#   ./scripts/gen-standees.sh --character neon-medic --verbose
#   ./scripts/gen-standees.sh --use-direct-api

set -e

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_ROOT="$(dirname "$SCRIPT_DIR")"

# Check for npx/tsx
if ! command -v npx &> /dev/null; then
    echo "Error: npx not found. Please install Node.js."
    exit 1
fi

# Run the TypeScript generator
cd "$PROJECT_ROOT"
exec npx tsx scripts/gen-standees.ts "$@"
