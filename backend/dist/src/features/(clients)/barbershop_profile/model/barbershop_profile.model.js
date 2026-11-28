"use strict";
var __awaiter = (this && this.__awaiter) || function (thisArg, _arguments, P, generator) {
    function adopt(value) { return value instanceof P ? value : new P(function (resolve) { resolve(value); }); }
    return new (P || (P = Promise))(function (resolve, reject) {
        function fulfilled(value) { try { step(generator.next(value)); } catch (e) { reject(e); } }
        function rejected(value) { try { step(generator["throw"](value)); } catch (e) { reject(e); } }
        function step(result) { result.done ? resolve(result.value) : adopt(result.value).then(fulfilled, rejected); }
        step((generator = generator.apply(thisArg, _arguments || [])).next());
    });
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.getFullBarbershopDataByCode = void 0;
const sequelize_1 = require("sequelize");
const model_1 = require("../../../../global/db/model");
const getFullBarbershopDataByCode = (code, dateStart, dateEnd) => __awaiter(void 0, void 0, void 0, function* () {
    const barbershopData = yield model_1.Barbershop.findOne({
        where: {
            barbershop_code: code,
            barbershop_is_active: 1,
        },
        include: [
            {
                model: model_1.Schedule,
                as: "Schedules",
                required: false,
                attributes: [
                    "schedule_day_of_week",
                    "schedule_open_time",
                    "schedule_close_time",
                ],
            },
            {
                model: model_1.BarbershopGallery,
                as: "Gallery",
                required: false,
                attributes: ["gallery_id", "gallery_url"],
            },
            {
                model: model_1.ServiceByBarbershop,
                as: "BarbershopServices",
                required: false,
                attributes: [
                    "sxb_id",
                    "sxb_service_name",
                    "sxb_service_duration",
                    "sxb_price",
                ],
            },
            {
                model: model_1.Employee,
                as: "Employees",
                required: false,
                attributes: ["employee_id", "employee_is_active"],
                where: {
                    employee_is_active: 1,
                },
                include: [
                    {
                        model: model_1.User,
                        as: "User",
                        attributes: ["uuid", "user_name", "user_lastname", "user_avatar"],
                    },
                    {
                        model: model_1.ServiceByEmployee,
                        as: "EmployeeServices",
                        required: false,
                        attributes: ["sxe_id"],
                        include: [
                            {
                                model: model_1.ServiceByBarbershop,
                                as: "ServiceDetails",
                                attributes: [
                                    "sxb_id",
                                    "sxb_service_name",
                                    "sxb_service_duration",
                                    "sxb_price",
                                ],
                            },
                        ],
                    },
                    {
                        model: model_1.Reservation,
                        as: "Reservations",
                        required: false,
                        attributes: [
                            "reservation_id",
                            "reservation_service",
                            "reservation_datetime",
                            "reservation_start_slot",
                            "reservation_occupied_slots",
                        ],
                        where: {
                            reservation_status: 1,
                            reservation_datetime: {
                                [sequelize_1.Op.between]: [`${dateStart} 00:00:00`, `${dateEnd} 23:59:59`],
                            },
                        },
                        include: [
                            {
                                model: model_1.User,
                                as: "Client",
                                attributes: ["uuid"],
                            },
                            {
                                model: model_1.Status,
                                as: "Status",
                                attributes: ["status", "status_id"],
                            },
                            {
                                model: model_1.ServiceByBarbershop,
                                as: "ServiceDetails",
                                attributes: [
                                    "sxb_id",
                                    "sxb_service_name",
                                    "sxb_service_duration",
                                    "sxb_price",
                                ],
                            },
                        ],
                    },
                ],
            },
        ],
    });
    return barbershopData;
});
exports.getFullBarbershopDataByCode = getFullBarbershopDataByCode;
