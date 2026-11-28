"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.RefreshToken = void 0;
const db_config_1 = require("../../../config/db-config");
const sequelize_1 = require("sequelize");
exports.RefreshToken = db_config_1.db_pool.define("RefreshToken", {
    rt_id: { type: sequelize_1.DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    rt_user: { type: sequelize_1.DataTypes.STRING(36), allowNull: false },
    rt_token: { type: sequelize_1.DataTypes.STRING(512), allowNull: false },
    rt_device: { type: sequelize_1.DataTypes.STRING(255), allowNull: false },
    rt_expires_at: { type: sequelize_1.DataTypes.DATE, allowNull: false },
    rt_created_at: { type: sequelize_1.DataTypes.DATE, defaultValue: sequelize_1.DataTypes.NOW },
}, { tableName: "refresh_tokens", timestamps: false });
