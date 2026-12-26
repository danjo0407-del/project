#!/usr/bin/env bash
# Vercel 배포용 결과물(.vercel/output)을 만듭니다. 게임 파일은 그대로, 서버 함수는 /api 로.
set -euo pipefail
src="$(cd "$(dirname "$0")" && pwd)"
out="${1:-$src}/.vercel/output"
rm -rf "$out"
mkdir -p "$out/static" "$out/functions/api.func"
cp -r "$src/index.html" "$src/src" "$src/icons" "$src/manifest.webmanifest" "$src/sw.js" "$out/static/"
cp "$src/api/index.js" "$out/functions/api.func/index.js"
echo '{"runtime":"nodejs22.x","handler":"index.js","launcherType":"Nodejs","shouldAddHelpers":true,"maxDuration":15}' > "$out/functions/api.func/.vc-config.json"
echo '{"version":3,"routes":[{"handle":"filesystem"}]}' > "$out/config.json"
