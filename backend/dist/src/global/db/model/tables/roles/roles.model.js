"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.Role = void 0;
const db_config_1 = require("../../../config/db-config");
const sequelize_1 = require("sequelize");
exports.Role = db_config_1.db_pool.define("Role", {
    role_id: { type: sequelize_1.DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    role_name: { type: sequelize_1.DataTypes.STRING(100), allowNull: false, unique: true },
}, { tableName: "role", timestamps: false });
