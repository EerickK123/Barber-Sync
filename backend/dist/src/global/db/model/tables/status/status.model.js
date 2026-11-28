"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.Status = void 0;
const sequelize_1 = require("sequelize");
const db_config_1 = require("../../../config/db-config");
exports.Status = db_config_1.db_pool.define("Status", {
    status_id: {
        type: sequelize_1.DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
    },
    status: {
        type: sequelize_1.DataTypes.STRING(100),
        allowNull: false,
        unique: true,
    },
}, {
    tableName: "status",
    timestamps: false,
});
