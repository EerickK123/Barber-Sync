"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ServiceByEmployee = void 0;
const db_config_1 = require("../../../config/db-config");
const sequelize_1 = require("sequelize");
exports.ServiceByEmployee = db_config_1.db_pool.define("ServiceByEmployee", {
    sxe_id: {
        type: sequelize_1.DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
    },
    sxe_employee: { type: sequelize_1.DataTypes.INTEGER, allowNull: false },
    sxe_service: { type: sequelize_1.DataTypes.INTEGER, allowNull: false },
}, { tableName: "services_by_employees", timestamps: false });
