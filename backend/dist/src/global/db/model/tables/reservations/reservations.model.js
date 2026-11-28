"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.Reservation = void 0;
const db_config_1 = require("../../../config/db-config");
const sequelize_1 = require("sequelize");
exports.Reservation = db_config_1.db_pool.define("Reservation", {
    reservation_id: {
        type: sequelize_1.DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
    },
    reservation_client: { type: sequelize_1.DataTypes.STRING(36), allowNull: false },
    reservation_employee: { type: sequelize_1.DataTypes.INTEGER, allowNull: false },
    reservation_service: { type: sequelize_1.DataTypes.INTEGER, allowNull: false },
    reservation_barbershop: { type: sequelize_1.DataTypes.INTEGER, allowNull: false },
    reservation_datetime: { type: sequelize_1.DataTypes.DATE, allowNull: false },
    reservation_start_slot: { type: sequelize_1.DataTypes.INTEGER, allowNull: false },
    reservation_occupied_slots: { type: sequelize_1.DataTypes.INTEGER, allowNull: false },
    reservation_status: { type: sequelize_1.DataTypes.INTEGER, allowNull: false },
    reservation_created_at: {
        type: sequelize_1.DataTypes.DATE,
        defaultValue: sequelize_1.DataTypes.NOW,
    },
}, { tableName: "reservations", timestamps: false });
