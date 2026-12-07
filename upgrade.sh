#!/usr/bin/env bash
set -Eeuo pipefail
cd "$(dirname "$0")"
CURRENT="$(git symbolic-ref --short HEAD)"
[[ "$CURRENT" == "main" ]] || { echo '生产升级只支持 main 分支'; exit 1; }
git fetch origin main
git merge --ff-only origin/main
npm install --no-audit --no-fund
npm run test
npm run build
bash stop.sh
bash start.sh
echo '请检查日志和站点HTTP状态，不能仅凭脚本输出认定线上已验收。'
