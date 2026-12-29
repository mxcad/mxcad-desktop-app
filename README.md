# MxCAD Desktop App

A complete local desktop CAD project based on **mxcad-app (latest npm version)**: Electron (TS) shell + built-in 1337 service + built-in conversion engine. Ready for secondary development out of the box, and can be packaged into an **offline, directly usable** desktop CAD.

## Four Components (All from the Same Trial Package Batch, Version-Matched)

| Component | Location | Purpose |
|---|---|---|
| Electron shell (TS) | `src/electron/` `src/common/` | Window, built-in service lifecycle, app:// protocol, file association, OS integration |
| mxcad-app frontend | npm `mxcad-app` (latest upon install) | Complete CAD application (wasm kernel + all UI/commands) |
| Built-in 1337 service | `backend/mxcadserver/` (runtime) + `backend/mxcadserver_src_tsweb/` (source) | Frontend service chain (upload / convert to mxweb / save dwg / print PDF / crop...), automatically launched and cleaned up by Electron |
| Local conversion engine | `backend/mxcad/` (mxcadassembly.exe + fonts) | Local dwg/dxf → mxweb conversion, no external service required |

The installer users receive **does not depend on any external deployment**: when the desktop app starts, it automatically launches the 1337 service locally (if the port is occupied, it automatically negotiates 1337–1351). The mxcad-app frontend has zero awareness of and zero intervention in this.

## Quick Start

```bash
npm install          # Install dependencies (including electron; use a mirror if slow, see tutorial)
npm run check:trial  # Trial self-check: conversion engine code:0 means ready to go
npm run dev          # Development mode (http://localhost:5183, Electron window opens automatically)
npm run build        # Frontend production build -> dist/
npm run dist:win     # Package -> nsis installer under release/
npm run typecheck    # Full TS type check
```

One-click smoke test (automatically verifies the full chain: open drawing / entity rendering / save as dwg / print PDF / convert to mxweb):

```bash
bash test/smoke/smoke-dev.sh    # dev mode
bash test/smoke/smoke-pack.sh   # packaged mode (build + actual run of win-unpacked)
```

Output: `release/MxCAD Desktop App-1.0.0-win-x64.exe` (nsis installer).

## ⚠️ Trial Period

`backend/mxcad`, `backend/mxcadserver`, and the mxcad-app wasm are all **20261227 trial packages** (600-day trial period). Upon expiration: conversion/kernel will refuse to work. For renewal methods and the matching replacement rules for the three packages, see Section 8 of [二开教程.md](./二开教程.md).

## Secondary Development Entry Points

For complete mechanism descriptions, secondary development guides (custom commands / UI modification / adding server-side APIs / extending IPC), contract lists, and FAQ, see **[二开教程.md](./二开教程.md)**.
