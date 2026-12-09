#!/usr/bin/env bash
set -Eeuo pipefail
APP="$(cd "$(dirname "$0")" && pwd)"
cd "$APP"
[[ -f .env.local ]] || { echo '缺少 .env.local'; exit 1; }
[[ -f node_modules/vinext/dist/cli.js ]] || { echo '未安装依赖，请先 npm install'; exit 1; }
if [[ -f .yx-vpnweb.pid ]]; then
  OLD="$(cat .yx-vpnweb.pid)"
  if [[ -n "$OLD" ]] && kill -0 "$OLD" 2>/dev/null; then echo "现有服务 PID: $OLD"; exit 0; fi
  rm -f .yx-vpnweb.pid
fi
nohup node --env-file=.env.local node_modules/vinext/dist/cli.js start --port 3300 >yx-vpnweb.log 2>&1 &
echo $! > .yx-vpnweb.pid
echo "已发起启动。请检查 yx-vpnweb.log 和应用实际 HTTP 响应再确认成功。"
