import { contextBridge, ipcRenderer } from "electron";
import { Ipc, type WinControlAction } from "@common/ipc";

// 注意：不能占用 window.MxElectronAPI —— mxcad-app 检测到该对象会进入官方桌面分支，
// 其契约巨大（viewTab 多标签/onShowMessage 等），部分实现会导致初始化抛错。
// 本项目前端保持 web 形态（服务链原生可用），壳层桥用独立命名空间 MxCadHost。
contextBridge.exposeInMainWorld("MxCadHost", {
  openDwgLocal: () => ipcRenderer.invoke(Ipc.OpenDwgLocal),
  appMeta: () => ipcRenderer.invoke(Ipc.AppMeta),
  winControl: (action: WinControlAction) => ipcRenderer.invoke(Ipc.WinControl, action),
  onWinState: (cb: (maximized: boolean) => void) => {
    ipcRenderer.on(Ipc.WinStateChanged, (_e, maximized) => cb(!!maximized));
  },
});
