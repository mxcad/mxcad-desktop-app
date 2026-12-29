'use strict';
var express = require('express');
const os = require('os');
var multer = require('multer');
var router = express.Router();
var child_process = require("child_process")


// 使用硬盘存储模式设置存放接收到的文件的路径以及文件名
var storage = multer.diskStorage({
    destination: function (req, file, cb) {
        // 接收到文件后输出的保存路径（若不存在则需要创建）
        cb(null, '../../SRC/TsWeb/public/demo');

    },
    filename: function (req, file, cb) {

        // 将保存文件名设置为 时间戳 + 文件原始名，比如 151342376785-123.jpg
        cb(null, file.originalname);
    }
});


function crtTimeFtt() {
    var date = new Date();
    return date.getFullYear() + '-' + (date.getMonth() + 1) + '-' + date.getDate();
}


// 创建 multer 对象
var upload = multer({ storage: storage });


/* POST upload listing. */
router.post('/', upload.single('file'), function (req, res, next) {
    var file = req.file;

    var pathConvertExt = '"' + __dirname + "/../../../Bin/Release/MxFileConvert.exe" + '"';


    var cmdparam = '{"srcpath":"' + file.path + '"}';
    var cmd = pathConvertExt + " " + cmdparam;

    const exec = child_process.exec;

    exec(cmd, (err, stdout, stderr) => {
        if (err) {
            //res.json({ "errorCode": 0, "errorMessage": 'save' });

            res.json('{"code": 1, "message": "exec cmd failed"}');
        }
        else {

            res.json(stdout);


        }
    });
});

function isWindows() {
    return (os.platform() === 'win32');
}

function callMxCadAssembly(param, retcall) {
    const exec = child_process.exec;
    var pathConvertExt = "";
    var mxcadBinDir = "";
    if (isWindows()) {
        pathConvertExt = '"' + __dirname + "/../../../Bin/MxCAD/Release/mxcadassembly.exe" + '"';
        mxcadBinDir = __dirname + "/../../../Bin/MxCAD/Release/";
    }
    else {
        pathConvertExt = '"' + __dirname + "/../../../Bin/Linux/MxCAD/mxcadassembly" + '"';

        mxcadBinDir = __dirname + "/../../../Bin/Linux/MxCAD/";
    }

    var cmd = "";
    var curDirBak = process.cwd();
    if (isWindows()) {
        cmd = pathConvertExt + ' "' + JSON.stringify(param) + '"';
    }
    else {
        process.chdir(mxcadBinDir);
        var paramstr = JSON.stringify(param);
        paramstr = paramstr.replace(/"/g, "'");
        cmd = pathConvertExt + ' "' + paramstr + '"';
    }

    exec(cmd, (err, stdout, stderr) => {
        if (!isWindows()) {
            process.chdir(curDirBak);
        }
        let strStdout = stdout;
        try {
            
            let iPos = strStdout.lastIndexOf('{"code"');
            if (iPos != -1) {
                strStdout = strStdout.substring(iPos);
            }
            let ret = JSON.parse(strStdout);
            if (ret.code == 0)
                retcall(ret);
            else {
                console.log(strStdout);
                console.log("mx:convert file failed");
                retcall(ret);
            }
        } catch (e) {
            console.log("mx:convert file failed,js catch!");
            console.log(stderr);
            console.log(cmd);
            console.log(stdout);
            console.log(strStdout);
            console.log(e);
            retcall({ code: -1, message: "cmd catch error" });
        }
    });
}


router.post('/mxcad', upload.single('file'), function (req, res, next) {

    try {
        var file = req.file;
        var param = {};
        param.srcpath = __dirname + "/../" + file.path;
        callMxCadAssembly(param, (ret) => {
            res.json(ret);
        });

    } catch (e) {
        console.log("mx:convert file failed,js catch");
        console.log(e);
        res.json({ code: -1, message: "cmd catch error" });
    }
});





router.post('/mxcad_old', upload.single('file'), function (req, res, next) {
    var file = req.file;
    var pathConvertExt = '"' + __dirname + "/../../../Bin/MxCAD/Release/mxcadassembly.exe" + '"';

    var param = {};
    param.srcpath = __dirname + "/../" + file.path;
    var cmd = pathConvertExt + ' "' + JSON.stringify(param) + '"';

    console.log(cmd);
    const exec = child_process.exec;
    exec(cmd, (err, stdout, stderr) => {
        try {
            if (!stdout) {
                console.log("mx:exec stdout is empty,abnormal exit");
                res.json('{"code": 1, "message": "exec stdout is empty,abnormal exit"}');
            }
            else {

                let ret = JSON.parse(stdout);
                if (ret.code == 0) {
                    console.log("mx:convert file ok");
                }
                else {
                    console.log("mx:convert file failed");
                }
                res.json(stdout);
            }
        } catch (e) {
            console.log("mx:convert file failed,js abnormal");
            res.json('{"code": -1, "message": "exec cmd return error data,js abnormal"}');
        }
    });
});




module.exports = router;
