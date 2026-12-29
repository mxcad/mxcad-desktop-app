// 主进程 <-> 渲染进程 IPC 契约（单一来源：electron 与 src 两侧共享）
export const Ipc = {
  /** 壳层弹出系统文件对话框选 DWG/DXF/MXWEB，主进程完成转换并直接在画布打开 */
  OpenDwgLocal: "mxcad:open-dwg-local",
  /** 查询内置服务与路径信息 */
  AppMeta: "mxcad:app-meta",
  /** 窗口控制（渲染层自绘窗钮 -> 主进程，官方桌面分支同型） */
  WinControl: "mxcad:win-control",
  /** 最大化状态变化（主进程 -> 渲染层，保持 maximize/restore 图标同步） */
  WinStateChanged: "mxcad:win-state",
} as const;

export type WinControlAction = "minimize" | "max-toggle" | "close";

export type OpenDwgLocalResult = { ok: true; name: string } | { ok: false; error?: string; canceled?: true };

export interface AppMeta {
  dev: boolean;
  serverPort: number;
  workspaceDir: string;
  downloadsDir: string;
}
