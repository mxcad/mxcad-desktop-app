#!/usr/bin/env node
// 试用自检：用包内 1.dwg 转 _trial.mxweb。
// code:0 => backend/mxcad 引擎可用（内置服务与它同包同批试用，一并有效）。
// 失败排查：看 %TEMP%\MxNode\mxcad_*.log 的版本串（括号内日期=试用起始日），
// 距今超 600 天 => 按教程"试用续期"整目录替换 backend/mxcad（和 backend/mxcadserver 配套）。
import { spawn } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
const dir = path.resolve(root, "backend", "mxcad", "bin");
const exe = path.join(dir, "mxcadassembly.exe");
const payload =
  "[" +
  encodeURIComponent(JSON.stringify({ srcpath: path.join(dir, "1.dwg"), outname: "_trial.mxweb", outpath: dir })) +
  "]";

const child = spawn(exe, [payload], { cwd: dir, windowsHide: true });
let stdout = "";
let stderr = "";
child.stdout.on("data", (d) => (stdout += d));
child.stderr.on("data", (d) => (stderr += d));
child.on("error", (e) => {
  console.error("启动失败: " + e.message);
  process.exit(2);
});
child.on("close", (code) => {
  let parsed = null;
  try {
    const i = stdout.lastIndexOf('{"code"');
    parsed = JSON.parse(i >= 0 ? stdout.slice(i) : stdout.trim());
  } catch {
    /* fallthrough */
  }
  if (parsed && parsed.code === 0) {
    console.log("试用自检通过：转换引擎可用 (code:0)");
    process.exit(0);
  }
  console.error("试用自检失败 exit=" + code + " stdout=" + stdout.slice(0, 400) + " stderr=" + stderr.slice(0, 200));
  console.error("排查：%TEMP%\\MxNode\\mxcad_*.log 版本串括号内日期=试用起始日；过期则整目录替换试用包");
  process.exit(1);
});
