"use strict";
var __awaiter = (this && this.__awaiter) || function (thisArg, _arguments, P, generator) {
    function adopt(value) { return value instanceof P ? value : new P(function (resolve) { resolve(value); }); }
    return new (P || (P = Promise))(function (resolve, reject) {
        function fulfilled(value) { try { step(generator.next(value)); } catch (e) { reject(e); } }
        function rejected(value) { try { step(generator["throw"](value)); } catch (e) { reject(e); } }
        function step(result) { result.done ? resolve(result.value) : adopt(result.value).then(fulfilled, rejected); }
        step((generator = generator.apply(thisArg, _arguments || [])).next());
    });
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.MxUpload = exports.callMxCadAssembly_ConvertFile = exports.callImageMagick = exports.GetRandomNum = exports.callMxCadAssembly = exports.fileisExist = void 0;
const express_1 = require("express");
const fs = require("fs");
const { createReadStream, readdirSync, createWriteStream } = require('fs');
const request = require('request');
const multer = require("multer");
const path = require("path");
const routers = (0, express_1.Router)();
const mxconfig_1 = require("../../mxconfig");
const child_process = require("child_process");
const { promisify } = require('util');
const execAsync = promisify(child_process.exec);
const convert_1 = require("../convert");
const proctz_empyt_1 = require("./proctz_empyt");
const log_1 = require("../../logs/log");
// 动态加载 proctz 模块：
// 若存在 proctz.js（编译产物）或 proctz.ts（源码），则加载真实实现；
// 否则使用 proctz_empyt 中的占位函数。
function loadProctzModule() {
    const candidates = [
        path.join(__dirname, 'proctz.js'),
        path.join(__dirname, 'proctz.ts'),
    ];
    for (const file of candidates) {
        if (fs.existsSync(file)) {
            try {
                const mod = require(file);
                console.log('mx: load proctz ok:', file);
                return mod;
            }
            catch (e) {
                console.log('mx: load proctz failed, use empty placeholder', (e && (e.stack || e.message)) || e);
            }
        }
    }
    return { proctz: proctz_empyt_1.proctz, status_tz: proctz_empyt_1.status_tz };
}
const proctzModule = loadProctzModule();
const proctz = proctzModule.proctz;
const status_tz = proctzModule.status_tz;
var MxUploadReturn;
(function (MxUploadReturn) {
    MxUploadReturn["kOk"] = "ok";
    MxUploadReturn["kErrorParam"] = "errorparam";
    MxUploadReturn["kChunkAlreadyExist"] = "chunkAlreadyExist";
    MxUploadReturn["kChunkNoExist"] = "chunkNoExist";
    MxUploadReturn["kFileAlreadyExist"] = "fileAlreadyExist";
    MxUploadReturn["kFileNoExist"] = "fileNoExist";
    MxUploadReturn["kConvertFileError"] = "convertFileError";
})(MxUploadReturn || (MxUploadReturn = {}));
;
function fileisExist(filepath, call) {
    fs.access(filepath, fs.constants.F_OK, (err) => {
        call(!err);
    });
}
exports.fileisExist = fileisExist;
function callMxCadAssembly(param, retcall) {
    const exec = child_process.exec;
    var pathConvertExt = '"' + mxconfig_1.default.getMxCADAppPath() + '"';
    var cmd = "";
    var curDirBak = process.cwd();
    if (mxconfig_1.default.isLinux()) {
        process.chdir(mxconfig_1.default.getMxCADBinPath());
        var paramstr = JSON.stringify(param);
        paramstr = paramstr.replace(/"/g, "'");
        cmd = pathConvertExt + ' "' + paramstr + '"';
    }
    else {
        cmd = pathConvertExt + ' "' + JSON.stringify(param) + '"';
    }
    log_1.default.info(cmd);
    exec(cmd, (err, stdout, stderr) => {
        if (mxconfig_1.default.isLinux()) {
            process.chdir(curDirBak);
        }
        let strStdout = stdout;
        try {
            let iPos = strStdout.lastIndexOf('{"code"');
            const iPosEnd = strStdout.lastIndexOf('}') + 1;
            if (iPos != -1 && iPosEnd != -1) {
                strStdout = strStdout.substring(iPos, iPosEnd);
                ;
            }
            let ret = JSON.parse(strStdout);
            if (ret.code == 0)
                retcall(ret);
            else {
                retcall(ret);
            }
        }
        catch (e) {
            console.log(e);
            log_1.default.info(JSON.stringify(e));
            log_1.default.info(strStdout);
            log_1.default.info(err);
            log_1.default.info(stdout);
            log_1.default.info(stderr);
            retcall({ code: -1, message: "cmd catch error" });
        }
    });
}
exports.callMxCadAssembly = callMxCadAssembly;
function GetRandomNum(Min, Max) {
    var Range = Max - Min;
    var Rand = Math.random();
    return (Min + Math.round(Rand * Range));
}
exports.GetRandomNum = GetRandomNum;
function callImageMagick(inFile, outFile) {
    return __awaiter(this, void 0, void 0, function* () {
        let wmf_to_png_cmd = mxconfig_1.default.getWmfToPngCmd();
        wmf_to_png_cmd = wmf_to_png_cmd.replace("${inFile}", inFile);
        wmf_to_png_cmd = wmf_to_png_cmd.replace("${outFile}", outFile);
        const exec = child_process.exec;
        try {
            const { stdout, stderr } = yield execAsync(wmf_to_png_cmd);
        }
        catch (error) {
            console.log(JSON.stringify(error));
            console.log(wmf_to_png_cmd);
            return false;
        }
        return true;
    });
}
exports.callImageMagick = callImageMagick;
function callMxCadAssembly_ConvertFile(path, sFileMd5, fun, create_preloading_data = false, src_merge_path = "") {
    console.log("mx:convert file: " + path);
    const exec = child_process.exec;
    var pathConvertExt = '"' + mxconfig_1.default.getMxCADAppPath() + '"';
    var param = {};
    param.srcpath = path;
    param.src_file_md5 = sFileMd5;
    param.src_merge_path = src_merge_path;
    param.create_preloading_data = create_preloading_data;
    if (mxconfig_1.default.isDebug) {
        param.debug = mxconfig_1.default.isDebug();
    }
    var cmd = "";
    var curDirBak = process.cwd();
    if (mxconfig_1.default.isLinux()) {
        process.chdir(mxconfig_1.default.getMxCADBinPath());
        var paramstr = JSON.stringify(param);
        paramstr = paramstr.replace(/"/g, "'");
        cmd = pathConvertExt + ' "' + paramstr + '"';
    }
    else {
        cmd = pathConvertExt + ' "' + JSON.stringify(param) + '"';
    }
    log_1.default.info(cmd);
    exec(cmd, (err, stdout, stderr) => {
        if (mxconfig_1.default.isLinux()) {
            process.chdir(curDirBak);
        }
        let newpath = path + "_" + GetRandomNum(11291, 94552) + ".dwg";
        fs.rename(path, newpath, function (err) {
            try {
                if (err) {
                    throw err;
                }
                else {
                    console.log("Successfully renamed the file!");
                }
                if (stdout) {
                    let strStdout = stdout;
                    let iPos = strStdout.lastIndexOf('{"code"');
                    if (iPos != -1) {
                        strStdout = strStdout.substring(iPos);
                    }
                    let ret = JSON.parse(strStdout);
                    ret.newpath = newpath;
                    if (ret.code == 0) {
                        console.log("mx:convert file ok");
                        fun(true, ret);
                    }
                    else {
                        console.log("mx:convert file failed");
                        log_1.default.info(stdout);
                        fun(false, ret);
                    }
                }
                else {
                    console.log("mx:convert file failed,stdout undefined");
                    fun(false, {});
                }
            }
            catch (e) {
                log_1.default.info(stdout);
                log_1.default.info(e);
                console.log("mx:convert file catch failed");
                fun(false, {});
            }
        });
    });
}
exports.callMxCadAssembly_ConvertFile = callMxCadAssembly_ConvertFile;
class MxUpload {
    constructor() {
        // 上传文件存放位置。
        this.uploadPath = mxconfig_1.default.getMxCADUpLoadPath();
        this.resFilePath = [];
        // 当前正在合并转换的文件，因为是异步的，它用防止同一个文件，同时多次进行转换合并调用
        this.mapCurrentFilesBeingMerged = {};
        this.resFilePath.push(this.uploadPath);
        let aryStaticResDir = mxconfig_1.default.getStaticResDirs();
        aryStaticResDir.forEach(val => {
            this.resFilePath.push(val + mxconfig_1.default.getStaticMxCADResDir());
        });
    }
    // 保存上传状态文件.
    writeStatusFile(name, size, hash) {
        let student = {
            name: name,
            size: size,
            hash: hash
        };
        let jsonPath = this.uploadPath + hash + '.json';
        fs.writeFileSync(jsonPath, JSON.stringify(student));
    }
    //递归删除临时文件夹以及文件夹内文件分片
    delFileDir(path) {
        let myThis = this;
        if (fs.existsSync(path)) {
            fs.readdirSync(path).forEach(function (file) {
                var curPath = path + "/" + file;
                if (fs.statSync(curPath).isDirectory()) { // recurse
                    myThis.delFileDir(curPath);
                }
                else { // delete file
                    fs.unlinkSync(curPath);
                }
            });
            fs.rmdirSync(path);
        }
    }
    findWamFiles(dir) {
        try {
            const files = fs.readdirSync(dir);
            const wmfFiles = files.filter(file => {
                return path.extname(file).toLowerCase() === '.wmf';
            });
            return wmfFiles;
        }
        catch (error) {
            console.error('读取目录时出错:', error);
            return [];
        }
    }
    converWmfs2Png(isOk, ret, fileMd5) {
        return __awaiter(this, void 0, void 0, function* () {
            if (isOk) {
                if (ret.extract_ole !== undefined && ret.extract_ole > 0) {
                    let dir = this.uploadPath + fileMd5;
                    let aryWmf = this.findWamFiles(dir);
                    for (const file of aryWmf) {
                        const inputPath = path.join(dir, file);
                        const outputPath = path.join(dir, `${file}.png`);
                        try {
                            yield callImageMagick(inputPath, outputPath);
                        }
                        catch (error) {
                        }
                    }
                }
            }
            return true;
        });
    }
    // 把dwg转成mxweb
    convertFile(path, fileMd5, fun, src_merge_path = "") {
        // 开启天正插件时，全程走天正转换服务（同步完成天正处理），保持前端契约一致。
        if (mxconfig_1.default.isUseTzPlugin()) {
            this.convertFileUseTzPlugin(path, fileMd5, fun, src_merge_path);
            return;
        }
        this.convertFileLegacy(path, fileMd5, fun, src_merge_path);
    }
    // 原有转换逻辑：mxcadassembly 转 mxweb + wmf->png + 天正异步 proctz。
    convertFileLegacy(path, fileMd5, fun, src_merge_path = "") {
        callMxCadAssembly_ConvertFile(path, fileMd5, (isOk, ret) => {
            this.converWmfs2Png(isOk, ret, fileMd5).then(() => {
                fun(isOk, ret);
                if (isOk && mxconfig_1.default.isSupportTz() && ret.tz) {
                    proctz(ret.newpath, fileMd5, (isOk) => {
                        if (!isOk) {
                            console.log("proc tz file error:" + path);
                        }
                    });
                }
            });
        }, true, src_merge_path);
    }
    // 使用天正转换服务把（含天正内容的）dwg 同步转成 mxweb，产物位置与 convertFile 一致。
    convertFileUseTzPlugin(path, fileMd5, fun, src_merge_path = "") {
        // 非 dwg：回退到原转换链（含 proctz 异步天正处理），语义与历史完全一致。
        if (path.toLowerCase().lastIndexOf('.dwg') !== path.length - 4) {
            this.convertFileLegacy(path, fileMd5, fun, src_merge_path);
            return;
        }
        const convert = () => this.callTzPluginConvert(path, fileMd5, fun);
        // 天正服务只接受已合并的完整 dwg；需要时先在 Node 侧合并分片（忽略 cpp 合并开关）。
        if (src_merge_path && fs.existsSync(src_merge_path)) {
            this.nodeMergeChunks(src_merge_path, path, undefined, (mret) => {
                if (mret != 0) {
                    console.log("convertFileUseTzPlugin merge failed for " + path);
                    fun(false, {});
                    return;
                }
                convert();
            });
        }
        else {
            convert();
        }
    }
    callTzPluginConvert(path, fileMd5, fun) {
        let base = mxconfig_1.default.getMxTzPluginService() || "";
        while (base.length && base[base.length - 1] === '/') {
            base = base.substring(0, base.length - 1);
        }
        let url = base + '/mxtz_convert';
        let body = { src_file: path };
        log_1.default.info("mxtz_convert request: " + url + " " + JSON.stringify(body));
        request({ url: url, method: "POST", json: true, timeout: 200000, body: body }, (error, response, ret) => {
            if (error || !response || response.statusCode != 200 || !ret || ret.code != 0) {
                log_1.default.info("mxtz_convert failed: " + JSON.stringify({
                    error: error && (error.message || error.code || error),
                    statusCode: response && response.statusCode,
                    ret: ret
                }));
                fun(false, (ret && typeof ret == 'object') ? ret : {});
                return;
            }
            // 天正服务产物落在 path 同目录、文件名为 basename(path) + '.mxweb'。
            let mainMxweb = path + mxconfig_1.default.getMxCADFileExtName(true);
            if (!fs.existsSync(mainMxweb)) {
                log_1.default.info("mxtz_convert output mxweb missing: " + mainMxweb);
                fun(false, { code: -1, message: "mxweb output missing" });
                return;
            }
            // 与 convertFile 一致：转换成功后把源 dwg 重命名为随机名并回填 newpath。
            let newpath = path + "_" + GetRandomNum(11291, 94552) + ".dwg";
            fs.rename(path, newpath, (renameErr) => {
                if (renameErr) {
                    log_1.default.info("mxtz_convert rename src failed: " + renameErr);
                    newpath = path;
                }
                let result = { code: 0, newpath: newpath };
                if (ret.tz === true) {
                    result.tz = true;
                    // 复刻 proctz 产物：复制主 mxweb 为 <md5>/___mx___tz___.dwg.mxweb，写 <md5>/tz.json={code:0}。
                    try {
                        let sMd5Path = this.getMd5Path(fileMd5);
                        if (!fs.existsSync(sMd5Path)) {
                            fs.mkdirSync(sMd5Path);
                        }
                        fs.copyFileSync(mainMxweb, sMd5Path + "/___mx___tz___.dwg.mxweb");
                        fs.writeFileSync(sMd5Path + "/tz.json", JSON.stringify({ code: 0, message: "ok" }));
                    }
                    catch (e) {
                        log_1.default.info("mxtz_convert write tz artifacts failed: " + ((e && (e.stack || e.message)) || e));
                    }
                }
                console.log("mx:convert file via tz plugin ok: " + path + " tz=" + (result.tz === true));
                fun(true, result);
            });
        });
    }
    // 切片文件存放位置。
    getChunkTempDirPath(fileMd5) {
        return this.uploadPath + `chunk_${fileMd5}`;
    }
    getMd5Path(fileMd5) {
        return this.uploadPath + `${fileMd5}`;
    }
    /**
     * @desc 将分片文件严格顺序合并到一个可写流。逐片"写完再续"，不使用 pipe，
     *       通过 write() 返回 false 时暂停读取、drain 后恢复，保证顺序与完整写入，
     *       避免丢字节/乱序。成功由可写流 'finish' 事件决定（见 streamMergeMain），
     *       这里只在出错时通过 resultCall(1) 通知失败。
     * @param {object[]} fileList 按序排列的待合并分片（含 filePath）
     * @param {WriteStream} fileWriteStream 可写流
     * @param {any} resultCall 回调：1 失败
     */
    streamMergeRecursive(fileList, fileWriteStream, resultCall) {
        let failed = false;
        let current = null;
        const fail = (err) => {
            if (failed)
                return;
            failed = true;
            console.log("streamMergeRecursive error", err);
            try {
                fileWriteStream.destroy();
            }
            catch (e) { }
            resultCall(1);
        };
        fileWriteStream.on('error', fail);
        fileWriteStream.on('drain', () => {
            if (current)
                current.resume();
        });
        const openNext = () => {
            if (failed)
                return;
            if (!fileList.length) {
                fileWriteStream.end();
                return;
            }
            const data = fileList.shift();
            current = createReadStream(data.filePath);
            current.on('error', fail);
            current.on('data', (chunk) => {
                if (failed)
                    return;
                if (!fileWriteStream.write(chunk)) {
                    current.pause();
                }
            });
            current.on('end', () => {
                current = null;
                if (!failed)
                    openNext();
            });
        };
        openNext();
    }
    /**
     * @desc 合并文件入口
     * @param {string} sourceFiles 源分片目录
     * @param {string} targetFile 目标文件
     * @param {any} resultCall 回调：0 成功，1 失败
     * @param {number} [expectedSize] 期望合并后的字节数（可选，提供则合并后校验）
     */
    streamMergeMain(sourceFiles, targetFile, resultCall, expectedSize) {
        if (mxconfig_1.default.isCppMergeFile()) {
            // 当前在转换程序里面进行合并，所以这里可以什么都不做。
            resultCall(0);
        }
        else {
            this.nodeMergeChunks(sourceFiles, targetFile, expectedSize, resultCall);
        }
    }
    /**
     * @desc 始终在 Node 侧把分片目录合并为目标文件（不依赖 cpp_merge_file 开关）。
     *       供非插件分片上传与天正插件路径（转换服务不会合并）共用。
     * @param {string} sourceDir 分片目录
     * @param {string} targetFile 目标文件
     * @param {number} expectedSize 期望字节数（可选，提供则合并后校验）
     * @param {any} resultCall 回调：0 成功，1 失败
     */
    nodeMergeChunks(sourceDir, targetFile, expectedSize, resultCall) {
        let called = false;
        const done = (ret) => {
            if (called)
                return;
            called = true;
            resultCall(ret);
        };
        try {
            // 获取源文件目录(sourceDir)下的所有分片文件
            const chunkFilesDir = sourceDir;
            const list = readdirSync(chunkFilesDir);
            const aryList = [];
            list.forEach((val) => {
                const idx = val.indexOf("_");
                if (idx <= 0)
                    return;
                const num = parseInt(val.substring(0, idx), 10);
                if (isNaN(num))
                    return;
                aryList.push({ num: num, file: val });
            });
            aryList.sort((a, b) => a.num - b.num);
            const fileList = aryList.map((val) => ({
                name: val.file,
                filePath: path.resolve(chunkFilesDir, val.file),
            }));
            // 创建一个可写流；成功与大小校验统一在 'finish' 事件处理。
            // 分片缺失由上游 chunk 数量校验拦截，截断/丢字节由 expectedSize 校验兜底。
            const fileWriteStream = createWriteStream(targetFile);
            fileWriteStream.on('finish', () => {
                if (expectedSize !== undefined && expectedSize !== null) {
                    try {
                        const stat = fs.statSync(targetFile);
                        if (stat.size !== expectedSize) {
                            console.log("nodeMergeChunks size mismatch: expected=" + expectedSize + " actual=" + stat.size);
                            done(1);
                            return;
                        }
                    }
                    catch (e) {
                        console.log("nodeMergeChunks stat merged file failed", e);
                        done(1);
                        return;
                    }
                }
                done(0);
            });
            this.streamMergeRecursive(fileList, fileWriteStream, done);
        }
        catch (e) {
            console.log("nodeMergeChunks error", e);
            done(1);
        }
    }
    mergeConvertFile(hashFile, chunks, fileName, fileSize, resultCall) {
        let fileMd5 = hashFile;
        let tmpDir = this.getChunkTempDirPath(fileMd5);
        let stack = fs.readdirSync(tmpDir);
        //判断当前上传的切片等于切片总数
        if (chunks == stack.length) {
            let fileMd5 = hashFile;
            if (this.mapCurrentFilesBeingMerged[fileMd5]) {
                // 文件已经在合并中了，就直接返回
                resultCall({ ret: MxUploadReturn.kOk });
                return;
            }
            let name = fileName;
            let fileExtName = name.substring(name.lastIndexOf(".") + 1);
            let filename = fileMd5 + "." + fileExtName;
            // 合并输出的文件。
            let filepath = this.uploadPath + filename;
            let myThis = this;
            // tmpDir需要合并的目录。
            this.mapCurrentFilesBeingMerged[fileMd5] = true;
            this.streamMergeMain(tmpDir, filepath, (ret) => {
                try {
                    myThis.writeStatusFile(fileName, fileSize, hashFile);
                    // 不要在这里面，删片文件，可能文件还没有合并完成。
                    //myThis.delFileDir(tmpDir);
                }
                catch (e) {
                    console.log("");
                }
                if (ret == 0) {
                    let src_merge_path = "";
                    if (mxconfig_1.default.isCppMergeFile()) {
                        src_merge_path = tmpDir;
                    }
                    // 对合并的文件进行格式转换。
                    myThis.convertFile(filepath, fileMd5, (isOK, ret) => {
                        this.mapCurrentFilesBeingMerged[fileMd5] = false;
                        if (isOK) {
                            myThis.delFileDir(tmpDir);
                            if (ret.tz) {
                                resultCall({ ret: MxUploadReturn.kOk, tz: true });
                            }
                            else {
                                resultCall({ ret: MxUploadReturn.kOk });
                            }
                        }
                        else {
                            resultCall({ ret: MxUploadReturn.kConvertFileError });
                        }
                    }, src_merge_path);
                }
                else {
                    // 合并操作结束
                    this.mapCurrentFilesBeingMerged[fileMd5] = false;
                    console.log("streamMergeMain error");
                    resultCall({ ret: MxUploadReturn.kConvertFileError });
                }
            }, fileSize);
        }
        else {
            resultCall({ ret: MxUploadReturn.kOk });
        }
    }
    // 处理一个切片上传
    uploadChunk(req, res) {
        this.mergeConvertFile(req.body.hash, req.body.chunks, req.body.name, req.body.size, (ret) => {
            res.json(ret);
        });
    }
    //
    filesChunkIsAlreadyExist(req, res) {
        if (req.body.chunk === undefined) {
            console.log("req.body.chunk error");
            res.json({ ret: MxUploadReturn.kErrorParam });
            return;
        }
        let myThis = this;
        let size = req.body.size;
        let fileMd5 = req.body.fileHash;
        var cbfilename = req.body.chunk + "_" + fileMd5;
        let tmpDir = this.getChunkTempDirPath(fileMd5);
        //todo 次数先验证切片是否存在指纹文件夹下，存在则再次验证切片大小是否等于当前切片大小，当切片存在并且大小相等时，则认为当前切片已经上传，反之则重新上传
        fs.access(tmpDir + `/${cbfilename}`, fs.constants.F_OK, (err) => {
            if (!err) {
                fs.stat(tmpDir + `/${cbfilename}`, function (error, stats) {
                    if (error) {
                        res.json({ ret: MxUploadReturn.kChunkNoExist });
                    }
                    else {
                        //文件大小
                        if (stats.size == size) {
                            // 如果切片已经都齐全了，也需要进行合并操作。
                            myThis.mergeConvertFile(fileMd5, req.body.chunks, req.body.fileName, req.body.size, (ret) => {
                                if (ret.ret == MxUploadReturn.kOk) {
                                    res.json({ ret: MxUploadReturn.kChunkAlreadyExist });
                                }
                                else {
                                    res.json({ ret: MxUploadReturn.kChunkNoExist });
                                }
                            });
                        }
                        else {
                            res.json({ ret: MxUploadReturn.kChunkNoExist });
                        }
                    }
                });
            }
            else {
                res.json({ ret: MxUploadReturn.kChunkNoExist });
            }
        });
    }
    req_fileisExist(req, res) {
        let suffix = req.body.filename.substring(req.body.filename.lastIndexOf(".") + 1);
        let mxwebFile = req.body.fileHash + '.' + suffix + mxconfig_1.default.getMxCADFileExtName(true);
        let i = 0;
        for (; i < this.resFilePath.length; i++) {
            if (fs.existsSync(this.resFilePath[i] + `/${mxwebFile}`)) {
                res.json({ ret: MxUploadReturn.kFileAlreadyExist });
                return;
            }
        }
        res.json({ ret: MxUploadReturn.kFileNoExist });
    }
}
exports.MxUpload = MxUpload;
let mxUpload = new MxUpload();
routers.post("/files/chunkisExist", function (req, res) {
    mxUpload.filesChunkIsAlreadyExist(req, res);
});
routers.post("/files/fileisExist", function (req, res) {
    mxUpload.req_fileisExist(req, res);
});
routers.post("/files/tz", function (req, res) {
    status_tz(req.body.fileHash, (isOk) => {
        res.json({ code: isOk ? 0 : 1 });
    });
});
var storage = multer.diskStorage({
    // 返回文件保存位置。
    destination: function (req, file, cb) {
        if (req.body.chunk !== undefined) {
            // 返回分片文件存放位置。
            let fileMd5 = req.body.hash;
            let tmpDir = mxUpload.getChunkTempDirPath(fileMd5);
            if (!fs.existsSync(tmpDir)) {
                // 新建文件夹
                fs.mkdirSync(tmpDir);
            }
            cb(null, tmpDir);
        }
        else {
            cb(null, mxUpload.uploadPath);
        }
    },
    // 返回文件上传保存的文件名.
    filename: function (req, file, cb) {
        let fileMd5 = req.body.hash;
        if (req.body.chunk !== undefined) {
            // 返回分片文件名.
            cb(null, req.body.chunk + "_" + fileMd5);
        }
        else {
            let suffix = file.originalname.substring(file.originalname.lastIndexOf(".") + 1);
            cb(null, fileMd5 + "." + suffix);
        }
    }
});
// 分片上传文件创建 multer 对象
var upload = multer({ storage: storage });
routers.post("/files/uploadFiles", upload.single('file'), function (req, res) {
    var file = req.file;
    if (req.body.chunk !== undefined) {
        console.log("mx:proc chunk file... ");
        // 上传一个分段文件。
        var body = req.body;
        if (file && body) {
            mxUpload.uploadChunk(req, res);
        }
        else {
            res.json({ ret: MxUploadReturn.kErrorParam });
        }
    }
    else {
        console.log("mx:proc up file: " + file.path);
        let fileMd5 = req.body.hash;
        mxUpload.writeStatusFile(req.body.name, req.body.size, req.body.hash);
        mxUpload.convertFile(file.path, fileMd5, (isOK, ret) => {
            if (!isOK) {
                console.log('图纸转换失败');
                res.json({ ret: MxUploadReturn.kConvertFileError });
            }
            else {
                console.log('图纸转换成功');
                if (ret.tz) {
                    res.json({ ret: MxUploadReturn.kOk, tz: true });
                }
                else {
                    res.json({ ret: MxUploadReturn.kOk });
                }
            }
        });
    }
});
routers.post("/files/testupfile", upload.single('file'), function (req, res) {
    var file = req.file;
    console.log("path:" + file.path);
    res.send("ok");
});
// 转换服务器上的文件.
routers.post('/convert', function (req, res) {
    try {
        let param = req.body.param;
        if (!param) {
            param = req.body;
        }
        if (typeof param == "string") {
            param = JSON.parse(param);
        }
        let cad_outjpg = { cmd: "cadtojpg" };
        if (param.outjpg) {
            cad_outjpg.param = "file=" + param.srcpath + " " + param.outjpg;
        }
        if (param.async === "true" && param.resultposturl) {
            let traceid = "";
            if (param.traceid)
                traceid = param.traceid;
            callMxCadAssembly(param, (ret) => {
                if (param.outjpg) {
                    (0, convert_1.callCADTools)(cad_outjpg, (ret) => {
                        ret["traceid"] = traceid;
                        (0, convert_1.MxPost)(param.resultposturl, ret, (error, response, body) => {
                            if (!error && response.statusCode == 200) {
                                //console.log(body) // 请求成功的处理逻辑
                            }
                            else {
                                console.log("MxPost error");
                                console.log(error);
                                console.log(response);
                            }
                        });
                    });
                }
                else {
                    ret["traceid"] = traceid;
                    (0, convert_1.MxPost)(param.resultposturl, ret, (error, response, body) => {
                        if (!error && response.statusCode == 200) {
                            //console.log(body) // 请求成功的处理逻辑
                        }
                        else {
                            console.log("MxPost error");
                            console.log(error);
                            console.log(response);
                        }
                    });
                }
            });
            res.json({ code: 0, message: "aysnc calling" });
        }
        else {
            callMxCadAssembly(param, (ret) => {
                if (param.outjpg) {
                    (0, convert_1.callCADTools)(cad_outjpg, (ret) => {
                        res.json(ret);
                    });
                }
                else {
                    res.json(ret);
                }
            });
        }
    }
    catch (err) {
        //console.log(err);
        res.json({ code: 12, message: "param error" });
    }
});
// 使用硬盘存储模式设置存放接收到的文件的路径以及文件名
var storageconvert = multer.diskStorage({
    destination: function (req, file, cb) {
        // 接收存放位置
        //cb(null, './file');
        cb(null, mxconfig_1.default.getMxCADUpLoadPath());
    },
    filename: function (req, file, cb) {
        // 上传的文件名自动生成一个guid.
        let sFileName;
        let sExName = (0, convert_1.getFileExtName)(file.originalname);
        if (sExName.length == 0) {
            sFileName = (0, convert_1.createUuid)();
        }
        else {
            sFileName = (0, convert_1.createUuid)() + "." + sExName;
        }
        cb(null, sFileName);
    }
});
var uploadconvert = multer({ storage: storageconvert });
// 上传文件 进行转的换，不会断点续传.
routers.post('/upfile', uploadconvert.single('file'), function (req, res, next) {
    var file = req.file.path;
    file = file.replace(/\\/g, '/');
    var param = {};
    param.srcpath = file;
    callMxCadAssembly(param, (ret) => {
        try {
            let fileName = file.substring(file.lastIndexOf("/") + 1);
            if (ret) {
                ret.filename = fileName;
            }
            res.json(ret);
        }
        catch (e) {
            res.json({ code: -1, message: "catch error" });
        }
    });
});
// 上传某个dwg文件的外部参文件。
routers.post('/up_ext_reference_dwg', uploadconvert.single('file'), function (req, res, next) {
    var file = req.file.path;
    var srcDwgFileHash = req.body.src_dwgfile_hash;
    var ext_ref_file = req.body.ext_ref_file;
    file = file.replace(/\\/g, '/');
    var param = {};
    param.srcpath = file;
    callMxCadAssembly(param, (ret) => {
        try {
            var hashDir = mxconfig_1.default.getMxCADUpLoadPath() + "/" + srcDwgFileHash;
            if (!fs.existsSync(hashDir)) {
                fs.mkdirSync(hashDir);
            }
            fs.copyFileSync(file + mxconfig_1.default.getMxCADFileExtName(true), hashDir + "/" + ext_ref_file + mxconfig_1.default.getMxCADFileExtName(true));
            res.json(ret);
        }
        catch (e) {
            res.json({ code: -1, message: "catch error" });
        }
    });
});
// 上传某个dwg文件的外部参照图片。。
routers.post('/up_ext_reference_image', uploadconvert.single('file'), function (req, res, next) {
    var file = req.file.path;
    var srcDwgFileHash = req.body.src_dwgfile_hash;
    var ext_ref_file = req.body.ext_ref_file;
    try {
        var hashDir = mxconfig_1.default.getMxCADUpLoadPath() + "/" + srcDwgFileHash;
        if (!fs.existsSync(hashDir)) {
            fs.mkdirSync(hashDir);
        }
        fs.copyFileSync(file, hashDir + "/" + ext_ref_file);
        res.json({ code: 0, message: "ok" });
    }
    catch (e) {
        res.json({ code: -1, message: "catch error" });
    }
});
// 保存mxweb到服务器
routers.post('/savemxweb', uploadconvert.single('file'), function (req, res, next) {
    var file = req.file.filename;
    res.json({ code: 0, file: file, ret: "ok" });
});
// 保存dwg到服务器
routers.post('/savedwg', uploadconvert.single('file'), function (req, res, next) {
    var file = req.file.path;
    file = file.replace(/\\/g, '/');
    let sOutFile = req.file.filename + ".dwg";
    var param = {};
    param.srcpath = file;
    param.outname = sOutFile;
    callMxCadAssembly(param, (ret) => {
        try {
            ret.file = sOutFile;
            if (ret.code == 0)
                ret.ret = 'ok';
            else
                ret.ret = 'failed';
            res.json(ret);
        }
        catch (e) {
            res.json({ ret: 'failed', code: -1, message: "catch error" });
        }
    });
});
routers.post('/savepdf', uploadconvert.single('file'), function (req, res, next) {
    let param = req.body.param;
    if (!param) {
        param = req.body;
    }
    if (typeof param == "string") {
        param = JSON.parse(param);
    }
    if (!param) {
        param = { width: "2000", height: "2000" };
    }
    var file = req.file.path;
    file = file.replace(/\\/g, '/');
    let sOutFile = req.file.filename + ".pdf";
    param.srcpath = file;
    param.outname = sOutFile;
    if (!param.colorPolicy) {
        param.colorPolicy = "mono";
    }
    callMxCadAssembly(param, (ret) => {
        try {
            ret.file = sOutFile;
            if (ret.code == 0)
                ret.ret = 'ok';
            else
                ret.ret = 'failed';
            res.json(ret);
        }
        catch (e) {
            res.json({ ret: 'failed', code: -1, message: "catch error" });
        }
    });
});
routers.post('/print_to_pdf', uploadconvert.single('file'), function (req, res, next) {
    let param = req.body.param;
    if (!param) {
        param = req.body;
    }
    if (typeof param == "string") {
        param = JSON.parse(param);
    }
    if (!param) {
        res.json({ ret: 'failed', code: -1, message: "param error" });
        return;
    }
    var file = req.file.path;
    file = file.replace(/\\/g, '/');
    let sOutFile = req.file.filename + ".pdf";
    param.cmd = 'print_to_pdf';
    param.srcpath = file;
    param.outname = sOutFile;
    if (!param.colorPolicy) {
        param.colorPolicy = "mono";
    }
    callMxCadAssembly(param, (ret) => {
        try {
            ret.file = sOutFile;
            if (ret.code == 0)
                ret.ret = 'ok';
            else
                ret.ret = 'failed';
            res.json(ret);
        }
        catch (e) {
            res.json({ ret: 'failed', code: -1, message: "catch error" });
        }
    });
});
routers.post('/cut_dwg', uploadconvert.single('file'), function (req, res, next) {
    let param = req.body.param;
    if (!param) {
        param = req.body;
    }
    if (typeof param == "string") {
        param = JSON.parse(param);
    }
    if (!param) {
        res.json({ ret: 'failed', code: -1, message: "param error" });
        return;
    }
    var file = req.file.path;
    file = file.replace(/\\/g, '/');
    let sOutFile = req.file.filename + ".dwg";
    param.cmd = 'cut_dwg';
    param.srcpath = file;
    param.outname = sOutFile;
    callMxCadAssembly(param, (ret) => {
        try {
            ret.file = sOutFile;
            if (ret.code == 0)
                ret.ret = 'ok';
            else
                ret.ret = 'failed';
            res.json(ret);
        }
        catch (e) {
            res.json({ ret: 'failed', code: -1, message: "catch error" });
        }
    });
});
routers.post('/cut_mxweb', uploadconvert.single('file'), function (req, res, next) {
    let param = req.body.param;
    if (!param) {
        param = req.body;
    }
    if (typeof param == "string") {
        param = JSON.parse(param);
    }
    if (!param) {
        res.json({ ret: 'failed', code: -1, message: "param error" });
        return;
    }
    var file = req.file.path;
    file = file.replace(/\\/g, '/');
    let sOutFile = req.file.filename + ".mxweb";
    param.cmd = 'cut_dwg';
    param.srcpath = file;
    param.outname = sOutFile;
    callMxCadAssembly(param, (ret) => {
        try {
            ret.file = sOutFile;
            if (ret.code == 0)
                ret.ret = 'ok';
            else
                ret.ret = 'failed';
            res.json(ret);
        }
        catch (e) {
            res.json({ ret: 'failed', code: -1, message: "catch error" });
        }
    });
});
// 可以插入图时，上传图片。
routers.post('/up_image', uploadconvert.single('file'), function (req, res, next) {
    var fileName = req.file.filename;
    try {
        res.json({ code: 0, message: "ok", file: fileName });
    }
    catch (e) {
        res.json({ code: -1, message: "catch error" });
    }
});
exports.default = routers;
//# sourceMappingURL=upload.js.map