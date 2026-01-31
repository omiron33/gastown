---
description: Preview what plans the fleet will work on before starting
allowed-tools: Bash(grep:*),Bash(sort:*),Bash(for:*),Read
---

Show a prioritized summary of plans with incomplete work that fleet will process.

Execute these steps:

1. Find all plans with frontmatter priority and incomplete checkboxes:
   ```bash
   for plan in plans/*.md; do
     title=$(grep "^title:" "$plan" 2>/dev/null | head -1 | cut -d: -f2- | xargs)
     priority=$(grep "^priority:" "$plan" 2>/dev/null | head -1 | cut -d: -f2 | xargs)
     incomplete=$(grep -c "^\- \[ \]" "$plan" 2>/dev/null || echo 0)
     if [ "$incomplete" -gt 0 ] && [ -n "$priority" ]; then
       echo "$priority|$incomplete|$title"
     fi
   done | sort -t'|' -k1 -n
   ```

2. Format output as a markdown table showing:
   | Pri | Tasks | Plan |
   With plans sorted by priority (lower = runs first).

3. Highlight which plans are at the lowest priority number - these run first.

4. Ask if user wants to adjust any priorities before running `./scripts/fleet-daemon.sh`.
