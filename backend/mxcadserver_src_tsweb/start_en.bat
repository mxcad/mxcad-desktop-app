cd /d %~dp0
set NODE_OPTIONS=
set PATH=%~dp0\nodejs;%PATH%

title "MxCAD Web service"
node app.js
pause