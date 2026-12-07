#!/usr/bin/env bash
set -Eeuo pipefail
APP="$(cd "$(dirname "$0")" && pwd)"
cd "$APP"
[[ -f .yx-vpnweb.pid ]] || { echo '未发现PID文件'; exit 0; }
PID="$(cat .yx-vpnweb.pid)"
if [[ -z "$PID" ]] || ! kill -0 "$PID" 2>/dev/null; then rm -f .yx-vpnweb.pid; echo '服务未运行'; exit 0; fi
ARGS="$(ps -p "$PID" -o args= || true)"
if [[ "$ARGS" != *"vinext"* ]]; then echo "PID已被其他程序复用，拒绝终止：$PID"; exit 1; fi
kill "$PID"
rm -f .yx-vpnweb.pid
echo "已发送停止信号给 PID $PID"
