import { spawn } from "node:child_process";
import path from "node:path";
import fs from "node:fs";
import { paths } from "./storage";

export function ensureDir(p: string): string {
  fs.mkdirSync(p, { recursive: true });
  return p;
}

export function converterExe(): string {
  return path.join(paths.converterDir, "mxcadassembly.exe");
}

// 本地直调转换引擎（增强链/冒烟用；常规功能链走内置服务）。
// 已验证调用形态：单参数 = "[" + encodeURIComponent(JSON) + "]"，cwd=exe 目录，
// outpath 必须预先存在，stdout 取最后一段 {"code"...} JSON。
export function runConvert(
  srcpath: string,
  outname: string,
  outpath: string,
  extra?: Record<string, unknown>
): Promise<{ file: string } | { error: string }> {
  return new Promise((resolve) => {
    const payload = "[" + encodeURIComponent(JSON.stringify({ srcpath, outname, outpath, ...extra })) + "]";
    const child = spawn(converterExe(), [payload], { cwd: paths.converterDir, windowsHide: true });
    let stdout = "";
    let stderr = "";
    const timer = setTimeout(() => {
      try {
        child.kill("SIGKILL");
      } catch {
        /* ignore */
      }
      resolve({ error: "转换超时(120s)" });
    }, 120000);
    child.stdout.on("data", (d) => (stdout += d));
    child.stderr.on("data", (d) => (stderr += d));
    child.on("error", (e) => {
      clearTimeout(timer);
      resolve({ error: "启动转换引擎失败: " + e.message });
    });
    child.on("close", () => {
      clearTimeout(timer);
      let parsed: any = null;
      try {
        const i = stdout.lastIndexOf('{"code"');
        parsed = JSON.parse(i >= 0 ? stdout.slice(i) : stdout.trim());
      } catch {
        /* fallthrough */
      }
      if (!parsed || parsed.code !== 0) {
        return resolve({ error: (stdout + stderr).trim() || `转换引擎退出码 ${child.exitCode}` });
      }
      const file = path.join(outpath, outname);
      if (!fs.existsSync(file)) return resolve({ error: "转换成功但产物不存在" });
      resolve({ file });
    });
  });
}
