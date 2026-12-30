// 内置 1337 服务（MxDrawServer）生命周期托管：
// 启动：打包态用 Electron 内嵌 Node（自身 exe + ELECTRON_RUN_AS_NODE=1，用户机器零前提）；
//       开发态用系统 Node（PATH 上的 node，可用 MX_NODE_EXE 指定）。
// → 端口探测/探活 → 崩溃重启一次 → 退出连子树一起回收。
// 配置全部经环境变量注入（backend/mxcadserver/ini.js 的 [MX-PATCH] 消费）。
import { spawn, ChildProcess, spawnSync } from "node:child_process";
import net from "node:net";
import path from "node:path";
import fs from "node:fs";
import { paths, ensureDirs } from "./storage";

let child: ChildProcess | null = null;
let currentPort = 0;
let stopping = false;
let restarts = 0;
let logSink: fs.WriteStream | null = null;

function logLine(s: string): void {
  try {
    fs.appendFileSync(path.join(paths.logs, "server.log"), s + "\n");
  } catch {
    /* ignore */
  }
}

function portFree(p: number): Promise<boolean> {
  return new Promise((resolve) => {
    const srv = net.createServer();
    srv.once("error", () => resolve(false));
    srv.once("listening", () => srv.close(() => resolve(true)));
    srv.listen(p, "127.0.0.1");
  });
}

async function waitForListen(p: number, timeoutMs: number): Promise<boolean> {
  const t0 = Date.now();
  while (Date.now() - t0 < timeoutMs) {
    if (!(await portFree(p))) return true; // 端口被占=服务已监听
    await new Promise((r) => setTimeout(r, 300));
  }
  return false;
}

async function pickPort(): Promise<number> {
  for (let p = 1337; p <= 1351; p++) {
    if (await portFree(p)) return p;
  }
  throw new Error("1337-1351 端口全部被占用");
}

// 服务用哪个 Node 运行时：打包态 = Electron 内嵌 Node（把应用自身 exe 当 node 用，官方 ELECTRON_RUN_AS_NODE 机制）；开发态 = 系统 Node。
function nodeRuntime(): { exe: string; extraEnv: Record<string, string> } {
  if (!paths.isDev) {
    return { exe: process.execPath, extraEnv: { ELECTRON_RUN_AS_NODE: "1" } };
  }
  return { exe: process.env.MX_NODE_EXE || "node", extraEnv: {} };
}

function spawnOnce(p: number): Promise<void> {
  return new Promise((resolve, reject) => {
    const rt = nodeRuntime();
    const appJs = path.join(paths.serverDir, "app.js");
    logSink = fs.createWriteStream(path.join(paths.logs, "server-stdout.log"), { flags: "a" });
    const c = spawn(rt.exe, [appJs], {
      cwd: paths.workspace, // log4js 相对 logs/ 落在这里（安装目录可能只读）
      env: {
        ...process.env,
        ...rt.extraEnv, // 打包态：ELECTRON_RUN_AS_NODE=1
        MX_SERVER_PORT: String(p),
        MX_UPLOAD_ROOT: paths.workspace + "/", // ini 补丁：<root>/mxcad/file/ 为上传与产物目录
        MX_MXBIN_PATH: paths.converterDir + "/", // 转换引擎目录（带结尾斜杠）
      },
      stdio: ["ignore", "pipe", "pipe"],
      windowsHide: true,
    });
    c.stdout?.pipe(logSink);
    c.stderr?.pipe(logSink);
    c.on("error", (e: any) => {
      if (e?.code === "ENOENT") logLine("[server] 未找到系统 Node.js（开发态）：请安装 Node.js（≥18）并确保 node 在 PATH，或设置环境变量 MX_NODE_EXE");
      reject(e);
    });
    c.on("close", (code) => {
      logLine(`[server] 进程退出 code=${code}`);
      if (!stopping && restarts < 1) {
        restarts++;
        logLine("[server] 异常退出，自动重启一次");
        void (async () => {
          try {
            const np = await pickPort();
            currentPort = np;
            writePortFile(np);
            await spawnOnce(np);
          } catch (e: any) {
            logLine("[server] 重启失败: " + e.message);
          }
        })();
      }
    });
    waitForListen(p, 30000).then((ok) =>
      ok ? resolve() : reject(new Error(`服务 ${p} 端口探活超时`))
    );
    child = c;
  });
}

function writePortFile(p: number): void {
  fs.writeFileSync(paths.portFile, JSON.stringify({ port: p, at: Date.now() }));
}

export const cadServer = {
  get port(): number {
    return currentPort;
  },
  get baseUrl(): string {
    return `http://127.0.0.1:${currentPort}`;
  },
  async start(): Promise<number> {
    ensureDirs();
    if (paths.isDev) {
      // 开发态才需要探测系统 Node；打包态用 Electron 内嵌 Node，必然存在
      const probe = spawnSync(process.env.MX_NODE_EXE || "node", ["--version"], { windowsHide: true });
      if (probe.error || probe.status !== 0) {
        throw new Error("未找到系统 Node.js：请先安装 Node.js（≥18），确保命令行 node 可用（或用环境变量 MX_NODE_EXE 指定 node 路径）");
      }
    }
    currentPort = await pickPort();
    writePortFile(currentPort);
    logLine(`[server] 启动 port=${currentPort} dir=${paths.serverDir}`);
    await spawnOnce(currentPort);
    return currentPort;
  },
  async stop(): Promise<void> {
    stopping = true;
    if (child && child.pid) {
      // 连 mxcadassembly 等子树一起回收（win）
      const r = spawnSync("taskkill", ["/pid", String(child.pid), "/T", "/F"], { windowsHide: true });
      if (r.status !== 0 && child.pid) child.kill("SIGKILL");
    }
    logSink?.end();
    logSink = null;
  },
};
