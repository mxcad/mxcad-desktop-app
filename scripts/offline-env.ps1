# 点源使用：. "$PSScriptRoot\offline-env.ps1"
# 便携 Node/npm 进 PATH；npm 与 electron-builder 的缓存指向项目内 tools\caches
$OfflineRoot = Split-Path -Parent $PSScriptRoot
$env:PATH = (Join-Path $OfflineRoot 'tools\nodejs') + ';' + (Join-Path $OfflineRoot 'tools\git\cmd') + ';' + $env:PATH
$env:ELECTRON_BUILDER_CACHE = Join-Path $OfflineRoot 'tools\caches\electron-builder'
$env:MX_NODE_EXE = Join-Path $OfflineRoot 'tools\nodejs\node.exe'
Write-Host '离线环境已就绪：node/npm=tools\nodejs；npm_config_cache/ELECTRON_BUILDER_CACHE=tools\caches'
