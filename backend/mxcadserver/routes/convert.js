'use strict';
Object.defineProperty(exports, "__esModule", { value: true });
exports.callMxNodeJS_MxServiceCode = exports.callMxNodeJS = exports.callCADTools = exports.callMxGisTools = exports.MxPost = exports.getFileExtName = exports.createUuid = void 0;
var express = require('express');
var multer = require('multer');
var fs = require('fs');
var path = require('path');
var router = express.Router();
var child_process = require("child_process");
var request = require('request');
const log_1 = require("../logs/log");
const uuid = require("node-uuid");
const mxconfig_1 = require("../mxconfig");
// 创建guid字符串
function createUuid() {
    return uuid.v4().replace(/-/g, '');
}
exports.createUuid = createUuid;
// 得到文件扩展名
function getFileExtName(name) {
    let index = name.lastIndexOf(".");
    if (index == -1)
        return "";
    return name.substr(index + 1);
}
exports.getFileExtName = getFileExtName;
function MxPost(url, requestData, call) {
    request({
        url: url,
        method: "POST",
        json: true,
        headers: {
            "content-type": "application/json",
        },
        body: requestData
    }, function (error, response, body) {
        call(error, response, body);
    });
}
exports.MxPost = MxPost;
// 使用硬盘存储模式设置存放接收到的文件的路径以及文件名
var storage = multer.diskStorage({
    destination: function (req, file, cb) {
        // 接收存放位置
        //cb(null, './file');
        cb(null, mxconfig_1.default.getUploadPath());
    },
    filename: function (req, file, cb) {
        // 上传的文件名自动生成一个guid.
        let sFileName;
        let sExName = getFileExtName(file.originalname);
        if (sExName.length == 0) {
            sFileName = createUuid();
        }
        else {
            sFileName = createUuid() + "." + sExName;
        }
        cb(null, sFileName);
    }
});
function callMxGisTools(param, retcall) {
    if (!mxconfig_1.default.isEnableGisMapDownload()) {
        retcall({ code: -3, message: "gis map download function forbidden" });
        return;
    }
    const exec = child_process.exec;
    var pathConvertExt = '"' + mxconfig_1.default.getMxBinPath() + '/MxGis/MxGis.exe"';
    var cmd = "";
    var curDirBak = process.cwd();
    if (mxconfig_1.default.isLinux()) {
        process.chdir(mxconfig_1.default.getMxCADBinPath());
    }
    var paramstr = JSON.stringify(param);
    paramstr = paramstr.replace(/"/g, "'");
    cmd = pathConvertExt + ' "' + paramstr + '"';
    exec(cmd, (err, stdout, stderr) => {
        if (mxconfig_1.default.isLinux()) {
            process.chdir(curDirBak);
        }
        try {
            let ret = JSON.parse(stdout);
            if (ret.code == 0)
                retcall(ret);
            else {
                retcall(ret);
            }
        }
        catch (e) {
            retcall({ code: -1, message: "catch error" });
        }
    });
}
exports.callMxGisTools = callMxGisTools;
function callCADTools(param, retcall) {
    if (!param["cmd"]) {
        log_1.default.error("param.cmd empty:" + param);
        retcall({ code: 6, message: "param.cmd empty" });
        return;
    }
    if (!param["param"]) {
        log_1.default.error("param.param empty:" + param);
        retcall({ code: 7, message: "param.param empty" });
        return;
    }
    let converparamFile = mxconfig_1.default.getUploadPath() + createUuid() + "_param.json";
    log_1.default.info(converparamFile);
    fs.writeFile(converparamFile, param["param"], function (error) {
        if (error) {
            log_1.default.error("write param file error");
            retcall({ code: 10, message: "write param file error" });
            return;
        }
        var paramFile = "fileparam=" + converparamFile;
        var sResultFile = converparamFile + ".result.json";
        var paramResultFile = "result=" + sResultFile;
        var cmdparam = param["cmd"] + ' "' + paramFile + '"' + ' "' + paramResultFile + '"';
        var pathConvertExt = '"' + mxconfig_1.default.getMxBinPath() + '/tool/MxWebDwg2Jpg.exe"';
        var cmd = pathConvertExt + " " + cmdparam;
        const exec = child_process.exec;
        log_1.default.info(cmd);
        exec(cmd, (err, stdout, stderr) => {
            let retObject;
            try {
                retObject = fs.readFileSync(sResultFile);
                retObject = JSON.parse(retObject);
                log_1.default.info(retObject);
            }
            catch (err) {
                log_1.default.error("sResultFile file error:" + sResultFile);
                retcall({ code: 11, message: "read result file error" });
                return;
            }
            if (!retObject) {
                log_1.default.error("retObject error:" + sResultFile);
                retcall({ code: 12, message: "stdout error" });
                return;
            }
            if (err) {
                /*
                try {
                    fs.unlink(converparamFile);
                }
                catch (err) {
                    console.log("fs.unlink error")
                }
                */
                try {
                    let retCmd = retObject;
                    if (!retCmd.code)
                        retCmd["code"] = 10;
                    console.log("exec cmd failed 1");
                    console.log(err);
                    retcall(retCmd);
                }
                catch (err) {
                    console.log("exec cmd failed,return error");
                    console.log(err);
                    retcall({ code: 9, message: "exec cmd failed,return error" });
                }
            }
            else {
                try {
                    let retCmd = retObject;
                    retCmd.code = 0;
                    if (retCmd["resultfile"]) {
                        let strparam = fs.readFileSync(retCmd["resultfile"]);
                        if (strparam) {
                            let paramobj = JSON.parse(strparam);
                            retCmd.resultfile = paramobj;
                        }
                    }
                    retcall(retCmd);
                }
                catch (err) {
                    console.log(err);
                    retcall({ code: 5, message: "exec cmd return error" });
                }
            }
        });
    });
}
exports.callCADTools = callCADTools;
function callMxNodeJS(param, retcall) {
    if (!param["cmd"]) {
        retcall({ code: 6, message: "param.cmd empty" });
        return;
    }
    let converparamFile;
    if (param["file"]) {
        if (mxconfig_1.default.isAbsolutePath(param.file)) {
            converparamFile = param.file + "_param.json";
        }
        else {
            converparamFile = mxconfig_1.default.getUploadPath() + param.file + "_param.json";
        }
    }
    else {
        converparamFile = mxconfig_1.default.getUploadPath() + createUuid() + "_param.json";
    }
    converparamFile = converparamFile.replace(/\\/g, '/');
    param = JSON.stringify(param);
    fs.writeFile(converparamFile, param, function (error) {
        if (error) {
            retcall({ code: 2, message: "write param file error" });
            //fs.unlink(converparamFile);
            return;
        }
        var pathConvertExt = '"' + mxconfig_1.default.getMxNodeAppPath() + '"';
        var pathMxconvertJs = mxconfig_1.default.getMxBinPath() + "mxconvert.js";
        //var cmdparam = '"' + pathMxconvertJs + '"' + ' "{\\"paramfile\\":\\"' + converparamFile + '\\"}"';
        var cmdparam = '"' + pathMxconvertJs + '"' + ' fileparam filepath="' + converparamFile + '"';
        var cmd = pathConvertExt + " " + cmdparam;
        const exec = child_process.exec;
        exec(cmd, (err, stdout, stderr) => {
            if (err) {
                retcall({ code: 3, message: "exec cmd failed" });
            }
            else {
                try {
                    let index = stdout.lastIndexOf("{");
                    if (index != -1) {
                        stdout = stdout.substr(index);
                    }
                    let retCmd = JSON.parse(stdout);
                    retCmd.code = 0;
                    if (retCmd["resultfile"]) {
                        let strparam = fs.readFileSync(retCmd["resultfile"]);
                        if (strparam) {
                            let paramobj = JSON.parse(strparam);
                            retCmd.resultfile = paramobj;
                        }
                    }
                    if (retCmd["ret"] && retCmd["ret"] != 0)
                        retCmd.code = 7;
                    retcall(retCmd);
                }
                catch (err) {
                    console.log(err);
                    retcall({ code: 5, message: "exec cmd return error" });
                }
            }
        });
    });
}
exports.callMxNodeJS = callMxNodeJS;
function callMxNodeJS_MxServiceCode(param, retcall) {
    if (!param["cmd"]) {
        log_1.default.error("param.cmd empty:" + param);
        retcall({ code: 6, message: "param.cmd empty" });
        return;
    }
    let converparamFile;
    if (param["file"]) {
        if (mxconfig_1.default.isAbsolutePath(param.file)) {
            converparamFile = param.file + "_param.json";
        }
        else {
            converparamFile = mxconfig_1.default.getUploadPath() + param.file + "_param.json";
        }
    }
    else {
        converparamFile = mxconfig_1.default.getUploadPath() + createUuid() + "_param.json";
    }
    converparamFile = converparamFile.replace(/\\/g, '/');
    param = JSON.stringify(param);
    fs.writeFile(converparamFile, param, function (error) {
        if (error) {
            log_1.default.error("writeFile param error:" + error);
            log_1.default.error(converparamFile);
            retcall({ code: 2, message: "write param file error" });
            //fs.unlink(converparamFile);
            return;
        }
        var pathConvertExt = '"' + mxconfig_1.default.getMxNodeAppPath() + '"';
        var pathMxconvertJs = mxconfig_1.default.getMxServiceCodePath() + "mxapp.js";
        var cmdparam = '"' + pathMxconvertJs + '"' + ' fileparam filepath="' + converparamFile + '"';
        var cmd = pathConvertExt + " " + cmdparam;
        if (mxconfig_1.default.isLinux()) {
            process.chdir(mxconfig_1.default.getMxNodeBinDir());
        }
        const exec = child_process.exec;
        log_1.default.info(cmd);
        exec(cmd, (err, stdout, stderr) => {
            if (err) {
                console.log(err);
                log_1.default.error("exec cmd failed:" + JSON.stringify(err));
                log_1.default.error(cmd);
                retcall({ code: 3, message: "exec cmd failed" });
            }
            else {
                const stdout_bak = stdout;
                try {
                    const marker = '{"code"';
                    const index_code = stdout.indexOf(marker);
                    if (index_code !== -1) {
                        stdout = stdout.substr(index_code);
                    }
                    else {
                        let index = stdout.lastIndexOf("{");
                        if (index != -1) {
                            stdout = stdout.substr(index);
                        }
                    }
                    let retCmd = JSON.parse(stdout);
                    if (retCmd["code"] === undefined) {
                        retCmd.code = 0;
                    }
                    if (retCmd["resultfile"]) {
                        let strparam = fs.readFileSync(retCmd["resultfile"]);
                        if (strparam) {
                            let paramobj = JSON.parse(strparam);
                            retCmd.resultfile = paramobj;
                        }
                    }
                    retcall(retCmd);
                }
                catch (err) {
                    console.log(err);
                    console.log(stdout);
                    console.log(stdout_bak);
                    log_1.default.error("exec cmd return error:" + JSON.stringify(err));
                    retcall({ code: 5, message: "exec cmd return error" });
                }
            }
        });
    });
}
exports.callMxNodeJS_MxServiceCode = callMxNodeJS_MxServiceCode;
// 创建 multer 对象
var upload = multer({ storage: storage });
/* POST convert listing. */
// 前台调用方式.
/*
var fileName = this.files[0].name;
var fileName = encodeURIComponent(fileName);
var fd = new FormData();
fd.append('file', files[0]);
let param = { fileName: fileName };
fd.append('param', JSON.stringify(param));
$.ajax({
    url: 'http://localhost:1337/convert',
    data: fd,
    method: 'post',
    contentType: false,
    processData: false
})
*/
router.post('/', upload.single('file'), function (req, res, next) {
    var file = req.file.path;
    file = file.replace(/\\/g, '/');
    let param = req.body["param"];
    try {
        param = JSON.parse(param);
    }
    catch (err) {
        res.json('{"code": 1, "message": "param error"}');
        return;
    }
    // 上传到后台的文件路径.
    param.file = mxconfig_1.default.getUploadFileFullPath(file);
    // 命令为convert，表示执行文件转换功能。
    param.cmd = "convert";
    // 调用Mx程序，转换文件格式。
    callMxNodeJS(param, (ret) => {
        if (ret.code == 0 && ret.ret == 0) {
            ret.resultFile = path.basename(file);
        }
        res.json(ret);
    });
});
router.post('/cad2pdf', upload.single('file'), function (req, res, next) {
    var file = req.file.path;
    file = file.replace(/\\/g, '/');
    let param = req.body["param"];
    try {
        param = JSON.parse(param);
    }
    catch (err) {
        res.json('{"code": 1, "message": "param error"}');
        return;
    }
    // 上传到后台的文件路径.
    let filePath = mxconfig_1.default.getUploadFileFullPath(file);
    if (param.param && (typeof param == "string")) {
        param["param"] += " file=" + filePath;
    }
    else {
        param["param"] = "file=" + filePath;
    }
    param.cmd = "cadtopdf";
    // 调用Mx程序，转换文件格式。
    callCADTools(param, (ret) => {
        if (ret.code == 0 && ret.ret == 0) {
            ret.resultFile = path.basename(file);
        }
        res.json(ret);
    });
});
router.post('/cad2jpg', upload.single('file'), function (req, res, next) {
    var file = req.file.path;
    file = file.replace(/\\/g, '/');
    let param = req.body["param"];
    try {
        param = JSON.parse(param);
    }
    catch (err) {
        res.json('{"code": 1, "message": "param error"}');
        return;
    }
    // 上传到后台的文件路径.
    let filePath = mxconfig_1.default.getUploadFileFullPath(file);
    if (param.param && (typeof param == "string")) {
        param["param"] += " file=" + filePath;
    }
    else {
        param["param"] = "file=" + filePath;
    }
    param.cmd = "cadtojpg";
    // 调用Mx程序，转换文件格式。
    callCADTools(param, (ret) => {
        if (ret.code == 0 && ret.ret == 0) {
            ret.resultFile = path.basename(file);
        }
        res.json(ret);
    });
});
exports.default = router;
//# sourceMappingURL=convert.js.map