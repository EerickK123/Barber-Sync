"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.Log = void 0;
const db_config_1 = require("../../../config/db-config");
const sequelize_1 = require("sequelize");
exports.Log = db_config_1.db_pool.define("Log", {
    log_id: { type: sequelize_1.DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    log_barbershop: { type: sequelize_1.DataTypes.INTEGER, allowNull: false },
    log_user: { type: sequelize_1.DataTypes.STRING(36), allowNull: false },
    log_action_code: { type: sequelize_1.DataTypes.INTEGER, allowNull: false },
    log_description: { type: sequelize_1.DataTypes.STRING(255), allowNull: true },
    log_created_at: { type: sequelize_1.DataTypes.DATE, defaultValue: sequelize_1.DataTypes.NOW },
}, { tableName: "log", timestamps: false });
