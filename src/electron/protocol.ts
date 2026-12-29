// 打包后前端供给协议：app://root/ -> dist（wasm 不能走 file://，MIME 自控尤其 application/wasm）；
// 同时运行时改写 mxServerConfig.json（与 dev 中间件同一职责）。
// node fs 可透明读 asar 内文件，因此 asar 保持开启、字体/wasm 均可直取。
import { protocol } from "electron";
import fs from "node:fs";
import path from "node:path";
import { mimeOf } from "@common/mime";
import { rewriteMxServerConfig } from "@common/server-config";

export function registerPrivilegedSchemes(): void {
  protocol.registerSchemesAsPrivileged([
    { scheme: "app", privileges: { standard: true, secure: true, supportFetchAPI: true, stream: true } },
  ]);
}

export function serveAppProtocol(distDir: string, cfgSrcFile: string, getPort: () => number): void {
  protocol.handle("app", (req) => {
    const u = new URL(req.url);
    if (u.host !== "root") return new Response("bad host", { status: 400 });
    const rel = decodeURIComponent(u.pathname).replace(/^\/+/, "") || "index.html";
    if (rel === "mxServerConfig.json" || rel === "mxcadAppAssets/mxServerConfig.json") {
      const cfg = JSON.parse(fs.readFileSync(cfgSrcFile, "utf8"));
      return new Response(JSON.stringify(rewriteMxServerConfig(cfg, getPort())), {
        headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
      });
    }
    const file = path.join(distDir, rel);
    if (!file.startsWith(distDir) || !fs.existsSync(file) || !fs.statSync(file).isFile()) {
      return new Response("not found", { status: 404 });
    }
    return new Response(fs.readFileSync(file), { headers: { "Content-Type": mimeOf(file) } });
  });
}
