cd /d %~dp0
set NODE_OPTIONS=
set PATH=%~dp0\..\..\..\SRC\TsWeb\nodejs;%PATH%
title "MxCAD service"
node app.js
pause