"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.Client = void 0;
const db_config_1 = require("../../../config/db-config");
const sequelize_1 = require("sequelize");
exports.Client = db_config_1.db_pool.define("Client", {
    client_id: {
        type: sequelize_1.DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
    },
    client_user: { type: sequelize_1.DataTypes.STRING(36), allowNull: false, unique: true },
}, { tableName: "clients", timestamps: false });
