"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.Barbershop = void 0;
const db_config_1 = require("../../../config/db-config");
const sequelize_1 = require("sequelize");
exports.Barbershop = db_config_1.db_pool.define("Barbershop", {
    barbershop_id: {
        type: sequelize_1.DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
    },
    barbershop_admin: { type: sequelize_1.DataTypes.INTEGER, allowNull: false },
    barbershop_name: { type: sequelize_1.DataTypes.STRING(150), allowNull: false },
    barbershop_phone: { type: sequelize_1.DataTypes.STRING(20), allowNull: false },
    barbershop_code: {
        type: sequelize_1.DataTypes.STRING(50),
        allowNull: false,
        unique: true,
    },
    barbershop_private_code: {
        type: sequelize_1.DataTypes.STRING(50),
        allowNull: false,
        unique: true,
    },
    barbershop_address: { type: sequelize_1.DataTypes.STRING(200), allowNull: false },
    barbershop_description: { type: sequelize_1.DataTypes.STRING(500), allowNull: true },
    barbershop_cover_url: { type: sequelize_1.DataTypes.STRING(255), allowNull: true },
    barbershop_profile_url: { type: sequelize_1.DataTypes.STRING(255), allowNull: true },
    barbershop_tier: {
        type: sequelize_1.DataTypes.TINYINT,
        allowNull: false,
        defaultValue: 1,
    },
    barbershop_is_active: {
        type: sequelize_1.DataTypes.BOOLEAN,
        allowNull: false,
        defaultValue: true,
    },
}, { tableName: "barbershops", timestamps: false });
