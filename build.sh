#!/usr/bin/env bash
# Vercel 배포용 결과물(.vercel/output)을 만듭니다. 게임 파일은 그대로, 서버 함수는 /api 로.
set -euo pipefail
src="$(cd "$(dirname "$0")" && pwd)"
out="${1:-$src}/.vercel/output"
rm -rf "$out"
mkdir -p "$out/static" "$out/functions/api.func" "$out/functions/ws.func"
cp -r "$src/index.html" "$src/src" "$src/icons" "$src/manifest.webmanifest" "$src/sw.js" "$out/static/"
cp -r "$src/dungeon" "$out/static/"  # 등불지기 (/dungeon/)
cp "$src/api/index.js" "$out/functions/api.func/index.js"
echo '{"runtime":"nodejs22.x","handler":"index.js","launcherType":"Nodejs","shouldAddHelpers":true,"maxDuration":15}' > "$out/functions/api.func/.vc-config.json"
# 친구 대전 중계(/ws): 웹소켓 서버. 플레이어와 가까운 서울(icn1)에서 실행
cp -r "$src/api/ws/index.js" "$src/api/ws/vendor" "$out/functions/ws.func/"
cp "$src/api/index.js" "$out/functions/ws.func/lib.js"
echo '{"runtime":"nodejs22.x","handler":"index.js","launcherType":"Nodejs","shouldAddHelpers":false,"maxDuration":300,"regions":["icn1"]}' > "$out/functions/ws.func/.vc-config.json"
echo '{"version":3,"routes":[{"handle":"filesystem"}]}' > "$out/config.json"
