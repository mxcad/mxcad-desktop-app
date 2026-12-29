// 桌面壳主进程：内置服务(1337)生命周期 + app:// 协议 + 文件关联四路打开 + 冒烟台架。
// 功能链分工：打开/另存/打印/裁剪走内置服务原生链；壳层只做 OS 集成与引擎直调增强。
import { app, BrowserWindow, ipcMain, dialog, session, type OpenDialogOptions } from "electron";
import path from "node:path";
import fs from "node:fs";
import { Ipc, type OpenDwgLocalResult, type WinControlAction } from "@common/ipc";
import { registerPrivilegedSchemes, serveAppProtocol } from "./protocol";
import { cadServer } from "./services/cadServer";
import { runConvert, ensureDir } from "./services/converter";
import { paths, ensureDirs } from "./services/storage";

const isDev = !app.isPackaged;
const DEV_URL = process.env.VITE_DEV_SERVER_URL ?? "http://localhost:5173";

registerPrivilegedSchemes();

let win: BrowserWindow | null = null;
let pendingOpenPath: string | null = null;
let quitStarted = false;

const smokeLogFile = process.env.MX_SMOKE_LOG || "";
function logMsg(s: string): void {
  console.log(s);
  const line = `[${new Date().toISOString()}] ${s}`;
  try {
    fs.appendFileSync(path.join(paths.logs, "app.log"), line + "\n");
  } catch {
    /* ignore */
  }
  if (smokeLogFile) {
    try {
      fs.appendFileSync(smokeLogFile, line + "\n");
    } catch {
      /* ignore */
    }
  }
}

function isSupportedDoc(p: string): boolean {
  return /\.(dwg|dxf|mxweb)$/i.test(p);
}
function docPathFromArgv(argv: string[]): string | null {
  for (let i = argv.length - 1; i >= 0; i--) {
    const a = argv[i];
    if (a && isSupportedDoc(a)) {
      try {
        if (fs.statSync(a).isFile()) return a;
      } catch {
        /* ignore */
      }
    }
  }
  return null;
}

// 单实例：已运行时双击/外部唤起统一转交给已有实例
const gotLock = app.requestSingleInstanceLock();
if (!gotLock) {
  app.quit();
} else {
  app.on("second-instance", (_e, argv) => {
    const p = docPathFromArgv(argv);
    if (p) void openDocPath(p);
    if (win) {
      if (win.isMinimized()) win.restore();
      win.focus();
    }
  });
  app.on("open-file", (_e, p) => {
    pendingOpenPath = p; // mac 冷启动
  });
}
pendingOpenPath = docPathFromArgv(process.argv); // win 冷启动（关联打开）

async function waitBridgeReady(timeoutMs: number): Promise<boolean> {
  const t0 = Date.now();
  while (Date.now() - t0 < timeoutMs) {
    try {
      const ok =
        !!win &&
        (await win.webContents.executeJavaScript("!!(window.__mxTest && window.__mxTest.ready && window.__mxTest.ready())", true));
      if (ok) return true;
    } catch {
      /* 页面尚未就绪 */
    }
    await new Promise((r) => setTimeout(r, 500));
  }
  return false;
}

function uniqueOutName(src: string): string {
  const base = (path.basename(src).replace(/\.(dwg|dxf|mxweb)$/i, "") || "file").replace(/[^\w.\-]+/g, "_");
  return `${base}-${Date.now()}.mxweb`;
}

// 统一打开入口：dwg/dxf 本地引擎转换 -> 产物进 <workspace>/mxcad/file -> 服务同名静态 URL 喂前端
async function openDocPath(srcPath: string): Promise<{ ok: boolean; error?: string }> {
  try {
    if (!win) return { ok: false, error: "窗口尚未就绪" };
    ensureDirs();
    const name = path.basename(srcPath);
    const outname = uniqueOutName(srcPath);
    let url: string;
    if (/\.mxweb$/i.test(srcPath)) {
      fs.copyFileSync(srcPath, path.join(paths.mxcadFileDir, outname));
      url = `${cadServer.baseUrl}/mxcad/file/${encodeURIComponent(outname)}`;
    } else {
      const c = await runConvert(srcPath, outname, paths.mxcadFileDir);
      if ("error" in c) return { ok: false, error: c.error };
      url = `${cadServer.baseUrl}/mxcad/file/${encodeURIComponent(outname)}`;
    }
    if (!(await waitBridgeReady(120000))) return { ok: false, error: "渲染层桥未就绪" };
    const opened = await win.webContents.executeJavaScript(
      `window.__mxTest.openUrl(${JSON.stringify(url)}, ${JSON.stringify(name)})`,
      true
    );
    if (!opened) return { ok: false, error: "openUrl 调用失败" };
    return { ok: true };
  } catch (e: any) {
    return { ok: false, error: e?.message || String(e) };
  }
}

ipcMain.handle(Ipc.OpenDwgLocal, async (): Promise<OpenDwgLocalResult> => {
  const opts: OpenDialogOptions = {
    title: "打开图纸",
    properties: ["openFile"],
    filters: [{ name: "CAD 图纸", extensions: ["dwg", "dxf", "mxweb"] }],
  };
  const r = win ? await dialog.showOpenDialog(win, opts) : await dialog.showOpenDialog(opts);
  if (r.canceled || !r.filePaths[0]) return { ok: false, canceled: true };
  const o = await openDocPath(r.filePaths[0]);
  return o.ok ? { ok: true, name: path.basename(r.filePaths[0]) } : { ok: false, error: o.error };
});

ipcMain.handle(Ipc.AppMeta, () => ({
  dev: isDev,
  serverPort: cadServer.port,
  workspaceDir: paths.workspace,
  downloadsDir: paths.downloads,
}));

// 窗口控制：渲染层自绘的 mdi 窗钮（官方桌面分支同型）经此回落主进程
ipcMain.handle(Ipc.WinControl, (_e, action: WinControlAction): boolean => {
  if (!win || win.isDestroyed()) return false;
  if (action === "minimize") win.minimize();
  else if (action === "max-toggle") (win.isMaximized() ? win.unmaximize() : win.maximize());
  else if (action === "close") win.close();
  else return false;
  return win.isMaximized();
});

async function createWindow(): Promise<void> {
  win = new BrowserWindow({
    width: 1440,
    height: 900,
    // 无边框：界面只有 mxcad-app 本体（官方桌面工程 frame:false 同型）。
    // 窗口三钮为渲染层自绘 mdi 按钮（src/window-buttons.ts），排在标题行功能按钮之后；
    // 拖拽/双击最大化走 mxcad-app 自带 .mx-app-drag 区。不使用原生 WCO。
    titleBarStyle: "hidden",
    webPreferences: {
      preload: path.join(__dirname, "preload.js"),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });
  win.setMenuBarVisibility(false);
  const sendWinState = () => win?.webContents.send(Ipc.WinStateChanged, win.isMaximized());
  win.on("maximize", sendWinState);
  win.on("unmaximize", sendWinState);
  win.webContents.on("console-message", (_e, level, message, line, sourceId) => {
    logMsg(`[renderer L${level}] ${message} (${sourceId}:${line})`);
  });
  win.webContents.on("did-fail-load", (_e, code, desc, url) => {
    logMsg(`[main] did-fail-load code=${code} desc=${desc} url=${url}`);
  });
  win.webContents.on("render-process-gone", (_e, d) => {
    logMsg("[main] render-process-gone " + JSON.stringify(d));
  });
  if (isDev) await win.loadURL(DEV_URL);
  else await win.loadURL("app://root/index.html");
}

app.whenReady().then(async () => {
  ensureDirs();
  // 先起内置服务并完成探活，再开窗口：前端初始化时 1337 必须已就绪
  try {
    const p = await cadServer.start();
    logMsg(`[main] 内置服务就绪 port=${p}`);
  } catch (e: any) {
    logMsg("[main] 内置服务启动失败: " + (e?.stack || e));
  }
  if (!isDev) serveAppProtocol(paths.distDir, paths.mxServerConfigSrc, () => cadServer.port);
  // web 形态的下载动作（savedwg/savepdf/cut_dwg 产物等）直接落盘到 downloads/
  session.defaultSession.on("will-download", (_e, item) => {
    ensureDir(paths.downloads);
    item.setSavePath(path.join(paths.downloads, item.getFilename()));
    logMsg("[main] 下载保存 -> " + item.getSavePath());
  });
  await createWindow();
  logMsg(`[main] ready, isDev=${isDev}`);
  if (pendingOpenPath) {
    const p = pendingOpenPath;
    pendingOpenPath = null;
    const r = await openDocPath(p);
    logMsg("[main] 关联打开 " + p + (r.ok ? " 成功" : " 失败: " + r.error));
  }
  if (process.env.MX_TEST_OPEN) void runSmoke();
});

app.on("before-quit", (e) => {
  if (quitStarted) return;
  quitStarted = true;
  e.preventDefault();
  void cadServer.stop().finally(() => app.exit(0));
});
app.on("window-all-closed", () => {
  if (process.platform !== "darwin") app.quit();
});

// —— 冒烟台架：MX_TEST_OPEN=<dwg绝对路径> 时自动执行 打开→实体数→截图→服务端点校验 ——
async function runSmoke(): Promise<void> {
  const step = (s: string) => logMsg("[smoke] " + s);
  try {
    const src = process.env.MX_TEST_OPEN!;
    step("打开图纸: " + src);
    const r = await openDocPath(src);
    if (!r.ok) throw new Error("打开失败: " + r.error);
    const t0 = Date.now();
    let stats = -1;
    while (Date.now() - t0 < 90000) {
      stats = Number(await win!.webContents.executeJavaScript("window.__mxTest.stats()", true));
      if (stats > 0) break;
      await new Promise((rr) => setTimeout(rr, 1000));
    }
    step("实体数=" + stats + (stats > 0 ? " OK" : " FAIL"));
    const img = await win!.webContents.capturePage();
    const shot = path.join(paths.logs, "smoke-screenshot.png");
    fs.writeFileSync(shot, img.toPNG());
    step("截图 -> " + shot);

    // 服务端点校验：取最新转换产物 mxweb 作为输入
    const dir = paths.mxcadFileDir;
    const latest = fs
      .readdirSync(dir)
      .filter((f) => f.endsWith(".mxweb"))
      .sort((a, b) => fs.statSync(path.join(dir, b)).mtimeMs - fs.statSync(path.join(dir, a)).mtimeMs)[0];
    if (!latest) throw new Error("无转换产物 mxweb");
    const bytes = fs.readFileSync(path.join(dir, latest));
    const post = async (route: string, param?: object): Promise<any> => {
      const fd = new FormData();
      fd.append("file", new Blob([bytes]), "smoke.mxweb");
      if (param) fd.append("param", JSON.stringify(param));
      const resp = await fetch(cadServer.baseUrl + route, { method: "POST", body: fd });
      return resp.json();
    };
    const checkArtifact = async (j: any, label: string): Promise<void> => {
      if (j && j.code === 0 && j.file) {
        const g = await fetch(`${cadServer.baseUrl}/mxcad/file/${encodeURIComponent(j.file)}`);
        const ab = await g.arrayBuffer();
        step(`${label}: code=0 产物=${j.file} 静态回读=${g.status} ${ab.byteLength}字节 ${ab.byteLength > 0 ? "OK" : "FAIL"}`);
      } else {
        step(`${label}: FAIL ${JSON.stringify(j).slice(0, 200)}`);
      }
    };
    const j1 = await post("/mxcad/savemxweb");
    step("savemxweb: " + JSON.stringify(j1).slice(0, 120));
    await checkArtifact(await post("/mxcad/savedwg"), "savedwg");
    // print_to_pdf 契约（实测）：必须带 roate_angle + 打印范围四坐标（字符串），前端打印面板真实传值
    await checkArtifact(
      await post("/mxcad/print_to_pdf", {
        width: "2000",
        height: "1200",
        roate_angle: 0,
        bd_pt1_x: "-50000",
        bd_pt1_y: "-50000",
        bd_pt2_x: "50000",
        bd_pt2_y: "50000",
        colorPolicy: "mono",
      }),
      "print_to_pdf"
    );
    step("SMOKE-DONE");
  } catch (e: any) {
    step("SMOKE-DONE FAIL: " + (e?.stack || e));
  } finally {
    if (process.env.MX_TEST_QUIT) setTimeout(() => app.quit(), 1500);
  }
}
