"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.MxConfig = void 0;
var config = require('./ini.js');
var fs = require('fs');
;
class MxConfig {
    isAbsolutePath(path) {
        if (path[1] == ":" || path[0] == "/")
            return true;
        return false;
    }
    getStaticResDirs() {
        if (config["static_res_dirs"]) {
            return config["static_res_dirs"];
        }
        else {
            return [];
        }
    }
    isCppMergeFile() {
        if (config["cpp_merge_file"]) {
            return config["cpp_merge_file"];
        }
        else {
            return true;
        }
    }
    getStaticMxCADResDir() {
        if (config["static_res_mxad_dirs"]) {
            return config["static_res_mxad_dirs"];
        }
        else {
            return "mxcad/file/";
        }
    }
    getWmfToPngCmd() {
        if (config["wmf_to_png_cmd"]) {
            return config["wmf_to_png_cmd"];
        }
        else {
            if (this.isLinux()) {
                return 'inkscape "${inFile}" --export-png="${outFile}" --export-width=600';
            }
            else {
                return '"magick.exe" "${inFile}" "${outFile}"';
            }
        }
    }
    getUploadPath() {
        if (this.isAbsolutePath(config.uploadPath)) {
            return config.uploadPath;
        }
        else {
            return __dirname + "/" + config.uploadPath;
        }
    }
    getMxBinPath() {
        if (this.isAbsolutePath(config.mxbinPath)) {
            return config.mxbinPath;
        }
        else {
            return __dirname + "/" + config.mxbinPath;
        }
    }
    getMxServiceCodePath() {
        return __dirname + "/../../MxServiceCode/MxServiceCode/";
    }
    getMxNodeAppPath() {
        if (config.linux) {
            if (config.system_lib) {
                return __dirname + "/../../MxServiceCode/MxServiceCode/systemLib/node";
            }
            else {
                return __dirname + "/../../MxServiceCode/MxServiceCode/node";
            }
        }
        else {
            return __dirname + "/../../MxServiceCode/MxServiceCode/bin/node.exe";
        }
    }
    getMxNodeBinDir() {
        if (config.linux) {
            if (config.system_lib) {
                return __dirname + "/../../MxServiceCode/MxServiceCode/systemLib";
            }
            else {
                return __dirname + "/../../MxServiceCode/MxServiceCode";
            }
        }
        else {
            return __dirname + "/../../MxServiceCode/MxServiceCode/bin";
        }
    }
    getUploadFileFullPath(file) {
        if (this.isAbsolutePath(file)) {
            return file;
        }
        else {
            return __dirname + "/" + file;
        }
    }
    getMxCADUpLoadPath() {
        if (this.isAbsolutePath(config.mxcad.uploadPath)) {
            return config.mxcad.uploadPath;
        }
        else {
            return __dirname + "/" + config.mxcad.uploadPath;
        }
    }
    getMxCADBinPath() {
        if (this.isAbsolutePath(config.mxcad.mxbinPath)) {
            return config.mxcad.mxbinPath;
        }
        else {
            return __dirname + "/" + config.mxcad.mxbinPath;
        }
    }
    getMxCADAppPath() {
        if (config.linux) {
            return this.getMxCADBinPath() + "mxcadassembly";
        }
        else {
            if (config.debug)
                return this.getMxCADBinPath() + "mxcadassemblydll.exe";
            else
                return this.getMxCADBinPath() + "mxcadassembly.exe";
        }
    }
    isLinux() {
        return config.linux;
    }
    isEnableGisMapDownload() {
        return config.enable_gis_map_download;
    }
    getCurrentDir() {
        return __dirname;
    }
    isSupportTz() {
        return config.support_tz ? true : false;
    }
    isUseTzPlugin() {
        return config.useTzPlugin ? true : false;
    }
    getMxTzPluginService() {
        return config.tz_plugin_service ? config.tz_plugin_service : "http://localhost:5101";
    }
    isDebug() {
        return config.debug ? true : false;
    }
    getMxTzService() {
        try {
            var mxtzPath = __dirname + "/mxtz.ini";
            if (fs.existsSync(mxtzPath)) {
                var content = fs.readFileSync(mxtzPath, "utf-8").replace(/^\uFEFF/, "");
                var obj = JSON.parse(content);
                if (obj && obj.tz_service) {
                    return obj.tz_service;
                }
            }
        }
        catch (e) {
            // fall through to config
        }
        return config.tz_service ? config.tz_service : "";
    }
    getMxTzServiceOptCode() {
        return config.tz_service_opt_code ? config.tz_service_opt_code : "";
    }
    getDatabaseConfig() {
        if (config.database) {
            return config.database;
        }
        else {
            return {
                user: "",
                password: "",
                connectionLimit: 2,
                host: "",
                port: 0,
                database: "",
                use: false,
                upload: false
            };
        }
    }
    getMxCADFileExtName(ret_dot = false) {
        if (config && config["file_ext_name"]) {
            return ret_dot ? "." + config["file_ext_name"] : config["file_ext_name"];
        }
        else {
            return ret_dot ? ".mxweb" : "mxweb";
        }
    }
}
exports.MxConfig = MxConfig;
exports.default = new MxConfig();
//# sourceMappingURL=mxconfig.js.map