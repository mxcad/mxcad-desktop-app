#!/usr/bin/env node
// 下载并安装格式转换引擎(mxcadassembly)到 backend/mxcad/bin，与已入库的 DLL/fonts 同目录。
// zip 内容：mxcadassembly.exe + mxcad_ini.json。
// 幂等：exe 已存在则跳过；--force 或 MXCONVERTER_FORCE=1 强制重下；
// MXCONVERTER_SKIP=1 整体跳过（离线/CI）；MXCONVERTER_URL 覆盖下载地址。
import path from "node:path";
import fs from "node:fs";
import os from "node:os";
import fsp from "node:fs/promises";
import { Readable } from "node:stream";
import { pipeline } from "node:stream/promises";
import { fileURLToPath } from "node:url";
import extract from "extract-zip";

const DEFAULT_URL = "https://aicad.mxdraw3d.com/downland/mxcadassembly.zip";
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const targetDir = path.join(root, "backend", "mxcad", "bin");
const exe = path.join(targetDir, "mxcadassembly.exe");

main().catch((e) => {
  console.error("转换引擎安装失败: " + e.message);
  process.exit(1);
});

async function main() {
  if (process.env.MXCONVERTER_SKIP === "1") {
    console.log("MXCONVERTER_SKIP=1，跳过转换引擎安装");
    return;
  }
  const force = process.argv.includes("--force") || process.env.MXCONVERTER_FORCE === "1";
  if (!force && fs.existsSync(exe)) {
    console.log("转换引擎已存在，跳过（--force 强制重下）: " + exe);
    return;
  }

  const url = process.env.MXCONVERTER_URL || DEFAULT_URL;
  await fsp.mkdir(targetDir, { recursive: true });
  const tmpZip = path.join(os.tmpdir(), "mxcadassembly-" + process.pid + "-" + Date.now() + ".zip");
  try {
    console.log("下载: " + url);
    const res = await fetch(url);
    if (!res.ok || !res.body) throw new Error("下载失败 HTTP " + res.status);
    const total = Number(res.headers.get("content-length")) || 0;
    let done = 0;
    const src = Readable.fromWeb(res.body);
    src.on("data", (c) => {
      done += c.length;
      const pct = total ? " (" + ((done / total) * 100).toFixed(0) + "%)" : "";
      process.stdout.write("\r已下载 " + (done / 1048576).toFixed(1) + " MB" + pct);
    });
    await pipeline(src, fs.createWriteStream(tmpZip));
    process.stdout.write("\n");
    console.log("解压到: " + targetDir);
    await extract(tmpZip, { dir: targetDir });
  } finally {
    fs.rmSync(tmpZip, { force: true });
  }

  for (const f of ["mxcadassembly.exe", "mxcad_ini.json"]) {
    const p = path.join(targetDir, f);
    const st = fs.existsSync(p) ? fs.statSync(p) : null;
    if (!st || st.size === 0) throw new Error("解压校验失败，文件缺失或为空: " + f);
  }
  console.log("转换引擎安装完成: " + exe + " (" + (fs.statSync(exe).size / 1048576).toFixed(1) + " MB)");
}
