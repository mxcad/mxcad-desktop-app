# MxCAD Desktop App

基于 **mxcad-app（npm 最新版）** 的本地桌面 CAD 完整工程：Electron(TS) 壳 + 内置 1337 服务 + 内置转换引擎，开箱即可二开、打包出**离线可直接使用**的桌面 CAD。

## 🚀 新机器部署（推荐入口，离线免装环境）

clone 本仓库后**不联网、不跑 npm install**，下载两个预置包并用自带 `tools\7zip` 解压合并，即可编译打包：

- 离线依赖资源包（150 MB，含全部 node_modules + 便携 Node + NSIS 工具链）：<https://aicad.mxdraw3d.com/downland/mxcad-offline-resource.7z>
- 本地转换引擎（13 MB）：<https://aicad.mxdraw3d.com/downland/mxcadassembly.zip>

**完整图文步骤见 [快速开始.md](./快速开始.md)**（下载 → 解压到指定位置 → 自检 → `scripts\dist.cmd` 出安装包）。

## 四件套（全部同批试用包，版本匹配）

| 部件 | 位置 | 作用 |
|---|---|---|
| Electron 壳（TS） | `src/electron/` `src/common/` | 窗口、内置服务生命周期、app:// 协议、文件关联、OS 集成 |
| mxcad-app 前端 | npm `mxcad-app`（安装即最新） | 完整 CAD 应用（wasm 内核 + 全部 UI/命令） |
| 内置 1337 服务 | `backend/mxcadserver/`（运行）+ `backend/mxcadserver_src_tsweb/`（源码） | 前端服务链（上传/转 mxweb/存 dwg/打印 PDF/裁剪…），Electron 自动拉起与回收 |
| 本地转换引擎 | `backend/mxcad/bin/`（mxcadassembly.exe + mxcad_ini.json，**首次 npm install 自动下载**；运行库 DLL/fonts 已入库） | dwg/dxf → mxweb 本地转换，无需任何外部服务 |

用户拿到的安装包**不需要任何外部部署的服务端，也不需要用户装 Node**：桌面端启动时用 **Electron 内嵌的 Node**（自身 exe + `ELECTRON_RUN_AS_NODE`）自动在本机拉起 1337 服务（端口被占自动协商 1337–1351），mxcad-app 前端对其调用零感知、零接管。

> 前置要求只在开发/打包机器：Node.js ≥18（工具链 + 开发态内置服务）；开发态可用环境变量 `MX_NODE_EXE` 指定 node 路径。

## 首次运行：安装与下载要求

工程本体（Electron 壳、内置服务代码、运行库 DLL/fonts）已随仓库入库；以下部件**不入库、需联网获取**，第一次跑工程前请备齐：

| 需获取的东西 | 来源 | 落点 | 体量 |
|---|---|---|---|
| 转换引擎 `mxcadassembly.exe` + `mxcad_ini.json` | `https://aicad.mxdraw3d.com/downland/mxcadassembly.zip` | `backend/mxcad/bin/` | zip ~13.3 MB（解压后 exe ~35 MB） |
| 前端依赖 + Electron | npm registry | `node_modules/` | — |
| 内置服务依赖 | npm registry | `backend/mxcadserver/node_modules/` | ~153 包 |

前置要求：**Node.js ≥18.18**（见 `package.json` 的 `engines`；工程构建与内置服务共用）。

**一条命令备齐**——`npm install` 的 `postinstall` 会自动完成两件事：① 下载并解压转换引擎到 `backend/mxcad/bin/`（exe 已存在则跳过，幂等）；② 安装内置服务依赖。

手动/可选：

```bash
npm run install:converter             # 只装转换引擎（幂等，已存在则跳过）
npm run install:converter -- --force  # 强制重新下载
```

内网 / 离线（访问不了上面的下载地址时）：

- 整体跳过引擎下载：设环境变量 `MXCONVERTER_SKIP=1`（后续可再设 `MXCONVERTER_URL` 指向内网镜像跑 `install:converter`，或按[二开教程.md](./二开教程.md)第 8 节整目录替换 `backend/mxcad`）；
- 换下载地址：设 `MXCONVERTER_URL=<你的镜像地址>`；强制重下也可用 `MXCONVERTER_FORCE=1`。

> 下载来的 `mxcadassembly.exe`、`mxcad_ini.json` 已进 `.gitignore`，不入库（exe ~35 MB）；zip 下到系统临时目录、解压后自动删除。解压由 devDependency `extract-zip` 完成（专为解开下载的 `mxcadassembly.zip` 而引入，随 `npm install` 装好，无需单独处理）。

## 快速上手

```bash
node --version       # 前置（仅开发/打包机器）：Node.js ≥18；最终用户安装包无需装 Node
npm install          # 安装依赖(含 electron) + 自动下载转换引擎 + 装内置服务依赖；详见上节，慢可走镜像
npm run check:trial  # 试用自检：转换引擎 code:0 即可开工
npm run dev          # 开发模式（http://localhost:5183，Electron 窗口自动弹出）
npm run build        # 前端生产构建 -> dist/
npm run dist:win     # 打包 -> release/ 下 nsis 安装包
npm run typecheck    # TS 全量类型检查
```

一键冒烟（自动验证 打开图纸/实体渲染/另存 dwg/打印 PDF/转 mxweb 全链路）：

```bash
bash test/smoke/smoke-dev.sh    # dev 态
bash test/smoke/smoke-pack.sh   # 打包态（构建 + win-unpacked 实跑）
```

产物：`release/MxCAD Desktop App-1.0.0-win-x64.exe`（nsis 安装包）。

## ⚠️ 试用期限

`backend/mxcad`、`backend/mxcadserver`、mxcad-app wasm 均为 **20261227 试用包**（试用期 600 天）。到期表现：转换/内核拒绝工作。续期办法与三包配套替换规则见 [二开教程.md](./二开教程.md) 第 8 节。

## 二开入口

完整机制说明、二次开发指南（自定义命令 / 改 UI / 加服务端接口 / 扩展 IPC）、契约清单、FAQ 见 **[二开教程.md](./二开教程.md)**。
