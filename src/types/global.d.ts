import type { AppMeta, OpenDwgLocalResult, WinControlAction } from "@common/ipc";

declare global {
  interface Window {
    /** 桌面壳桥（独立命名空间；不占用官方 MxElectronAPI） */
    MxCadHost?: {
      openDwgLocal(): Promise<OpenDwgLocalResult>;
      appMeta(): Promise<AppMeta>;
      winControl(action: WinControlAction): Promise<boolean>;
      onWinState(cb: (maximized: boolean) => void): void;
    };
    /** 冒烟/回归测试桥：主进程 executeJavaScript 自动化入口（教程有说明） */
    __mxTest?: {
      ready(): boolean;
      openUrl(url: string, name?: string): boolean;
      stats(): number;
      runCmd(cmd: string): boolean;
    };
  }
}

export {};
