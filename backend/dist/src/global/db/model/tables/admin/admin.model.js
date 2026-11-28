"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.Admin = void 0;
const db_config_1 = require("../../../config/db-config");
const sequelize_1 = require("sequelize");
exports.Admin = db_config_1.db_pool.define("Admin", {
    admin_id: {
        type: sequelize_1.DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
    },
    admin_user: { type: sequelize_1.DataTypes.STRING(36), allowNull: false, unique: true },
    admin_phone_alt: { type: sequelize_1.DataTypes.STRING(20), allowNull: true },
}, { tableName: "admins", timestamps: false });
