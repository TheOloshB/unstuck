#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
node --test test.js
git init -q -b main 2>/dev/null || true
git add -A && git commit -qm "Unstuck demo" || true
gh repo create unstuck --public --source=. --push
npx vercel@latest --prod --yes
echo "GITHUB / BUILDER URL: $(gh repo view --json url -q .url)"
echo "LIVE DEMO URL: use the 'Aliased' or 'Production' link printed by Vercel above"
