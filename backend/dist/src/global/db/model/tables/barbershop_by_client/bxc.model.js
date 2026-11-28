"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.BarbershopByClient = void 0;
const db_config_1 = require("../../../config/db-config");
const sequelize_1 = require("sequelize");
exports.BarbershopByClient = db_config_1.db_pool.define("BarbershopClient", {
    bxc_id: { type: sequelize_1.DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    bxc_barbershop: { type: sequelize_1.DataTypes.INTEGER, allowNull: false },
    bxc_client: { type: sequelize_1.DataTypes.STRING(36), allowNull: false },
}, { tableName: "barbershops_by_client", timestamps: false });
