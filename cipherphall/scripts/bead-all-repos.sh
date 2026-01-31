#!/usr/bin/env bash
#
# bead-all-repos.sh - Initialize .beads/ structure for all git repos in ~/Code/
#
# Usage:
#   ./bead-all-repos.sh           # Run and create .beads/ directories
#   ./bead-all-repos.sh --dry-run # Show what would be done without making changes
#

set -euo pipefail

CODE_DIR="${HOME}/Code"
DRY_RUN=false

# Parse arguments
if [[ "${1:-}" == "--dry-run" ]]; then
    DRY_RUN=true
    echo "=== DRY RUN MODE ==="
    echo ""
fi

# Track used prefixes in a temp file (for bash 3.x compatibility on macOS)
PREFIXES_FILE=$(mktemp)
trap "rm -f $PREFIXES_FILE" EXIT

# Counters for summary
REPOS_FOUND=0
ALREADY_BEADED=0
NEWLY_BEADED=0
SKIPPED_NON_GIT=0

# Function to check if prefix is used
prefix_exists() {
    grep -qx "$1" "$PREFIXES_FILE" 2>/dev/null
}

# Function to add prefix to used list
add_prefix() {
    echo "$1" >> "$PREFIXES_FILE"
}

# Function to generate a unique prefix from folder name
generate_prefix() {
    local folder_name="$1"
    local base_prefix

    # Convert to lowercase and get first 2 chars
    base_prefix=$(echo "${folder_name}" | tr '[:upper:]' '[:lower:]' | tr -cd 'a-z0-9' | cut -c1-2)

    # If we only got 1 char, pad with 'x'
    if [[ ${#base_prefix} -lt 2 ]]; then
        base_prefix="${base_prefix}x"
    fi

    # Check for collision with 2-char prefix
    if ! prefix_exists "$base_prefix"; then
        add_prefix "$base_prefix"
        echo "$base_prefix"
        return
    fi

    # Try 3-char prefix
    local three_char
    three_char=$(echo "${folder_name}" | tr '[:upper:]' '[:lower:]' | tr -cd 'a-z0-9' | cut -c1-3)

    if [[ ${#three_char} -ge 3 ]] && ! prefix_exists "$three_char"; then
        add_prefix "$three_char"
        echo "$three_char"
        return
    fi

    # Collision - add numeric suffix
    local counter=1
    while true; do
        local candidate="${base_prefix}${counter}"
        if ! prefix_exists "$candidate"; then
            add_prefix "$candidate"
            echo "$candidate"
            return
        fi
        ((counter++))
        if [[ $counter -gt 99 ]]; then
            # Fallback - use hash of folder name
            local hash_prefix
            hash_prefix=$(echo "${folder_name}" | md5 | cut -c1-3)
            add_prefix "$hash_prefix"
            echo "$hash_prefix"
            return
        fi
    done
}

# First pass: collect existing prefixes from already-beaded repos
echo "Scanning for existing prefixes..."
for dir in "${CODE_DIR}"/*/; do
    if [[ ! -d "$dir" ]]; then
        continue
    fi

    if [[ -f "${dir}.beads/config.yaml" ]]; then
        # Extract prefix from existing config
        existing_prefix=$(grep -E "^prefix:" "${dir}.beads/config.yaml" 2>/dev/null | sed 's/prefix:[[:space:]]*//' | tr -d '"' || echo "")
        if [[ -n "$existing_prefix" ]]; then
            add_prefix "$existing_prefix"
        fi
    fi
done
existing_count=$(wc -l < "$PREFIXES_FILE" | tr -d ' ')
echo "Found ${existing_count} existing prefixes."
echo ""

# Second pass: process repos
echo "Processing repositories in ${CODE_DIR}..."
echo "================================================"
echo ""

for dir in "${CODE_DIR}"/*/; do
    if [[ ! -d "$dir" ]]; then
        continue
    fi

    folder_name=$(basename "$dir")

    # Skip if not a git repo
    if [[ ! -d "${dir}.git" ]]; then
        ((SKIPPED_NON_GIT++))
        continue
    fi

    ((REPOS_FOUND++))

    # Skip if already beaded
    if [[ -d "${dir}.beads" ]]; then
        echo "[SKIP] ${folder_name} - already beaded"
        ((ALREADY_BEADED++))
        continue
    fi

    # Generate unique prefix
    prefix=$(generate_prefix "$folder_name")

    if [[ "$DRY_RUN" == true ]]; then
        echo "[WOULD BEAD] ${folder_name}"
        echo "  - Create .beads/"
        echo "  - config.yaml with prefix: ${prefix}"
        echo "  - metadata.json"
        echo ""
    else
        # Create .beads directory
        mkdir -p "${dir}.beads"

        # Create config.yaml
        cat > "${dir}.beads/config.yaml" <<EOF
# Beads configuration for ${folder_name}
prefix: ${prefix}
EOF

        # Create metadata.json
        cat > "${dir}.beads/metadata.json" <<EOF
{
  "database": "beads.db",
  "jsonl_export": "issues.jsonl"
}
EOF

        echo "[BEADED] ${folder_name}"
        echo "  - Created .beads/"
        echo "  - Prefix: ${prefix}"
        echo ""
    fi

    ((NEWLY_BEADED++))
done

# Summary
echo ""
echo "================================================"
echo "SUMMARY"
echo "================================================"
echo "Git repos found:      ${REPOS_FOUND}"
echo "Already beaded:       ${ALREADY_BEADED}"
if [[ "$DRY_RUN" == true ]]; then
    echo "Would be beaded:      ${NEWLY_BEADED}"
else
    echo "Newly beaded:         ${NEWLY_BEADED}"
fi
echo "Non-git dirs skipped: ${SKIPPED_NON_GIT}"
echo ""

if [[ "$DRY_RUN" == true ]]; then
    echo "Run without --dry-run to apply changes."
fi
