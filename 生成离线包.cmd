@echo off
setlocal
rem ==================================================================
rem  Build the minimal OFFLINE dependency pack (slimmed).
rem  Contents = node_modules (Electron dist incl., no linux/mac/arm
rem  binaries, no typescript, no .vite cache) + portable Node + git +
rem  electron-builder NSIS toolchain (trimmed) + mxcadserver deps.
rem  Merge this pack INTO your source project (src, scripts\,
rem  package.json, vite.config.ts, backend packages) on the target
rem  machine; then scripts\dist.cmd builds the NSIS installer fully
rem  offline (ELECTRON_BUILDER_CACHE -> tools\caches\electron-builder,
rem  electronDist -> node_modules\electron\dist).
rem
rem  Usage:  this.cmd [outputProjectDir]
rem          default = <repo>\..\mxcad-offline-package\mxcad-desktop-app
rem ==================================================================
set "SRC=%~dp0"
set "DST=%~1"
if "%DST%"=="" set "DST=%SRC%..\mxcad-offline-package\mxcad-desktop-app"
if not exist "%DST%" mkdir "%DST%"

echo SRC: %SRC%
echo DST: %DST%
echo.

echo [1/5] node_modules (slim)
robocopy "%SRC%node_modules" "%DST%\node_modules" /MIR /XD "%SRC%node_modules\app-builder-bin\linux" "%SRC%node_modules\app-builder-bin\mac" "%SRC%node_modules\app-builder-bin\win\ia32" "%SRC%node_modules\app-builder-bin\win\arm64" "%SRC%node_modules\7zip-bin\linux" "%SRC%node_modules\7zip-bin\mac" "%SRC%node_modules\.vite" "%SRC%node_modules\@rollup\rollup-win32-x64-gnu" /NFL /NDL /NJH /NJS /NP /R:1 /W:1
if errorlevel 8 (echo ROBOCOPY FAILED: node_modules & exit /b 1)

echo [2/5] tools\nodejs
robocopy "%SRC%tools\nodejs" "%DST%\tools\nodejs" /MIR /NFL /NDL /NJH /NJS /NP /R:1 /W:1
if errorlevel 8 (echo ROBOCOPY FAILED: tools\nodejs & exit /b 1)

echo [3/5] tools\git
robocopy "%SRC%tools\git" "%DST%\tools\git" /E /NFL /NDL /NJH /NJS /NP /R:1 /W:1
if errorlevel 8 (echo ROBOCOPY FAILED: tools\git & exit /b 1)

echo [4/5] tools\caches\electron-builder (slim)
robocopy "%SRC%tools\caches\electron-builder" "%DST%\tools\caches\electron-builder" /MIR /XD "%SRC%tools\caches\electron-builder\downloads" "%SRC%tools\caches\electron-builder\icons@1.2.3" "%SRC%tools\caches\electron-builder\nsis-3.0.4.1" /NFL /NDL /NJH /NJS /NP /R:1 /W:1
if errorlevel 8 (echo ROBOCOPY FAILED: electron-builder cache & exit /b 1)

echo [5/5] backend\mxcadserver\node_modules
robocopy "%SRC%backend\mxcadserver\node_modules" "%DST%\backend\mxcadserver\node_modules" /MIR /NFL /NDL /NJH /NJS /NP /R:1 /W:1
if errorlevel 8 (echo ROBOCOPY FAILED: mxcadserver node_modules & exit /b 1)

echo [post] trim mxcad-app dist (*.gz unused at runtime; unused wasm variants, keep 2d-st)
for /d %%D in ("%DST%\node_modules\mxcad-app\dist\mxcadAppAssets\wasm\2d" "%DST%\node_modules\mxcad-app\dist\mxcadAppAssets\wasm\2d-x64" "%DST%\node_modules\mxcad-app\dist\mxcadAppAssets\wasm\2d-x64-st") do rd /s /q "%%~D" 2>nul
powershell -NoProfile -Command "Get-ChildItem -LiteralPath '%DST%\node_modules\mxcad-app\dist' -Recurse -File -Filter *.gz | Remove-Item -Force"

echo [post] trim electron locales (keep en-US + zh-CN)
powershell -NoProfile -Command "Get-ChildItem -LiteralPath '%DST%\node_modules\electron\dist\locales' -Filter *.pak | Where-Object { $_.Name -ne 'en-US.pak' -and $_.Name -ne 'zh-CN.pak' } | Remove-Item -Force"

echo [post] trim winCodeSign (keep rcedit only, no signing)
for /d %%I in ("%DST%\tools\caches\electron-builder\winCodeSign\winCodeSign-*") do (
  for %%D in (darwin linux openssl-ia32 windows-6 windows-10) do rd /s /q "%%I\%%D" 2>nul
)

echo.
echo OFFLINE DEPENDENCY PACK DONE: %DST%
echo.
echo Next: merge your source project into it (src\, scripts\, package.json,
echo       package-lock.json, vite.config.ts, tsconfig.json, index.html,
echo       public\, test\, backend\mxcad\, backend\mxcadserver source files),
echo       then offline entries: scripts\dev.cmd / build.cmd / dist.cmd / start.cmd
exit /b 0
