#!/usr/bin/env bash
# post-edit-format.sh
# Runs prettier on edited TypeScript/JavaScript files after each Edit/Write tool use.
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

case "$FILE" in
  *.ts|*.tsx|*.js|*.jsx|*.json)
    if command -v pnpm &>/dev/null; then
      pnpm exec prettier --write "$FILE" 2>/dev/null || true
    fi
    ;;
esac

exit 0
