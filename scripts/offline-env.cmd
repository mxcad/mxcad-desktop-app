@echo off
rem Offline env: prepend portable Node/npm to PATH, redirect npm and electron-builder caches into the project.
rem Usage (from another .cmd):  call "%~dp0offline-env.cmd"
set "OFFLINE_ROOT=%~dp0.."
set "PATH=%OFFLINE_ROOT%\tools\nodejs;%OFFLINE_ROOT%\tools\git\cmd;%PATH%"
set "ELECTRON_BUILDER_CACHE=%OFFLINE_ROOT%\tools\caches\electron-builder"
set "MX_NODE_EXE=%OFFLINE_ROOT%\tools\nodejs\node.exe"
