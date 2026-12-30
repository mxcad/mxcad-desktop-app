#Requires -Version 5.1
# Pure self-check for the offline bundle. Writes nothing outside the project.
# Usage:  powershell -ExecutionPolicy Bypass -File scripts\offline-setup.ps1
[CmdletBinding()]
param()

$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
Set-Location $root
$fails = 0
$warns = 0

function Chk($name, $cond, $fixHint) {
    if ($cond) { Write-Host ("  [ok]   " + $name) -ForegroundColor Green }
    elseif ($fixHint) { Write-Host ("  [warn] " + $name + "  -> " + $fixHint) -ForegroundColor Yellow; $script:warns++ }
    else { Write-Host ("  [FAIL] " + $name) -ForegroundColor Red; $script:fails++ }
}

Write-Host '== hard requirements (part of the offline bundle) ==' -ForegroundColor Cyan
Chk 'tools\nodejs\node.exe' (Test-Path (Join-Path $root 'tools\nodejs\node.exe')) $null
Chk 'scripts\offline-env.cmd' (Test-Path (Join-Path $root 'scripts\offline-env.cmd')) $null
foreach ($f in 'package.json','package-lock.json','vite.config.ts','tsconfig.json','index.html') {
    Chk $f (Test-Path (Join-Path $root $f)) $null
}
Chk 'public\' (Test-Path (Join-Path $root 'public')) $null
Chk 'node_modules\' (Test-Path (Join-Path $root 'node_modules')) $null

$edist = Join-Path $root 'node_modules\electron\dist'
$epkg  = Join-Path $root 'node_modules\electron\package.json'
Chk 'node_modules\electron (npm pkg)' (Test-Path $epkg) $null
if ((Test-Path $epkg) -and (Test-Path (Join-Path $edist 'electron.exe'))) {
    $pkgVer = (Get-Content $epkg -Raw | ConvertFrom-Json).version
    $distVer = (Get-Content (Join-Path $edist 'version') -Raw).Trim()
    Chk ("electron dist == devDep (" + $distVer + " = " + $pkgVer + ")") ($pkgVer -eq $distVer) $null
    Chk 'node_modules\electron\path.txt' (Test-Path (Join-Path $root 'node_modules\electron\path.txt')) $null
} else {
    Chk 'electron dist (node_modules\electron\dist\electron.exe)' $false $null
}

$builderCache = Join-Path $root 'tools\caches\electron-builder'
$need = @(Get-ChildItem $builderCache -Directory -EA SilentlyContinue | Where-Object { $_.Name -match '^(nsis|winCodeSign|7zip|icons)' })
Chk 'builder toolchain cache (nsis/winCodeSign/7zip/icons)' (($need | Measure-Object).Count -ge 4) $null

Write-Host '== parts you add separately (source code / backend packages) ==' -ForegroundColor Cyan
Chk 'src\' (Test-Path (Join-Path $root 'src')) 'copy source code in'
Chk 'backend\mxcad\bin\mxcadassembly.exe' (Test-Path (Join-Path $root 'backend\mxcad\bin\mxcadassembly.exe')) 'unzip the converter package into backend\mxcad'
Chk 'backend\mxcadserver\app.js' (Test-Path (Join-Path $root 'backend\mxcadserver\app.js')) 'put mxcadserver source in'
Chk 'backend\mxcadserver\node_modules' (Test-Path (Join-Path $root 'backend\mxcadserver\node_modules')) 'ship its node_modules from an online machine (no offline npm here)'

Write-Host '== versions ==' -ForegroundColor Cyan
$pn = Join-Path $root 'tools\nodejs\node.exe'
if (Test-Path $pn) {
    Write-Host ('  node ' + ((& $pn --version) 2>&1) + ' | npm ' + ((& (Join-Path $root 'tools\nodejs\npm.cmd') --version) 2>&1))
}

if ($fails -gt 0) {
    Write-Host "`nSELF-CHECK FAILED ($fails). The bundle itself is incomplete." -ForegroundColor Red
    exit 1
}
if ($warns -gt 0) {
    Write-Host "`nBundle core is OK, but $warns source/backend part(s) missing - add them before build/dist." -ForegroundColor Yellow
    exit 0
}
Write-Host "`nALL READY. Offline entry points: scripts\dev.cmd / build.cmd / dist.cmd / start.cmd / check-trial.cmd" -ForegroundColor Green
exit 0
