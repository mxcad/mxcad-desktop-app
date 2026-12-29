// mxServerConfig.json 运行时改写：把 1337 系服务地址指向内置服务的实际端口，
// 并禁用本机没有的服务（协同 3091 / AI 7900 / 移动端跳转）。
// dev 由 vite 中间件调用；打包由 app:// 协议调用 —— 前端永远不用改构建产物。
export function rewriteMxServerConfig(cfg: any, port: number): any {
  const c = JSON.parse(JSON.stringify(cfg));
  const base = `http://127.0.0.1:${port}`;
  const uc = c.uploadFileConfig ?? {};
  uc.baseUrl = base;
  uc.saveUrl = base + "/mxcad/savemxweb";
  uc.saveDwgUrl = base + "/mxcad/savedwg";
  uc.printPdfUrl = base + "/mxcad/print_to_pdf";
  uc.cutDwgUrl = base + "/mxcad/cut_dwg";
  c.uploadFileConfig = uc;
  delete c.cooperateConfig;
  delete c.aiConfig;
  c.isAutomaticJumpToMobilePage = false;
  c.wasmConfig = c.wasmConfig ?? { url: "", type: "2d", wasm64: "false" };
  return c;
}
