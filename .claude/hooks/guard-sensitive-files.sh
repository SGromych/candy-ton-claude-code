#!/usr/bin/env bash
# guard-sensitive-files.sh
# Blocks edits to sensitive files without explicit user instruction.
# Claude Code passes tool input as JSON on stdin.

INPUT=$(cat)

if command -v jq &>/dev/null; then
  FILE=$(echo "$INPUT" | jq -r '.tool_input.file_path // empty' 2>/dev/null)
else
  FILE=$(echo "$INPUT" | python3 -c "import sys,json; d=json.load(sys.stdin); print(d.get('tool_input',{}).get('file_path',''))" 2>/dev/null)
fi

if [ -z "$FILE" ]; then
  exit 0
fi

BLOCKED_PATTERNS=(
  ".env"
  ".env.local"
  ".env.production"
  "validateInitData.ts"
  "prisma/migrations"
)

for pattern in "${BLOCKED_PATTERNS[@]}"; do
  if [[ "$FILE" == *"$pattern"* ]]; then
    echo "BLOCKED: '$FILE' matches sensitive pattern '$pattern'." >&2
    echo "Edit this file only with explicit user instruction." >&2
    exit 2
  fi
done

exit 0
