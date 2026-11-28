"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ServiceByBarbershop = void 0;
const db_config_1 = require("../../../config/db-config");
const sequelize_1 = require("sequelize");
exports.ServiceByBarbershop = db_config_1.db_pool.define("ServiceByBarbershop", {
    sxb_id: { type: sequelize_1.DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    sxb_barbershop: { type: sequelize_1.DataTypes.INTEGER, allowNull: false },
    sxb_service_name: { type: sequelize_1.DataTypes.STRING(150), allowNull: false },
    sxb_service_duration: { type: sequelize_1.DataTypes.TIME, allowNull: false },
    sxb_price: {
        type: sequelize_1.DataTypes.DECIMAL(10, 2),
        allowNull: false,
        defaultValue: 0.0,
    },
}, { tableName: "services_by_barbershop", timestamps: false });
