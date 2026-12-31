// 渲染层：mxcad-app 完整 CAD 应用（web 形态，服务链原生可用）。
// 这里只加两样东西：冒烟桥 __mxTest（主进程自动化用）与桌面便利命令（系统对话框打开本地图纸）。
import "./ui-config-preload"; // 必须最先：预写自定义 UI 配置（见该文件注释）
import "mxcad-app/style";
import { MxCADView } from "mxcad-app";
import { MxCpp } from "mxcad";
import { MxFun, MxType } from "mxdraw";
import { setupWindowButtons } from "./window-buttons";

// 冒烟桥：先于 create() 定义，create 抛错也能暴露诊断入口；主进程 executeJavaScript 依赖它
window.__mxTest = {
  ready() {
    try {
      return !!MxCpp.getCurrentMxCAD();
    } catch {
      return false;
    }
  },
  openUrl(url: string, _name?: string): boolean {
    try {
      const mxcad = MxCpp.getCurrentMxCAD();
      if (!mxcad) return false;
      mxcad.openWebFile(url);
      // 打开是异步过程，稍后全幅显示（验证脚本轮询实体统计，不依赖这里的时机）
      window.setTimeout(() => {
        try {
          mxcad.zoomAll();
        } catch {
          /* ignore */
        }
      }, 3000);
      return true;
    } catch {
      return false;
    }
  },
  stats(): number {
    try {
      return MxCpp.getCurrentMxCAD().getDatabase().currentSpace.getAllEntityId().length;
    } catch {
      return -1;
    }
  },
  runCmd(cmd: string): boolean {
    try {
      MxFun.sendStringToExecute(cmd);
      return true;
    } catch {
      return false;
    }
  },
};

// 完整 CAD 应用（mxcad-app 内置 mxcad/mxdraw wasm 核心）
const mxcadView = new MxCADView();
mxcadView.create();
const mxcadObj = mxcadView.mxcad;

// 自绘窗口三钮：注入到标题行功能按钮组之后（官方桌面分支同型排布）
setupWindowButtons();

// 命令注册时机走官方形态：MxCADView 的 mxcad 对象监听 "init"，init 事件后注册所有命令
mxcadObj.on("init", () => {
  console.log("mx:init");

  // 注册所有命令
  // 调试命令：命令行输入 Mx_debug 切换 DevTools（原桌面工程 MxCADAppElectron 同型实现：
  // 渲染层命令 -> 壳层桥 debugTools -> 主进程 handle 开/关 webContents DevTools）
  // 带 MCRX_DISABLE_OVERWRITING 标志注册：本注册发生在 init 回调（先于 mxcad-app 包内置命令注册），
  // 保护标志使包内置的同名空壳命令（web 构建）后续无法覆盖本实现
  MxFun.addCommand(
    "Mx_debug",
    async () => {
      if (!window.MxCadHost) {
        MxFun.acutPrintf("桌面壳桥不可用（仅 Electron 内可用）");
        return;
      }
      await window.MxCadHost.debugTools();
    },
    MxType.MxCommandFlag.MCRX_DISABLE_OVERWRITING
  );
});
