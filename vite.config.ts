import fs from "node:fs";
import path from "node:path";
import { defineConfig } from "vite";
import Electron from "vite-plugin-electron";
import { mxcadAssetsPlugin } from "mxcad-app/vite";
import { rewriteMxServerConfig } from "./src/common/server-config";
import { mimeOf } from "./src/common/mime";

const alias = { "@common": path.resolve(__dirname, "src/common") };
const PORT_FILE = path.resolve(__dirname, "workspace", "server-port.json");
const MX_ASSETS_CFG = path.resolve(__dirname, "node_modules/mxcad-app/dist/mxcadAppAssets/mxServerConfig.json");

function actualServerPort(): number {
  try {
    const j = JSON.parse(fs.readFileSync(PORT_FILE, "utf8"));
    return typeof j.port === "number" ? j.port : 1337;
  } catch {
    return 1337;
  }
}

// dev 专用：与打包后 app:// 协议同一职责 —— 运行时改写 mxServerConfig.json
// （注入内置服务实际端口 / 禁用无关服务），不改动构建产物
function dynamicMxServerConfig() {
  return {
    name: "dynamic-mxserverconfig",
    configureServer(server: any) {
      const handler = (req: any, res: any, next: any) => {
        if (!/\/(mxcadAppAssets\/)?mxServerConfig\.json$/.test(req.url || "")) return next();
        const cfg = JSON.parse(fs.readFileSync(MX_ASSETS_CFG, "utf8"));
        res.setHeader("Content-Type", "application/json");
        res.end(JSON.stringify(rewriteMxServerConfig(cfg, actualServerPort())));
      };
      server.middlewares.use(handler);
    },
  };
}

// dev 专用：把服务产物目录挂到 http://localhost:5173/mxcad/file/，
// 与打包后内置服务的同名静态映射等价（壳层直调引擎的产物也能被前端取到）
function serveServiceFileDir() {
  return {
    name: "serve-mxcad-file-dir",
    configureServer(server: any) {
      server.middlewares.use("/mxcad/file", (req: any, res: any, next: any) => {
        const root = path.resolve(__dirname, "workspace", "mxcad", "file");
        const rel = decodeURIComponent((req.url || "").split("?")[0]).replace(/^\/+/, "");
        const file = path.join(root, rel);
        if (!file.startsWith(root) || !fs.existsSync(file) || !fs.statSync(file).isFile()) return next();
        res.setHeader("Content-Type", mimeOf(file));
        fs.createReadStream(file).pipe(res);
      });
    },
  };
}

export default defineConfig({
  plugins: [
    Electron([
      {
        entry: "src/electron/main.ts",
        vite: {
          resolve: { alias },
          build: {
            outDir: "dist-electron",
            sourcemap: true,
            rollupOptions: { external: ["electron"] },
          },
        },
      },
      {
        entry: "src/electron/preload.ts",
        onstart: (args) => args.reload(),
        vite: {
          resolve: { alias },
          build: { outDir: "dist-electron", rollupOptions: { external: ["electron"] } },
        },
      },
    ]),
    dynamicMxServerConfig(),
    serveServiceFileDir(),
    mxcadAssetsPlugin({
      // 单线程 wasm(2d-st)：省去多线程模式的跨源隔离响应头要求
      isWasmSt: true,
      transformMxUiConfig: (config: any) => {
        config.title = "MxCAD Desktop App";
        config.headerTitle = "MxCAD Desktop App";
        // 顶栏左上 logo 换为 Electron 官方原子图标（public/electron-icon.svg，dev 与打包 dist 同路径）
        config.logoImg = "/electron-icon.svg";
        // 桌面便利入口：走壳层系统对话框 + 本地引擎转换（内建"打开文件"仍走服务上传链，原生可用）
        config.mTopButtonBarData = [
          { icon: "dakaidwg", prompt: "打开DWG(本地)", cmd: "Mx_OpenLocalDwg" },
          ...(config.mTopButtonBarData || []),
        ];
        return config;
      },
    }),
  ],
  resolve: { alias },
  server: {
    port: 5183,
    strictPort: true,
    // 排除非源码目录监听：否则服务产物/日志变更会触发整页 reload 打断应用启动
    watch: {
      ignored: ["**/release*/**", "**/workspace/**", "**/logs/**", "**/backend/**", "**/dist/**", "**/dist-electron/**", "**/node_modules/**"],
    },
  },
  build: { outDir: "dist" },
});
