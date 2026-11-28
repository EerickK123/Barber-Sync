"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.Employee = void 0;
const db_config_1 = require("../../../config/db-config");
const sequelize_1 = require("sequelize");
exports.Employee = db_config_1.db_pool.define("Employee", {
    employee_id: {
        type: sequelize_1.DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
    },
    employee_barbershop: { type: sequelize_1.DataTypes.INTEGER, allowNull: false },
    employee_user: { type: sequelize_1.DataTypes.STRING(36), allowNull: false },
    employee_is_active: {
        type: sequelize_1.DataTypes.BOOLEAN,
        allowNull: false,
        defaultValue: true,
    },
}, { tableName: "employees", timestamps: false });
