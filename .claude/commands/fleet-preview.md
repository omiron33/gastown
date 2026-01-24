---
description: Preview what plans the fleet will work on before starting
allowed-tools: Bash(grep:*),Bash(sort:*),Read
argument-hint: [town-root]
---

Show a prioritized summary of plans with incomplete work that fleet will process.

Town root (defaults to cipherphall): $ARGUMENTS

Execute these steps:

1. Find all plans with frontmatter priority and incomplete checkboxes:
   ```bash
   TOWN="${ARGUMENTS:-/Users/omiron/Code/cipherphall}"
   for plan in "$TOWN"/plans/*.md; do
     title=$(grep "^title:" "$plan" 2>/dev/null | head -1 | cut -d: -f2- | xargs)
     priority=$(grep "^priority:" "$plan" 2>/dev/null | head -1 | cut -d: -f2 | xargs)
     incomplete=$(grep -c "^\- \[ \]" "$plan" 2>/dev/null || echo 0)
     if [ "$incomplete" -gt 0 ] && [ -n "$priority" ]; then
       echo "$priority|$incomplete|$title"
     fi
   done | sort -t'|' -k1 -n
   ```

2. Format output as a table showing:
   - Priority (lower = runs first)
   - Number of incomplete tasks
   - Plan title

3. Note which plans are at priority 15 (highest) that fleet will pick up first.

4. Ask user if they want to adjust any priorities before running fleet.
