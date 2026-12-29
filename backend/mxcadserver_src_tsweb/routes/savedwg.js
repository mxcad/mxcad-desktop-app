'use strict';
var express = require('express');
var uuid = require('node-uuid');
var router = express.Router();
var fs = require('fs');
var child_process = require("child_process")
var app = express();

function createUuid() {
    return uuid.v4().replace(/-/g, '');
}

function saveDwg(req, res) {
    let dwgFile = __dirname + '/../../TsWeb/public/demo/' + req.body.originalFile;
    fs.exists(dwgFile, function (exists) {
        if (!exists) {
            res.send({ ret: 2 });
            return;
        }
        //
        let jsonFileName = createUuid() + ".json";

        let dataJsonFile = __dirname + '/../../TsWeb/public/demo/' + jsonFileName
        let data = req.body.data;
        if (typeof data !== "string") {
            data = JSON.stringify(data);
        }

        fs.writeFile(dataJsonFile, data, function (error) {
            if (error) {
                res.send({ ret: 1 });
                return;
            }

            // 用保存进程，对图纸进行保存..
            var pathConvertExt = '"' + __dirname + "/../../../Bin/Release/MxFileConvert.exe" + '"';


            var cmdparam = { srcpath: req.body.originalFile, nodejs: 1, nodeparam: "5", paramfile: jsonFileName, debugdialog: 0, outdebuginfo: 0 }

            let isDebug = false;


            //if (app.get('env') === 'debugmode') isDebug = true;
            if (process.argv[2] === 'env=debugmode') isDebug = true;

            if (isDebug) {
                pathConvertExt = '"' + __dirname + "/../../../Bin/Debug/MxFileConvert.exe" + '"';
                cmdparam = { srcpath: req.body.originalFile, nodejs: 1, nodeparam: "5", paramfile: jsonFileName, debugdialog: 1, outdebuginfo: 0 }    
            }
            

            var cmdparamstr = JSON.stringify(cmdparam);
            var cmd = pathConvertExt + " " + cmdparamstr;

            
            const exec = child_process.exec;

            exec(cmd, (err, stdout, stderr) => {
                fs.unlinkSync(dataJsonFile);
                if (err) {
                    res.send({ ret: 3 });
                    return;
                }
                else {
                    try {
                        let ret = JSON.parse(stdout);
                        if (ret.code != 0) {
                            res.send({ ret: 4, code: ret.code });
                        }
                        else {
                            res.send({ ret: 0 });
                        }
                    }
                    catch (error) {
                        res.send({ ret: 5 });
                    }

                }
            });

        });

    });
}

router.post('/', function (req, res) {
    console.log(req.body)
    if (req.body.originalFile) {
        saveDwg(req, res);
    }
    else {
        //
        let jsonFileName = createUuid() + ".json";

        let dataJsonFile = __dirname + '/../../TsWeb/public/demo/' + jsonFileName

        let data = req.body.data;
        if (typeof data !== "string") {
            data = JSON.stringify(data);
        }

        fs.writeFile(dataJsonFile, req.body.data, function (error) {
            if (error) {
                res.send({ ret: 1 });
                return;
            }

            // 调用保存进程，对图纸进行保存   .
            var pathConvertExt = '"' + __dirname + "/../../../Bin/Release/MxFileConvert.exe" + '"';


            var cmdparam = { srcpath: "", nodejs: 1, nodeparam: "6", paramfile: jsonFileName, debugdialog: 0, outdebuginfo: 0 }


            let isDebug = false;
            if (app.get('env') === 'debugmode') isDebug = true;


            if (isDebug) {
                pathConvertExt = '"' + __dirname + "/../../../Bin/Debug/MxFileConvert.exe" + '"';
                cmdparam = { srcpath: "", nodejs: 1, nodeparam: "6", paramfile: jsonFileName, debugdialog: 1, outdebuginfo: 0 }
            }

            var cmdparamstr = JSON.stringify(cmdparam);
            var cmd = pathConvertExt + " " + cmdparamstr;

            const exec = child_process.exec;

            exec(cmd, (err, stdout, stderr) => {

                fs.unlinkSync(dataJsonFile);
                if (err) {
                    res.send({ ret: 3 });
                    return;
                }
                else {
                    try {
                        let ret = JSON.parse(stdout);
                        if (ret.code != 0) {
                            res.send({ ret: 4, code: ret.code });
                        }
                        else {
                            res.send({ ret: 0 });
                        }
                    }
                    catch (error) {
                        res.send({ ret: 5 });
                    }

                }
            });

        });


    }

    
    

});

module.exports = router;
