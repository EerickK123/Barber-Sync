"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.User = void 0;
const db_config_1 = require("../../../config/db-config");
const sequelize_1 = require("sequelize");
exports.User = db_config_1.db_pool.define("User", {
    uuid: { type: sequelize_1.DataTypes.STRING(36), primaryKey: true },
    user_role: { type: sequelize_1.DataTypes.INTEGER, allowNull: false },
    user_name: { type: sequelize_1.DataTypes.STRING(100), allowNull: false },
    user_lastname: { type: sequelize_1.DataTypes.STRING(100), allowNull: false },
    user_email: { type: sequelize_1.DataTypes.STRING(150), allowNull: false, unique: true },
    user_phone: { type: sequelize_1.DataTypes.STRING(20), allowNull: false, unique: true },
    user_password: { type: sequelize_1.DataTypes.STRING(255), allowNull: false },
    user_avatar: { type: sequelize_1.DataTypes.STRING(255), allowNull: true },
}, { tableName: "users", timestamps: false });
