function MxINI() {
    this.uploadPath = "./public/file/";
    this.mxbinPath = "../../Release/";
    this.linux = false;
    this.serverPort = 1337;
	this.accessControlAllowOrigin = "*";
	this.mxcad={
        uploadPath: "./public/mxcad/file/",
        mxbinPath:"../../MxCAD/Release/"
	};
	this.enable_gis_map_download = true;
	this.useTzPlugin = false;
	this.tz_plugin_service = "http://localhost:5101";
	this.file_ext_name = "mxweb";
	this.wmf_to_png_cmd = '"magick.exe" "${inFile}" "${outFile}"';
};
var mxIni = new MxINI();
// [MX-PATCH 桌面壳配套补丁] 桌面端由 electron/services/cadServer.ts 通过环境变量注入：
//   MX_SERVER_PORT   服务实际监听端口（1337 被占时壳层自动换端口）
//   MX_MXBIN_PATH    转换引擎目录（绝对路径，须带结尾斜杠，指向 tools/mxcad）
//   MX_UPLOAD_ROOT   上传/产物根目录（绝对路径；安装目录可能只读，必须重定向到用户数据区）
//                    约定 <root>/mxcad/file/ 作为上传与转换产物目录，root 同时进静态目录表，
//                    使前端仍可用 <base>/mxcad/file/<name> 取回产物（与官方 web 形态 URL 一致）
if (process.env.MX_SERVER_PORT) mxIni.serverPort = parseInt(process.env.MX_SERVER_PORT, 10);
if (process.env.MX_MXBIN_PATH) mxIni.mxcad.mxbinPath = process.env.MX_MXBIN_PATH;
if (process.env.MX_UPLOAD_ROOT) {
    var root = process.env.MX_UPLOAD_ROOT.replace(/\\/g, "/");
    if (root.charAt(root.length - 1) === "/") root = root.slice(0, -1);
    mxIni.uploadPath = root + "/file/";
    mxIni.mxcad.uploadPath = root + "/mxcad/file/";
    mxIni.static_res_dirs = [root + "/"];
}
module.exports = mxIni;