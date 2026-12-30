#!/usr/bin/env node
// 构建后清理 dist/mxcadAppAssets：
// 1) 删除 mxcad-app 预压缩 *.gz —— app:// 协议与 1337 服务都不做 gzip 内容协商，纯属安装包死重；
//    （插件选项 enableCompressedAssets 存在 `|| true` 缺陷，传 false 也关不掉，只能在产物侧裁）
// 2) 仅当 vite.config 声明 isWasmSt:true（当前单线程模式）时，删除未启用的 wasm 变体；
//    模式一旦改变（用 2d / x64），此守卫自动停止裁剪，源与包内变体始终保留。
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const assets = path.join(root, "dist", "mxcadAppAssets");

if (!fs.existsSync(assets)) {
  console.log("dist/mxcadAppAssets 不存在，跳过清理");
  process.exit(0);
}

let files = 0;
let bytes = 0;
function walk(dir) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p);
    else if (e.name.endsWith(".gz")) {
      bytes += fs.statSync(p).size;
      fs.rmSync(p);
      files++;
    }
  }
}
walk(assets);

const wasmDir = path.join(assets, "wasm");
const stMode = fs.existsSync(path.join(root, "vite.config.ts")) &&
  /isWasmSt:\s*true/.test(fs.readFileSync(path.join(root, "vite.config.ts"), "utf8"));
let dirs = 0;
if (stMode && fs.existsSync(path.join(wasmDir, "2d-st"))) {
  for (const v of ["2d", "2d-x64", "2d-x64-st"]) {
    const p = path.join(wasmDir, v);
    if (fs.existsSync(p)) {
      bytes += dirSize(p);
      fs.rmSync(p, { recursive: true, force: true });
      dirs++;
    }
  }
}

function dirSize(d) {
  let s = 0;
  for (const e of fs.readdirSync(d, { withFileTypes: true })) {
    const p = path.join(d, e.name);
    s += e.isDirectory() ? dirSize(p) : fs.statSync(p).size;
  }
  return s;
}

console.log(`[strip-mxcad-assets] 删除 ${files} 个 .gz、${dirs} 个 wasm 变体目录，共 ${(bytes / 1048576).toFixed(1)} MB`);
