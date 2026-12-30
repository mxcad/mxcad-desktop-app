# MxCAD Desktop App

基于 **mxcad-app（npm 最新版）** 的本地桌面 CAD 完整工程：Electron(TS) 壳 + 内置 1337 服务 + 内置转换引擎，开箱即可二开、打包出**离线可直接使用**的桌面 CAD。

## 四件套（全部同批试用包，版本匹配）

| 部件 | 位置 | 作用 |
|---|---|---|
| Electron 壳（TS） | `src/electron/` `src/common/` | 窗口、内置服务生命周期、app:// 协议、文件关联、OS 集成 |
| mxcad-app 前端 | npm `mxcad-app`（安装即最新） | 完整 CAD 应用（wasm 内核 + 全部 UI/命令） |
| 内置 1337 服务 | `backend/mxcadserver/`（运行）+ `backend/mxcadserver_src_tsweb/`（源码） | 前端服务链（上传/转 mxweb/存 dwg/打印 PDF/裁剪…），Electron 自动拉起与回收 |
| 本地转换引擎 | `backend/mxcad/`（mxcadassembly.exe + fonts） | dwg/dxf → mxweb 本地转换，无需任何外部服务 |

用户拿到的安装包**不需要任何外部部署的服务端，也不需要用户装 Node**：桌面端启动时用 **Electron 内嵌的 Node**（自身 exe + `ELECTRON_RUN_AS_NODE`）自动在本机拉起 1337 服务（端口被占自动协商 1337–1351），mxcad-app 前端对其调用零感知、零接管。

> 前置要求只在开发/打包机器：Node.js ≥18（工具链 + 开发态内置服务）；开发态可用环境变量 `MX_NODE_EXE` 指定 node 路径。

## 快速上手

```bash
node --version       # 前置（仅开发/打包机器）：Node.js ≥18；最终用户安装包无需装 Node
npm install          # 安装依赖（含 electron，慢可走镜像，见教程）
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
