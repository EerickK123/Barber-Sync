"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.NotificationToken = void 0;
const db_config_1 = require("../../../config/db-config");
const sequelize_1 = require("sequelize");
exports.NotificationToken = db_config_1.db_pool.define("NotificationToken", {
    nt_id: {
        type: sequelize_1.DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
    },
    nt_user: { type: sequelize_1.DataTypes.STRING(36), allowNull: false },
    nt_token: { type: sequelize_1.DataTypes.STRING(512), allowNull: false, unique: true },
    nt_device_type: {
        type: sequelize_1.DataTypes.ENUM("android", "ios", "web"),
        allowNull: false,
    },
    nt_created_at: {
        type: sequelize_1.DataTypes.DATE,
        defaultValue: sequelize_1.DataTypes.NOW,
    },
    nt_updated_at: {
        type: sequelize_1.DataTypes.DATE,
        defaultValue: sequelize_1.DataTypes.NOW,
    },
}, { tableName: "notification_tokens", timestamps: false });
