"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
var express = require('express');
const router = express.Router();
const convert_1 = require("./convert");
function hexToString(str) {
    const buf = Buffer.from(str, 'hex');
    return buf.toString('utf8');
}
router.post('/', function (req, res) {
    try {
        let param = req.body.param;
        if (!param) {
            param = req.body;
        }
        if (typeof param == "string") {
            param = JSON.parse(param);
        }
        if (param.async === "true" && param.resultposturl) {
            let traceid = "";
            if (param.traceid)
                traceid = param.traceid;
            (0, convert_1.callMxNodeJS)(param, (ret) => {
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
            res.json({ code: 0, message: "aysnc calling" });
        }
        else {
            (0, convert_1.callMxNodeJS)(param, (ret) => {
                res.json(ret);
            });
        }
    }
    catch (err) {
        //console.log(err);
        res.json({ code: 12, message: "param error" });
    }
});
router.post('/mxservicecode', function (req, res) {
    try {
        let param = req.body.param;
        if (!param) {
            param = req.body;
        }
        if (typeof param == "string") {
            param = JSON.parse(param);
        }
        if (param.async === "true" && param.resultposturl) {
            let traceid = "";
            if (param.traceid)
                traceid = param.traceid;
            (0, convert_1.callMxNodeJS_MxServiceCode)(param, (ret) => {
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
            res.json({ code: 0, message: "aysnc calling" });
        }
        else {
            (0, convert_1.callMxNodeJS_MxServiceCode)(param, (ret) => {
                res.json(ret);
            });
        }
    }
    catch (err) {
        console.log(err);
        res.json({ code: 12, message: "param error" });
    }
});
router.post('/tools', function (req, res) {
    try {
        res.setTimeout(1000 * 60 * 5);
        let param = req.body;
        if (typeof param == "string") {
            param = JSON.parse(param);
        }
        else {
            if (param["hexparam"]) {
                param = JSON.parse(hexToString(param["hexparam"]));
            }
        }
        if (param.async === "true" && param.resultposturl) {
            let traceid = "";
            if (param.traceid)
                traceid = param.traceid;
            (0, convert_1.callCADTools)(param, (ret) => {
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
            res.json({ code: 0, message: "aysnc calling" });
        }
        else {
            (0, convert_1.callCADTools)(param, (ret) => {
                res.json(ret);
            });
        }
    }
    catch (err) {
        console.log(err);
        res.json({ code: 12, message: "param error" });
    }
});
// 转换服务器上的文件.
router.post('/mxgis/download', function (req, res) {
    try {
        let param = req.body.param;
        if (!param) {
            param = req.body;
        }
        if (typeof param == "string") {
            param = JSON.parse(param);
        }
        if (param.async === "true" && param.resultposturl) {
            let traceid = "";
            if (param.traceid)
                traceid = param.traceid;
            (0, convert_1.callMxGisTools)(param, (ret) => {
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
            res.json({ code: 0, message: "aysnc calling" });
        }
        else {
            (0, convert_1.callMxGisTools)(param, (ret) => {
                res.json(ret);
            });
        }
    }
    catch (err) {
        //console.log(err);
        res.json({ code: 12, message: "param error" });
    }
});
router.post('/result', function (req, res) {
    try {
        let param = req.body;
        console.log("user/result");
        console.log(param);
        res.json({ code: 0, message: "ok" });
    }
    catch (err) {
        res.json({ code: 1, message: "result error" });
    }
});
exports.default = router;
//# sourceMappingURL=user.js.map