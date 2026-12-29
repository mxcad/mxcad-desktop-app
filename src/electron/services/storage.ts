import { app } from "electron";
import path from "node:path";
import fs from "node:fs";

const isDev = !app.isPackaged;
// dev=工程根目录；打包后=resources/app.asar（只读资源定位用；一切写入走 userData）
const projectRoot = app.getAppPath();
const workspace = isDev ? path.join(projectRoot, "workspace") : path.join(app.getPath("userData"), "workspace");

export const paths = {
  isDev,
  projectRoot,
  workspace,
  mxcadFileDir: path.join(workspace, "mxcad", "file"), // 与内置服务的上传/产物目录同一位置
  downloads: path.join(workspace, "downloads"),
  logs: path.join(workspace, "logs"),
  portFile: path.join(workspace, "server-port.json"),
  // 内置只读资源：dev=工程 backend/；打包=安装目录 resources/（extraResources 落点）
  converterDir: isDev
    ? path.join(projectRoot, "backend", "mxcad", "bin")
    : path.join(process.resourcesPath, "mxcad", "bin"),
  serverDir: isDev ? path.join(projectRoot, "backend", "mxcadserver") : path.join(process.resourcesPath, "mxcadserver"),
  distDir: path.join(projectRoot, "dist"), // 打包后在 asar 内，node fs 可透明读取
  mxServerConfigSrc: path.join(projectRoot, "dist", "mxcadAppAssets", "mxServerConfig.json"),
};

export function ensureDirs(): void {
  for (const d of [paths.workspace, paths.mxcadFileDir, paths.downloads, paths.logs]) {
    fs.mkdirSync(d, { recursive: true });
  }
}
