@echo off
call "%~dp0offline-env.cmd"
call npm run build
if errorlevel 1 exit /b 1
call npx electron-builder --win --config.electronDist=node_modules/electron/dist
