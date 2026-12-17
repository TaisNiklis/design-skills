#!/usr/bin/env bash
# Pack one skill (or all) as zip files for uploading to claude.ai.
#   tools/pack.sh                 → dist/<skill>.zip for every skill
#   tools/pack.sh user-flow       → dist/user-flow.zip
set -euo pipefail
cd "$(dirname "$0")/.."
mkdir -p dist
for dir in plugins/*/skills/*/; do
  name=$(basename "$dir")
  [[ $# -gt 0 && "$name" != "$1" ]] && continue
  rm -f "dist/$name.zip"
  (cd "$(dirname "$dir")" && zip -qr "$OLDPWD/dist/$name.zip" "$name" -x '*.DS_Store')
  echo "dist/$name.zip"
done
