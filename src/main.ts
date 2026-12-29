// 渲染层：mxcad-app 完整 CAD 应用（web 形态，服务链原生可用）。
// 这里只加两样东西：冒烟桥 __mxTest（主进程自动化用）与桌面便利命令（系统对话框打开本地图纸）。
import "mxcad-app/style";
import { MxCADView } from "mxcad-app";
import { MxCpp } from "mxcad";
import { MxFun } from "mxdraw";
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
new MxCADView().create();

// 自绘窗口三钮：注入到标题行功能按钮组之后（官方桌面分支同型排布）
setupWindowButtons();

// 顶栏"打开DWG(本地)"按钮：走壳层系统对话框 + 本地引擎转换 + 直接打开。
// （内建"打开文件"入口保持原生 webuploader -> 内置服务上传链，未做任何接管）
MxFun.addCommand("Mx_OpenLocalDwg", async () => {
  const r = await window.MxCadHost?.openDwgLocal();
  if (!r) {
    MxFun.acutPrintf("桌面壳桥不可用（仅 Electron 内可用）");
    return;
  }
  if (!r.ok && !r.canceled) MxFun.acutPrintf("打开失败：" + (r.error || "未知错误"));
});
