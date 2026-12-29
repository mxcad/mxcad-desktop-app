"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express = require("express");
const session = require("express-session");
const cookieParser = require("cookie-parser");
const path = require("path");
const datasource_1 = require("./routes/mysql/datasource");
var bodyParser = require('body-parser');
const index_1 = require("./routes/index");
const user_1 = require("./routes/user");
const log_1 = require("./logs/log");
const convert_1 = require("./routes/convert");
const savecomment_1 = require("./routes/savecomment");
const upload_1 = require("./routes/mxcad/upload");
const upload_2 = require("./routes/gallery/upload");
const drawings_1 = require("./routes/gallery/drawings");
const upload_drawing_1 = require("./routes/gallery/upload_drawing");
const mxconfig_1 = require("./mxconfig");
const os = require('os');
var config = require('./ini.js');
const app = express();
datasource_1.default.init();
if (config.accessControlAllowOrigin.length > 0) {
    app.all('*', function (req, res, next) {
        let accessControlAllowOrigin = config.accessControlAllowOrigin;
        if (accessControlAllowOrigin == "*") {
            const origin = req.headers.origin;
            if (origin) {
                accessControlAllowOrigin = origin;
            }
        }
        //res.header("Access-Control-Allow-Origin", "http://localhost:3000");
        res.header("Access-Control-Allow-Origin", accessControlAllowOrigin);
        res.header("Access-Control-Allow-Credentials", "true");
        res.header("Access-Control-Allow-Headers", "Content-Type,X-Requested-With");
        res.header("Access-Control-Allow-Methods", "GET,POST,OPTIONS,X-Requested-With,Authorization");
        res.header("X-Powered-By", ' 3.2.1');
        //res.header("Content-Type", "application/json;charset=utf-8");
        next();
    });
}
else {
}
log_1.default.use(app);
app.use(session({
    secret: 'secret',
    resave: true,
    rolling: true,
    saveUninitialized: true,
    cookie: {
        maxAge: 1000 * 60 * 30
    }
}));
app.use(cookieParser());
// view engine setup
app.set('views', path.join(__dirname, 'views'));
app.engine("html", require("ejs").__express);
app.set('view engine', 'html');
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: false }));
app.use(express.static(path.join(__dirname, 'public')));
let aryStaticResDirs = mxconfig_1.default.getStaticResDirs();
aryStaticResDirs.forEach(dir => {
    app.use(express.static(dir));
});
app.use('/', index_1.default);
app.use('/users', user_1.default);
app.use('/convert', convert_1.default);
app.use('/savecomment', savecomment_1.default);
app.use('/mxcad', upload_1.default);
app.use('/gallery', drawings_1.default);
if (mxconfig_1.default.getDatabaseConfig().upload) {
    app.use('/gallery_upload', upload_2.default);
}
if (mxconfig_1.default.getDatabaseConfig().upload) {
    app.use('/drawings_upload', upload_drawing_1.default);
}
// catch 404 and forward to error handler
/*
app.use((req, res, next) => {
    const err = new Error('Not Found');
    err[ 'status' ] = 404;
    next(err);
});
*/
app.use(function (req, res, next) {
    let index = req.url.lastIndexOf(".");
    if (index != -1) {
        var sName = req.url.substring(index);
        if (sName == mxconfig_1.default.getMxCADFileExtName(true) || sName == ".dwg") {
            res.sendStatus(404);
            return;
        }
    }
    res.render('backupservices');
});
// error handlers
// development error handler
// will print stacktrace
if (app.get('env') === 'development') {
    app.use((err, req, res, next) => {
        res.status(err['status'] || 500);
        res.render('error', {
            message: err.message,
            error: err
        });
    });
}
// production error handler
// no stacktraces leaked to user
app.use((err, req, res, next) => {
    res.status(err.status || 500);
    res.render('error', {
        message: err.message,
        error: {}
    });
    console.log(err.message);
});
process.on('uncaughtException', (e) => {
    console.trace(e);
    console.log(e);
});
app.set('port', config.serverPort);
// [MX-PATCH] 仅绑定回环地址，禁止局域网访问（官方 web 形态监听全部接口）
const server = app.listen(app.get('port'), '127.0.0.1', function () {
    server.setTimeout(1000 * 60 * 10);
    console.log("Server logs path:" + __dirname + "\\logs");
    console.log("MxServiceCode logs path:" + os.tmpdir() + "\\MxNode");
    console.log(`Server listening on port ${server.address().port}`);
});
//# sourceMappingURL=app.js.map