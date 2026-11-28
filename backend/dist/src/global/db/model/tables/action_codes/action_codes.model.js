"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ActionCode = void 0;
const db_config_1 = require("../../../config/db-config");
const sequelize_1 = require("sequelize");
exports.ActionCode = db_config_1.db_pool.define("ActionCode", {
    action_code_id: {
        type: sequelize_1.DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
    },
    action_code: {
        type: sequelize_1.DataTypes.STRING(100),
        allowNull: false,
        unique: true,
    },
}, { tableName: "action_codes", timestamps: false });
