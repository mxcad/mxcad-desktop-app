'use strict';
var express = require('express');
var router = express.Router();
var request = require('request');

/* GET home page. */
router.get('/', function (req, res) {
    //res.render('index', { title: 'Express' });
    res.sendfile("./public/sample.html");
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
        call(error, response, body)
    });
}


router.post('/create_app_param', function (req, res) {

    let param = req.body.param;
    if (!param) {
        param = req.body;
    }
    if (typeof param != "string") {
        console.log("create_app_param param type error")
        res.send(500, JSON.stringify({code:-2,message:"error param type"}));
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



module.exports = router;
