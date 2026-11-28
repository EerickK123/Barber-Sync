"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.Schedule = void 0;
const db_config_1 = require("../../../config/db-config");
const sequelize_1 = require("sequelize");
exports.Schedule = db_config_1.db_pool.define("Schedule", {
    schedule_id: {
        type: sequelize_1.DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
    },
    schedule_barbershop: { type: sequelize_1.DataTypes.INTEGER, allowNull: false },
    schedule_day_of_week: { type: sequelize_1.DataTypes.INTEGER, allowNull: false },
    schedule_open_time: { type: sequelize_1.DataTypes.TIME, allowNull: false },
    schedule_close_time: { type: sequelize_1.DataTypes.TIME, allowNull: false },
}, { tableName: "schedule", timestamps: false });
