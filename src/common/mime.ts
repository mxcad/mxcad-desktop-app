// app:// 协议与 dev 中间件共用的 MIME 表（wasm 必须 application/wasm）
export function mimeOf(file: string): string {
  const ext = file.slice(file.lastIndexOf(".")).toLowerCase();
  return (
    {
      ".wasm": "application/wasm",
      ".js": "text/javascript",
      ".mjs": "text/javascript",
      ".css": "text/css",
      ".json": "application/json",
      ".html": "text/html",
      ".mxweb": "application/octet-stream",
      ".dwg": "application/octet-stream",
      ".dxf": "application/octet-stream",
      ".shx": "application/octet-stream",
      ".ttf": "font/ttf",
      ".otf": "font/otf",
      ".woff": "font/woff",
      ".woff2": "font/woff2",
      ".png": "image/png",
      ".jpg": "image/jpeg",
      ".svg": "image/svg+xml",
      ".ico": "image/x-icon",
    }[ext] || "application/octet-stream"
  );
}
