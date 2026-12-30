// 预写 mxcad-app 的 UI 配置（键与其 AppConfig 相同），必须在 import "mxcad-app" 之前求值：
// 包内配置装载器在模块求值期只读一次 window.__MX_CAD_APP_CONFIG__，预写后自定义文件首装载即命中，
// 替换包内置默认的 mxUiConfig.json / mxSketchesAndNotesUiConfig.json。
export {}; // 使本文件成为模块，declare global 合法

declare global {
  interface Window {
    __MX_CAD_APP_CONFIG__?: {
      uiConfig?: string;
      serverConfig?: string;
      sketchesUiConfig?: string;
      quickCommandConfig?: string;
      themeConfig?: string;
    };
  }
}

window.__MX_CAD_APP_CONFIG__ = {
  // public/ 随构建整体拷入 dist 根，dev 根路径与打包后 app:// 协议同样服务到
  uiConfig: "ini/mxcadUiConfig.json",
  sketchesUiConfig: "ini/mxcadSketchesAndNotesUiConfig.json",
};
