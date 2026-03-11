#!/usr/bin/env bash
# session-start-context.sh
# Prints a brief project context summary at the start of each Claude Code session.

PROJECT_ROOT="$(cd "$(dirname "$0")/../.." && pwd)"

echo "=== 90s Match — Session Context ==="
echo "Root: $PROJECT_ROOT"
echo ""

# Show current git branch if available
if command -v git &>/dev/null && git -C "$PROJECT_ROOT" rev-parse --git-dir &>/dev/null 2>&1; then
  BRANCH=$(git -C "$PROJECT_ROOT" rev-parse --abbrev-ref HEAD 2>/dev/null)
  echo "Branch: $BRANCH"
fi

# Show top-level structure
echo ""
echo "Project files:"
ls "$PROJECT_ROOT" 2>/dev/null | head -20

# Remind about key docs
echo ""
echo "Key docs: game.md | documentation.md | implementation_plan.md | assets.md"
echo "Rules: CLAUDE.md"
echo "==================================="

exit 0
