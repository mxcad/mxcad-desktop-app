// 主进程 <-> 渲染进程 IPC 契约（单一来源：electron 与 src 两侧共享）
export const Ipc = {
  /** 查询内置服务与路径信息 */
  AppMeta: "mxcad:app-meta",
  /** 窗口控制（渲染层自绘窗钮 -> 主进程，官方桌面分支同型） */
  WinControl: "mxcad:win-control",
  /** 调试控制台：切换 DevTools 开/关（命令 Mx_DevTools，原桌面工程 debugTools 同型） */
  DebugTools: "mxcad:debug-tools",
  /** 最大化状态变化（主进程 -> 渲染层，保持 maximize/restore 图标同步） */
  WinStateChanged: "mxcad:win-state",
} as const;

export type WinControlAction = "minimize" | "max-toggle" | "close";

export interface AppMeta {
  dev: boolean;
  serverPort: number;
  workspaceDir: string;
  downloadsDir: string;
}
