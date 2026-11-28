"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.NotificationPreference = void 0;
const db_config_1 = require("../../../config/db-config");
const sequelize_1 = require("sequelize");
exports.NotificationPreference = db_config_1.db_pool.define("NotificationPreference", {
    np_id: {
        type: sequelize_1.DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
    },
    np_user: { type: sequelize_1.DataTypes.STRING(36), allowNull: false, unique: true },
    np_push: { type: sequelize_1.DataTypes.BOOLEAN, allowNull: false, defaultValue: true },
    np_email: { type: sequelize_1.DataTypes.BOOLEAN, allowNull: false, defaultValue: true },
    np_sms: { type: sequelize_1.DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
    np_whatsapp: {
        type: sequelize_1.DataTypes.BOOLEAN,
        allowNull: false,
        defaultValue: false,
    },
    np_created_at: {
        type: sequelize_1.DataTypes.DATE,
        defaultValue: sequelize_1.DataTypes.NOW,
    },
    np_updated_at: {
        type: sequelize_1.DataTypes.DATE,
        defaultValue: sequelize_1.DataTypes.NOW,
    },
}, { tableName: "notification_preferences", timestamps: false });
