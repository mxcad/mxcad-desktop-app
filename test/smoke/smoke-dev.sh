#!/usr/bin/env bash
# dev 态冒烟：vite 启动时主进程自动跑冒烟台架（打开/实体数/截图/服务端点）
# 日志落点：workspace/logs/app.log；服务端日志：workspace/logs/server*.log*
set -u
cd "$(dirname "$0")/../.."
mkdir -p workspace/logs
rm -f workspace/logs/app.log
DWG="$(pwd -W 2>/dev/null || pwd)/backend/mxcad/1.dwg"
MX_TEST_OPEN="$DWG" MX_TEST_QUIT=1 npm run dev > workspace/dev-run.log 2>&1 &
DEV_PID=$!
n=0
until grep -q "SMOKE-DONE" workspace/logs/app.log 2>/dev/null; do
  sleep 2; n=$((n+1))
  if [ $n -gt 150 ]; then echo "!! 冒烟超时(300s)"; break; fi
done
echo "----- dev smoke -----"
grep -E "\[smoke\]|内置服务|关联打开|SMOKE-DONE" workspace/logs/app.log 2>/dev/null || tail -30 workspace/dev-run.log
# 冒烟结束后回收 dev 进程树（vite 常驻会占住 5173 与 watch）
sleep 1
MSYS_NO_PATHCONV=1 taskkill /pid $DEV_PID /T /F >/dev/null 2>&1 || true
