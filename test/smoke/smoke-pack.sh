#!/usr/bin/env bash
# 打包版全功能冒烟（交付硬门槛）：构建 win-unpacked 打包形态（asar+extraResources，与安装版一致）并带环境变量跑冒烟台架。
# MX_SMOKE_LOG 指定确定性日志落点，避免打包后 userData 路径漂移
set -u
cd "$(dirname "$0")/../.."
command -v node >/dev/null || { echo "!! 打包冒烟需要系统 Node.js（内置服务用它启动）"; exit 1; }
export ELECTRON_MIRROR=https://npmmirror.com/mirrors/electron/
echo "===== build ====="
npx vite build 2>&1 | tail -3
npx electron-builder --win dir --config.directories.output=release 2>&1 | tail -8
exe="release/win-unpacked/MxCAD Desktop App.exe"
[ ! -f "$exe" ] && { echo "!! 未产出 exe"; exit 1; }
echo "exe=$exe"
mkdir -p workspace/logs
rm -f workspace/logs/pack-smoke.log
DWG="$(pwd -W 2>/dev/null || pwd)/backend/mxcad/1.dwg"
MX_SMOKE_LOG="$(pwd -W 2>/dev/null || pwd)/workspace/logs/pack-smoke.log" MX_TEST_OPEN="$DWG" MX_TEST_QUIT=1 "$exe" > release/pack-stdout.log 2>&1 &
n=0
until grep -q "SMOKE-DONE" workspace/logs/pack-smoke.log 2>/dev/null; do
  sleep 3; n=$((n+1))
  if [ $n -gt 200 ]; then echo "!! 冒烟超时(600s)"; break; fi
done
echo "----- pack smoke -----"
cat workspace/logs/pack-smoke.log 2>/dev/null || tail -30 release/pack-stdout.log
