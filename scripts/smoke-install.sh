#!/usr/bin/env bash
# smoke-install.sh
# Creates a fresh Next.js + shadcn app in a temp dir, installs the
# json-viewer component from the local dev server, then runs tsc --noEmit
# to prove the installed component compiles.
set -euo pipefail

SCRATCHPAD="/private/tmp/claude-501/s/434064467177/scratchpad"
WORKDIR="$SCRATCHPAD/smoke-install-$$"
mkdir -p "$WORKDIR"

echo "==> Working in $WORKDIR"
cd "$WORKDIR"

echo ""
echo "==> Creating Next.js app (this takes a moment)..."
npx --yes create-next-app@latest my-app \
  --ts \
  --no-tailwind \
  --eslint \
  --app \
  --no-src-dir \
  --import-alias "@/*" \
  --yes 2>&1

cd my-app

echo ""
echo "==> Initialising shadcn..."
npx --yes shadcn@latest init --defaults 2>&1 || true

echo ""
echo "==> Installing json-viewer from http://localhost:3000/r/json-viewer.json ..."
npx --yes shadcn@latest add "http://localhost:3000/r/json-viewer.json" --yes 2>&1

echo ""
echo "==> Running tsc --noEmit to verify the installed component compiles..."
npx tsc --noEmit 2>&1

echo ""
echo "==> smoke-install PASSED"
