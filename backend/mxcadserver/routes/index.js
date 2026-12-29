'use strict';
Object.defineProperty(exports, "__esModule", { value: true });
const mxconfig_1 = require("../mxconfig");
const child_process = require("child_process");
var request = require('request');
var express = require('express');
const router = express.Router();
/*
router.get('/', (req, res) => {
    res.render('index', { title: 'Express' });
});
*/
router.post('/mxabout', function (req, res) {
    try {
        const exec = child_process.exec;
        var pathConvertExt = '"' + mxconfig_1.default.getMxCADAppPath() + '"';
        var cmdparam = {};
        cmdparam.about = true;
        var cmd = pathConvertExt + ' "' + JSON.stringify(cmdparam) + '"';
        exec(cmd, (err, stdout, stderr) => {
            try {
                let ret = JSON.parse(stdout);
                res.json(ret);
            }
            catch (e) {
                console.log("json error");
                console.log(cmd);
                console.log(stdout);
                res.json({ code: -1, message: "catch error" });
            }
        });
    }
    catch (err) {
        console.log(JSON.stringify(err));
        res.json({ code: 1, message: "mxabout error" });
    }
});
router.get('/', function (req, res) {
    res.render('backupservices');
});
function MxPost(url, requestData, call) {
    request({
        url: url,
        method: "POST",
        headers: {
            "content-type": "text/plain",
        },
        body: requestData
    }, function (error, response, body) {
        call(error, response, body);
    });
}
router.post('/create_app_param', function (req, res) {
    let param = req.body.param;
    if (!param) {
        param = req.body;
    }
    if (typeof param != "string") {
        console.log("create_app_param param type error");
        res.send(500, JSON.stringify({ code: -2, message: "error param type" }));
        //res.send(500);
        return;
    }
    MxPost("http://localhost:3090/create_app_param", param, (error, response, body) => {
        if (!error && response && response.statusCode == 200) {
            res.send(body);
        }
        else {
            console.log(":3090/create_app_param server failed");
            res.send(500, JSON.stringify({ code: -3, message: ":3090/create_app_param server failed" }));
            //res.send(500);
        }
    });
});
/* Test Code
var data = {};
axios({
    method: "post",
    url: "http://localhost:1337/get_server_data",
    data
}).then((ret) => {
    console.log(ret.data)
    alert(JSON.stringify(ret.data))
}).catch((err) => { alert("�������") })
*/
router.post('/get_server_data', function (req, res) {
    const isTryTest = true;
    if (isTryTest) {
        res.send(JSON.stringify({ authorized_num: 100, used_num: 1 }));
    }
    else {
        MxPost("http://localhost:3090/get_server_data", "", (error, response, body) => {
            if (!error && response && response.statusCode == 200) {
                res.send(body);
            }
            else {
                console.log(":3090/get_server_data server failed");
                res.send(500, JSON.stringify({ authorized_num: -1, used_num: -1, code: -3, message: ":3090/get_server_data server failed" }));
            }
        });
    }
});
exports.default = router;
//# sourceMappingURL=index.js.map