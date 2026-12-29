'use strict';
Object.defineProperty(exports, "__esModule", { value: true });
var express = require('express');
var router = express.Router();
const convert_1 = require("./convert");
router.post('/', function (req, res) {
    let param = req.body.param;
    if (!param) {
        param = req.body;
    }
    if (typeof param == "string") {
        param = JSON.parse(param);
    }
    param.cmd = "savecomment";
    (0, convert_1.callMxNodeJS)(param, (ret) => {
        res.json(ret);
    });
});
exports.default = router;
//# sourceMappingURL=savecomment.js.map