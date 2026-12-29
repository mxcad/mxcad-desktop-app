cd /d %~dp0
set NODE_OPTIONS=
set PATH=%~dp0\nodejs;%PATH%

title "MxWeb3D在线演示服务"
node app.js
pause