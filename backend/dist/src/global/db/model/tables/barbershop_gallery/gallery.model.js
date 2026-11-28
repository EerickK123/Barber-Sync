"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.BarbershopGallery = void 0;
const db_config_1 = require("../../../config/db-config");
const sequelize_1 = require("sequelize");
exports.BarbershopGallery = db_config_1.db_pool.define("BarbershopGallery", {
    gallery_id: {
        type: sequelize_1.DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
    },
    gallery_barbershop: { type: sequelize_1.DataTypes.INTEGER, allowNull: false },
    gallery_url: { type: sequelize_1.DataTypes.STRING(255), allowNull: false },
    gallery_caption: { type: sequelize_1.DataTypes.STRING(150), allowNull: true },
    gallery_created_at: { type: sequelize_1.DataTypes.DATE, defaultValue: sequelize_1.DataTypes.NOW },
}, { tableName: "barbershop_gallery", timestamps: false });
