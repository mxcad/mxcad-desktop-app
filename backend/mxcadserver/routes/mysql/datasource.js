"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.MxMysql = void 0;
const mysql = require("mysql");
const uuid = require("node-uuid");
const dateformat = require("date-format");
const mxconfig_1 = require("../../mxconfig");
class MxMysql {
    constructor() {
        this.use = false;
    }
    init() {
        if (mxconfig_1.default.getDatabaseConfig().use) {
            this.use = true;
            this.m_sqlPool = mysql.createPool(mxconfig_1.default.getDatabaseConfig());
            this.m_sqlPool.getConnection(function (err, conn) {
                if (err) {
                    console.log("connection sql database failed!");
                    conn.release();
                }
            });
        }
    }
    log_err(message) {
        console.error('[' + dateformat.asString('yyyy-MM-dd hh:mm:ss.SSS', new Date()) + '] [PID ' + process.pid + '] - ' + message);
    }
    uuid() {
        return uuid.v4().replace(/-/g, '');
    }
    getSqlPool() {
        return this.m_sqlPool;
    }
    do(sql, result) {
        if (!this.use) {
            result();
            return;
        }
        let log_err = this.log_err;
        this.m_sqlPool.getConnection(function (err, conn) {
            if (err) {
                console.trace(err);
                conn.release();
                result();
            }
            else {
                conn.query(sql, function (err, rows) {
                    if (err) {
                        log_err('SQL -- ' + sql);
                        conn.rollback(function () {
                            conn.release();
                        });
                        result();
                    }
                    else {
                        conn.release();
                        result(rows);
                    }
                });
            }
        });
    }
    exe(sql, data, result) {
        if (!this.use) {
            result();
            return;
        }
        let log_err = this.log_err;
        var t = function (conn) {
            conn.query(sql, data, function (err, rows) {
                if (err) {
                    log_err('SQL -- ' + sql);
                    log_err('DATA -- ' + JSON.stringify(data));
                    conn.rollback(function () {
                        conn.release();
                    });
                    result();
                }
                else {
                    conn.release();
                    result(rows);
                }
            });
        };
        this.m_sqlPool.getConnection(function (err, conn) {
            if (err) {
                console.trace(err);
                conn.release();
                result();
            }
            else {
                t(conn);
            }
        });
    }
    exe2(sql, data, result) {
        if (!this.use) {
            result();
            return;
        }
        let log_err = this.log_err;
        var t = function (conn) {
            conn.query(sql, data, function (err, rows) {
                if (err) {
                    log_err('SQL -- ' + sql);
                    log_err('DATA -- ' + JSON.stringify(data));
                    conn.rollback(function () {
                        conn.release();
                    });
                    result();
                }
                else {
                    result(null, rows);
                }
            });
        };
        this.m_sqlPool.getConnection(function (err, conn) {
            if (err) {
                console.trace(err);
                conn.release();
                result();
            }
            else {
                t(conn);
            }
        });
    }
}
exports.MxMysql = MxMysql;
exports.default = new MxMysql();
//# sourceMappingURL=datasource.js.map